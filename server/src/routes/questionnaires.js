const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get questionnaire list
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { page = 1, page_size = 20, status, keyword, category_id, creator_id } = req.query;
    const offset = (parseInt(page) - 1) * Math.min(parseInt(page_size), 100);
    const limit = Math.min(parseInt(page_size), 100);
    
    let where = '1=1';
    const params = [];
    
    // Non-admin users can only see their own questionnaires
    if (req.user.role !== 'admin') {
      where += ' AND creator_id = ?';
      params.push(req.user.id);
    }
    
    if (status) {
      where += ' AND status = ?';
      params.push(status);
    }
    
    if (keyword) {
      where += ' AND (title LIKE ? OR description LIKE ?)';
      const kw = `%${keyword}%`;
      params.push(kw, kw);
    }
    
    if (category_id) {
      where += ' AND category_id = ?';
      params.push(category_id);
    }
    
    if (creator_id && req.user.role === 'admin') {
      where += ' AND creator_id = ?';
      params.push(creator_id);
    }
    
    const [questionnaires] = await pool.query(
      `SELECT q.id, q.title, q.description, q.cover_image, q.category_id, q.settings, q.status, 
              q.response_count, q.view_count, q.start_time, q.end_time, q.share_url, q.password,
              q.creator_id, q.created_at, q.updated_at, q.published_at, c.name as category_name
       FROM questionnaires q LEFT JOIN categories c ON q.category_id = c.id 
       WHERE ${where} ORDER BY q.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    
    // Remove password field from list response
    questionnaires.forEach(q => delete q.password);
    
    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM questionnaires q WHERE ${where}`,
      params
    );
    const [{ total }] = countResult;
    
    res.json({
      code: 0,
      data: questionnaires,
      pagination: {
        page: parseInt(page),
        page_size: parseInt(page_size),
        total,
        total_pages: Math.ceil(total / page_size)
      }
    });
  } catch (error) {
    console.error('Get questionnaires error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Create questionnaire
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, description, category_id, settings, start_time, end_time, password } = req.body;
    
    if (!title) {
      return res.status(400).json({ code: 1001, message: '问卷标题不能为空' });
    }
    
    const shareUrl = `q_${uuidv4().substring(0, 8)}`;
    
    const [result] = await pool.execute(
      `INSERT INTO questionnaires (title, description, category_id, settings, start_time, end_time, share_url, password, creator_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, 
        description || null, 
        category_id || null, 
        JSON.stringify(settings || {}), 
        start_time || null, 
        end_time || null, 
        shareUrl, 
        password || null, 
        req.user.id
      ]
    );
    
    res.status(201).json({
      code: 0,
      message: 'success',
      data: { id: result.insertId, share_url: shareUrl }
    });
  } catch (error) {
    console.error('Create questionnaire error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get overall statistics for dashboard
router.get('/stats/overview', authMiddleware, async (req, res) => {
  try {
    let qWhere = '1=1';
    const params = [];
    
    // Non-admin users can only see their own questionnaires
    if (req.user.role !== 'admin') {
      qWhere += ' AND q.creator_id = ?';
      params.push(req.user.id);
    }

    // Get questionnaire stats
    const [[qStats]] = await pool.query(
      `SELECT 
        COUNT(*) as total_questionnaires,
        SUM(CASE WHEN q.status = 'published' THEN 1 ELSE 0 END) as published_count,
        SUM(CASE WHEN q.status = 'draft' THEN 1 ELSE 0 END) as draft_count
       FROM questionnaires q WHERE ${qWhere}`,
      params
    );

    // Get responses stats
    // Join responses with questionnaires to ensure we only count responses for questionnaires the user has access to
    const [[rStats]] = await pool.query(
      `SELECT COUNT(r.id) as total_responses 
       FROM responses r 
       JOIN questionnaires q ON r.questionnaire_id = q.id 
       WHERE ${qWhere}`,
      params
    );

    // Get category distribution
    const [cStats] = await pool.query(
      `SELECT c.name, COUNT(q.id) as count 
       FROM questionnaires q 
       LEFT JOIN categories c ON q.category_id = c.id 
       WHERE ${qWhere} 
       GROUP BY q.category_id, c.name`,
      params
    );

    const categoryDistribution = cStats.map(c => ({
      name: c.name || '未分类',
      value: parseInt(c.count)
    }));

    res.json({
      code: 0,
      data: {
        total_questionnaires: parseInt(qStats.total_questionnaires) || 0,
        published_count: parseInt(qStats.published_count) || 0,
        draft_count: parseInt(qStats.draft_count) || 0,
        total_responses: parseInt(rStats.total_responses) || 0,
        category_distribution: categoryDistribution
      }
    });
  } catch (error) {
    console.error('Get overview stats error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get questionnaire detail
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [questionnaires] = await pool.execute(
      `SELECT q.*, c.name as category_name FROM questionnaires q 
       LEFT JOIN categories c ON q.category_id = c.id WHERE q.id = ?`,
      [req.params.id]
    );
    
    if (questionnaires.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    
    const questionnaire = questionnaires[0];
    
    if (questionnaire.creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    // Get questions
    const [questions] = await pool.execute(
      `SELECT * FROM questions WHERE questionnaire_id = ? ORDER BY sort_order`,
      [req.params.id]
    );
    
    questionnaire.questions = questions;
    
    // Return whether has password, not the actual password
    questionnaire.has_password = !!questionnaire.password;
    delete questionnaire.password;
    
    res.json({ code: 0, data: questionnaire });
  } catch (error) {
    console.error('Get questionnaire error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Update questionnaire
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, cover_image, category_id, settings, start_time, end_time, password } = req.body;
    
    // Check ownership
    const [q] = await pool.execute('SELECT creator_id FROM questionnaires WHERE id = ?', [id]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    const updates = [];
    const params = [];
    
    if (title !== undefined) { updates.push('title = ?'); params.push(title); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (cover_image !== undefined) { updates.push('cover_image = ?'); params.push(cover_image); }
    if (category_id !== undefined) { updates.push('category_id = ?'); params.push(category_id); }
    if (settings !== undefined) { updates.push('settings = ?'); params.push(JSON.stringify(settings)); }
    if (start_time !== undefined) { updates.push('start_time = ?'); params.push(start_time); }
    if (end_time !== undefined) { updates.push('end_time = ?'); params.push(end_time); }
    if (password !== undefined) { updates.push('password = ?'); params.push(password || null); }
    
    if (updates.length === 0) {
      return res.status(400).json({ code: 1001, message: '没有要更新的字段' });
    }
    
    params.push(id);
    
    await pool.execute(
      `UPDATE questionnaires SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Update questionnaire error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Delete questionnaire
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check ownership
    const [q] = await pool.execute('SELECT creator_id FROM questionnaires WHERE id = ?', [id]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    await pool.execute('DELETE FROM questionnaires WHERE id = ?', [id]);
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Delete questionnaire error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Publish questionnaire
router.post('/:id/publish', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    const [q] = await pool.execute('SELECT * FROM questionnaires WHERE id = ?', [id]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    if (q[0].status === 'published') {
      return res.status(400).json({ code: 3002, message: '问卷已发布' });
    }
    
    await pool.execute(
      `UPDATE questionnaires SET status = 'published', published_at = NOW() WHERE id = ?`,
      [id]
    );
    
    res.json({
      code: 0,
      data: {
        status: 'published',
        published_at: new Date().toISOString(),
        share_url: q[0].share_url
      }
    });
  } catch (error) {
    console.error('Publish questionnaire error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Close questionnaire
router.post('/:id/close', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    const [q] = await pool.execute('SELECT * FROM questionnaires WHERE id = ?', [id]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    await pool.execute(
      `UPDATE questionnaires SET status = 'closed', closed_at = NOW() WHERE id = ?`,
      [id]
    );
    
    res.json({
      code: 0,
      data: { status: 'closed', closed_at: new Date().toISOString() }
    });
  } catch (error) {
    console.error('Close questionnaire error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Duplicate questionnaire
router.post('/:id/duplicate', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    const [q] = await pool.execute('SELECT * FROM questionnaires WHERE id = ?', [id]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    const questionnaire = q[0];
    const newShareUrl = `q_${uuidv4().substring(0, 8)}`;
    
    const [result] = await pool.execute(
      `INSERT INTO questionnaires (title, description, cover_image, category_id, settings, start_time, end_time, share_url, creator_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `${questionnaire.title}(副本)`,
        questionnaire.description,
        questionnaire.cover_image,
        questionnaire.category_id,
        typeof questionnaire.settings === 'object' ? JSON.stringify(questionnaire.settings) : questionnaire.settings,
        questionnaire.start_time,
        questionnaire.end_time,
        newShareUrl,
        req.user.id
      ]
    );
    
    const newQuestionnaireId = result.insertId;

    // Copy questions
    const [questions] = await pool.execute('SELECT * FROM questions WHERE questionnaire_id = ? ORDER BY sort_order', [id]);
    
    // First, insert all questions and build a map of oldId -> newId
    const idMap = {};
    for (const q of questions) {
      const [qResult] = await pool.execute(
        `INSERT INTO questions (questionnaire_id, type, title, description, options, validation, required, sort_order, logic, matrix_config, creator_id) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newQuestionnaireId, 
          q.type, 
          q.title, 
          q.description, 
          typeof q.options === 'object' ? JSON.stringify(q.options) : (q.options || '[]'), 
          typeof q.validation === 'object' ? JSON.stringify(q.validation) : (q.validation || '{}'), 
          q.required, 
          q.sort_order, 
          '[]', // Temporary empty logic, will update later
          typeof q.matrix_config === 'object' ? JSON.stringify(q.matrix_config) : (q.matrix_config || '{}'), 
          req.user.id
        ]
      );
      idMap[q.id] = qResult.insertId;
    }
    
    // Then, update logic for each question using the idMap
    for (const q of questions) {
      let logic = q.logic;
      if (typeof logic === 'string') {
        try { logic = JSON.parse(logic); } catch (e) { logic = []; }
      }
      
      if (logic && logic.length > 0) {
        const newLogic = logic.map(rule => {
          if (rule.trigger_question_id && idMap[rule.trigger_question_id]) {
            return { ...rule, trigger_question_id: idMap[rule.trigger_question_id] };
          }
          return rule;
        });
        
        await pool.execute(
          'UPDATE questions SET logic = ? WHERE id = ?',
          [JSON.stringify(newLogic), idMap[q.id]]
        );
      }
    }
    
    res.json({
      code: 0,
      data: { new_id: newQuestionnaireId, title: `${questionnaire.title}(副本)` }
    });
  } catch (error) {
    console.error('Duplicate questionnaire error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get preview data (public)
router.get('/:id/preview', async (req, res) => {
  try {
    const [questionnaires] = await pool.execute(
      `SELECT id, title, description, settings, status, password, start_time, end_time, creator_id FROM questionnaires WHERE id = ?`,
      [req.params.id]
    );
    
    if (questionnaires.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    
    const questionnaire = questionnaires[0];
    const hasPassword = !!questionnaire.password;
    
    // If has password and no password provided, return only basic info
    if (hasPassword) {
      const { password } = req.query;
      if (!password) {
        return res.json({
          code: 0,
          data: {
            id: questionnaire.id,
            title: questionnaire.title,
            require_password: true
          }
        });
      }
    }
    
    // Check password if required
    if (hasPassword) {
      const { password } = req.query;
      if (password !== questionnaire.password) {
        return res.status(401).json({ code: 4001, message: '密码错误' });
      }
    }
    
    // Check time constraints
    const now = new Date();
    if (questionnaire.start_time && new Date(questionnaire.start_time) > now) {
      return res.status(400).json({ code: 4002, message: '问卷尚未开始' });
    }
    if (questionnaire.end_time && new Date(questionnaire.end_time) < now) {
      return res.status(400).json({ code: 4003, message: '问卷已结束' });
    }
    
    // Check status
    if (questionnaire.status !== 'published' && questionnaire.status !== 'closed') {
      // Allow preview if authenticated user is admin or creator
      let isOwnerOrAdmin = false;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        try {
          const jwt = require('jsonwebtoken');
          const config = require('../config');
          const decoded = jwt.verify(token, config.jwtSecret);
          if (decoded.role === 'admin' || decoded.id == questionnaire.creator_id) {
            isOwnerOrAdmin = true;
          }
        } catch (e) {
          console.error('Preview token verify error:', e);
        }
      }
      
      if (!isOwnerOrAdmin) {
        return res.status(400).json({ code: 4004, message: '问卷未发布' });
      }
    }
    
    const [questions] = await pool.execute(
      `SELECT id, type, title, description, options, validation, required, sort_order, logic 
       FROM questions WHERE questionnaire_id = ? ORDER BY sort_order`,
      [req.params.id]
    );
    
    questionnaire.questions = questions;
    questionnaire.require_password = false;
    delete questionnaire.password;
    
    res.json({ code: 0, data: questionnaire });
  } catch (error) {
    console.error('Preview error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

module.exports = router;
