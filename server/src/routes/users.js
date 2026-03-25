const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { authMiddleware, adminOnly } = require('../middleware/auth');
const CryptoJS = require('crypto-js');

const router = express.Router();

// Helper to decrypt password
const decryptPassword = (encryptedPassword) => {
  if (!encryptedPassword) return '';
  try {
    const key = CryptoJS.enc.Utf8.parse('mozin-pwd-secret');
    const decrypted = CryptoJS.AES.decrypt(encryptedPassword, key, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7
    });
    const result = decrypted.toString(CryptoJS.enc.Utf8);
    return result || encryptedPassword;
  } catch (e) {
    return encryptedPassword;
  }
};

// Get user list
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, page_size = 20, keyword, role, status } = req.query;
    const offset = (parseInt(page) - 1) * Math.min(parseInt(page_size), 100);
    const limit = Math.min(parseInt(page_size), 100);
    
    let where = '1=1';
    const params = [];
    
    if (keyword) {
      where += ' AND (username LIKE ? OR nickname LIKE ? OR email LIKE ?)';
      const kw = `%${keyword}%`;
      params.push(kw, kw, kw);
    }
    
    if (role) {
      where += ' AND role = ?';
      params.push(role);
    }
    
    if (status) {
      where += ' AND status = ?';
      params.push(status);
    }
    
    const [users] = await pool.query(
      `SELECT id, username, nickname, role, email, phone, avatar, status, last_login_at, created_at 
       FROM users WHERE ${where} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    
    const [[{ total }]] = await pool.execute(
      `SELECT COUNT(*) as total FROM users WHERE ${where}`,
      params
    );
    
    res.json({
      code: 0,
      data: users,
      pagination: {
        page: parseInt(page),
        page_size: parseInt(page_size),
        total,
        total_pages: Math.ceil(total / page_size)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Create user
router.post('/', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { username, password, nickname, email, phone, role = 'manager' } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ code: 1001, message: '用户名和密码不能为空' });
    }
    
    const decryptedPassword = decryptPassword(password);
    
    // Check if username exists
    const [existing] = await pool.execute(
      'SELECT id FROM users WHERE username = ?',
      [username]
    );
    
    if (existing.length > 0) {
      return res.status(409).json({ code: 1003, message: '用户名已存在' });
    }
    
    const passwordHash = await bcrypt.hash(decryptedPassword, 10);
    
    const [result] = await pool.execute(
      'INSERT INTO users (username, password_hash, nickname, email, phone, role) VALUES (?, ?, ?, ?, ?, ?)',
      [username, passwordHash, nickname, email, phone, role]
    );
    
    res.status(201).json({
      code: 0,
      message: 'success',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get user by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, username, nickname, role, email, phone, avatar, status, created_at FROM users WHERE id = ?',
      [req.params.id]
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

// Update user
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { nickname, email, phone, role, status } = req.body;
    
    // Only allow users to update themselves unless admin
    if (req.user.role !== 'admin' && req.user.id != id) {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    const updates = [];
    const params = [];
    
    if (nickname !== undefined) { updates.push('nickname = ?'); params.push(nickname); }
    if (email !== undefined) { updates.push('email = ?'); params.push(email); }
    if (phone !== undefined) { updates.push('phone = ?'); params.push(phone); }
    if (role !== undefined && req.user.role === 'admin') { updates.push('role = ?'); params.push(role); }
    if (status !== undefined && req.user.role === 'admin') { updates.push('status = ?'); params.push(status); }
    
    if (updates.length === 0) {
      return res.status(400).json({ code: 1001, message: '没有要更新的字段' });
    }
    
    params.push(id);
    
    await pool.execute(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Delete user
router.delete('/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    await pool.execute('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Change password
router.post('/:id/password', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { old_password, new_password } = req.body;
    
    if (req.user.role !== 'admin' && req.user.id != id) {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    if (!new_password) {
      return res.status(400).json({ code: 1001, message: '新密码不能为空' });
    }
    
    const decryptedOldPassword = decryptPassword(old_password);
    const decryptedNewPassword = decryptPassword(new_password);
    
    // Verify old password if not admin
    if (req.user.role !== 'admin') {
      const [users] = await pool.execute('SELECT password_hash FROM users WHERE id = ?', [id]);
      const isValid = await bcrypt.compare(decryptedOldPassword, users[0].password_hash);
      if (!isValid) {
        return res.status(400).json({ code: 1001, message: '原密码错误' });
      }
    }
    
    const passwordHash = await bcrypt.hash(decryptedNewPassword, 10);
    await pool.execute('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, id]);
    
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

module.exports = router;
