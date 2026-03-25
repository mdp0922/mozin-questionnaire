const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const config = require('../config');
const { authMiddleware } = require('../middleware/auth');
const CryptoJS = require('crypto-js');

const router = express.Router();

// Simple in-memory rate limiter for login
const loginAttempts = new Map();

const loginRateLimiter = (req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const maxAttempts = 5;

  if (!loginAttempts.has(ip)) {
    loginAttempts.set(ip, { count: 1, firstAttempt: now });
    return next();
  }

  const attemptInfo = loginAttempts.get(ip);
  if (now - attemptInfo.firstAttempt > windowMs) {
    // Reset after window passes
    loginAttempts.set(ip, { count: 1, firstAttempt: now });
    return next();
  }

  if (attemptInfo.count >= maxAttempts) {
    return res.status(429).json({ code: 4290, message: '尝试次数过多，请1分钟后再试' });
  }

  attemptInfo.count += 1;
  next();
};

// Login
router.post('/login', loginRateLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ code: 1001, message: '用户名和密码不能为空' });
    }

    // Decrypt password
    let decryptedPassword = '';
    try {
      const key = CryptoJS.enc.Utf8.parse('mozin-pwd-secret');
      const decrypted = CryptoJS.AES.decrypt(password, key, {
        mode: CryptoJS.mode.ECB,
        padding: CryptoJS.pad.Pkcs7
      });
      decryptedPassword = decrypted.toString(CryptoJS.enc.Utf8);
    } catch (e) {
      // Fallback if not encrypted properly
      decryptedPassword = password;
    }

    if (!decryptedPassword) {
      decryptedPassword = password;
    }
    
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE username = ? AND status = ?',
      [username, 'active']
    );
    
    if (users.length === 0) {
      return res.status(401).json({ code: 2001, message: '用户名或密码错误' });
    }
    
    const user = users[0];
    const isPasswordValid = await bcrypt.compare(decryptedPassword, user.password_hash);
    
    if (!isPasswordValid) {
      return res.status(401).json({ code: 2001, message: '用户名或密码错误' });
    }
    
    // Generate token
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      config.jwtSecret,
      { expiresIn: config.jwtExpiresIn }
    );
    
    // Update last login
    await pool.execute(
      'UPDATE users SET last_login_at = NOW(), last_login_ip = ? WHERE id = ?',
      [req.ip, user.id]
    );
    
    res.json({
      code: 0,
      message: 'success',
      data: {
        token,
        expires_in: 86400,
        user: {
          id: user.id,
          username: user.username,
          nickname: user.nickname,
          role: user.role,
          email: user.email,
          avatar: user.avatar
        }
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Logout
router.post('/logout', authMiddleware, (req, res) => {
  res.json({ code: 0, message: 'success' });
});

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, username, nickname, role, email, phone, avatar, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    
    if (users.length === 0) {
      return res.status(404).json({ code: 1002, message: '用户不存在' });
    }
    
    res.json({ code: 0, data: users[0] });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

module.exports = router;
