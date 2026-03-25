const express = require('express');
const { v4: uuidv4 } = require('uuid');
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get responses by questionnaire
router.get('/questionnaire/:questionnaireId', authMiddleware, async (req, res) => {
  try {
    const { page = 1, page_size = 20, status, start_date, end_date, keyword } = req.query;
    const offset = (parseInt(page) - 1) * Math.min(parseInt(page_size), 100);
    const limit = Math.min(parseInt(page_size), 100);
    
    let where = 'r.questionnaire_id = ?';
    const params = [req.params.questionnaireId];
    
    if (status) {
      where += ' AND r.status = ?';
      params.push(status);
    }
    
    if (start_date) {
      where += ' AND r.submitted_at >= ?';
      params.push(start_date);
    }
    
    if (end_date) {
      where += ' AND r.submitted_at <= ?';
      params.push(end_date);
    }
    
    const [responses] = await pool.query(
      `SELECT r.id, r.questionnaire_id, r.user_id, r.ip_address, r.device_info, r.duration, r.status, r.created_at, r.submitted_at,
              u.username, u.nickname
       FROM responses r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE ${where} ORDER BY r.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
      params
    );
    
    const [[{ total }]] = await pool.execute(
      `SELECT COUNT(*) as total FROM responses r WHERE ${where}`,
      params
    );
    
    res.json({
      code: 0,
      data: responses,
      pagination: {
        page: parseInt(page),
        page_size: parseInt(page_size),
        total,
        total_pages: Math.ceil(total / page_size)
      }
    });
  } catch (error) {
    console.error('Get responses error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get response by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [responses] = await pool.execute(
      'SELECT * FROM responses WHERE id = ?',
      [req.params.id]
    );
    
    if (responses.length === 0) {
      return res.status(404).json({ code: 5001, message: '答卷不存在' });
    }
    
    const response = responses[0];
    
    // Get answers
    const [answers] = await pool.execute(
      `SELECT a.*, q.title as question_title, q.type as question_type
       FROM answers a
       JOIN questions q ON a.question_id = q.id
       WHERE a.response_id = ?`,
      [req.params.id]
    );
    
    response.answers = answers;
    
    res.json({ code: 0, data: response });
  } catch (error) {
    console.error('Get response error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Submit response (public)
router.post('/questionnaire/:questionnaireId/submit', async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { answers, device_info, token } = req.body;
    
    // Get questionnaire
    const [q] = await pool.execute(
      'SELECT * FROM questionnaires WHERE id = ?',
      [questionnaireId]
    );
    
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    
    const questionnaire = q[0];
    
    // Check if published
    if (questionnaire.status !== 'published') {
      return res.status(400).json({ code: 3002, message: '问卷未发布' });
    }
    
    // Check time limit
    const now = new Date();
    if (questionnaire.start_time && new Date(questionnaire.start_time) > now) {
      return res.status(400).json({ code: 5004, message: '答题时间未开始' });
    }
    if (questionnaire.end_time && new Date(questionnaire.end_time) < now) {
      return res.status(400).json({ code: 5004, message: '答题时间已过期' });
    }
    
    // Check IP limit
    const settings = typeof questionnaire.settings === 'string' 
      ? JSON.parse(questionnaire.settings) 
      : questionnaire.settings;
    
    if (settings?.one_response_per_ip) {
      const ip = req.ip || req.connection.remoteAddress;
      const [existing] = await pool.execute(
        'SELECT id FROM responses WHERE questionnaire_id = ? AND ip_address = ?',
        [questionnaireId, ip]
      );
      if (existing.length > 0) {
        return res.status(400).json({ code: 5003, message: '您已提交过答卷' });
      }
    }
    
    // Check cookie/token limit for anonymous users
    if (settings?.one_response_per_cookie) {
      const cookieToken = req.body.cookie_token || req.cookies?.questionnaire_token;
      if (cookieToken) {
        const [existing] = await pool.execute(
          'SELECT id FROM responses WHERE questionnaire_id = ? AND token = ?',
          [questionnaireId, cookieToken]
        );
        if (existing.length > 0) {
          return res.status(400).json({ code: 5003, message: '您已提交过答卷' });
        }
      }
    }
    
    // Get questions with logic
    const [questions] = await pool.execute(
      'SELECT id, type, title, logic FROM questions WHERE questionnaire_id = ? ORDER BY sort_order',
      [questionnaireId]
    );
    
    // Process logic - determine which questions to skip
    const answerMap = {};
    if (Array.isArray(answers)) {
      answers.forEach(a => {
        answerMap[a.question_id] = a.value;
      });
    }
    
    // Build skip map based on logic
    const skipQuestions = new Set();
    questions.forEach(question => {
      const logic = typeof question.logic === 'string' ? JSON.parse(question.logic) : question.logic;
      if (logic && logic.length > 0) {
        logic.forEach(rule => {
          if (rule.action === 'skip') {
            const triggerQuestionId = rule.trigger_question_id;
            const triggerValue = rule.trigger_value;
            
            // Check if trigger condition is met
            const triggerAnswer = answerMap[triggerQuestionId];
            let shouldSkip = false;
            
            if (Array.isArray(triggerAnswer)) {
              if (triggerAnswer.includes(triggerValue)) {
                shouldSkip = true;
              }
            } else if (triggerAnswer === triggerValue) {
              shouldSkip = true;
            }
            
            if (shouldSkip) {
              skipQuestions.add(question.id);
            }
          }
        });
      }
    });
    
    // Get user_id if token provided
    let userId = null;
    if (token) {
      // Verify token and get user (simplified - in production use proper token validation)
      const [users] = await pool.execute(
        'SELECT id FROM users WHERE id = ?',
        [token]
      );
      if (users.length > 0) {
        userId = users[0].id;
      }
    }
    
    // Create response
    const ip = req.ip || req.connection.remoteAddress;
    const deviceInfo = device_info || req.headers['user-agent'];
    
    // Convert undefined to null
    const userIdValue = userId === undefined ? null : userId;
    const tokenValue = token === undefined ? null : token;
    
    const [result] = await pool.execute(
      `INSERT INTO responses (questionnaire_id, user_id, token, ip_address, device_info, status, submitted_at) 
       VALUES (?, ?, ?, ?, ?, 'completed', NOW())`,
      [questionnaireId, userIdValue, tokenValue, ip, deviceInfo]
    );
    
    const responseId = result.insertId;
    
    // Save answers (only for non-skipped questions)
    if (Array.isArray(answers)) {
      for (const answer of answers) {
        // Skip saving answers for logically skipped questions
        if (skipQuestions.has(answer.question_id)) {
          continue;
        }
        // Convert undefined to null
        const value = answer.value === undefined ? null : answer.value;
        const extra = answer.remark ? { remark: answer.remark } : null;
        
        await pool.execute(
          'INSERT INTO answers (response_id, question_id, value, extra) VALUES (?, ?, ?, ?)',
          [responseId, answer.question_id, JSON.stringify(value), JSON.stringify(extra)]
        );
      }
    }
    
    // Update response count
    await pool.execute(
      'UPDATE questionnaires SET response_count = response_count + 1 WHERE id = ?',
      [questionnaireId]
    );
    
    // Return thank page content
    const thankPage = {
      title: settings?.thank_page_title || '感谢您的参与',
      content: settings?.thank_page_content || '您的意见对我们很重要'
    };
    
    res.json({
      code: 0,
      data: {
        response_id: responseId,
        submitted_at: new Date().toISOString(),
        thank_page: thankPage
      }
    });
  } catch (error) {
    console.error('Submit response error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Delete response
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get response to find questionnaire
    const [r] = await pool.execute(
      'SELECT r.*, q.creator_id FROM responses r JOIN questionnaires q ON r.questionnaire_id = q.id WHERE r.id = ?',
      [id]
    );
    
    if (r.length === 0) {
      return res.status(404).json({ code: 5001, message: '答卷不存在' });
    }
    
    if (r[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    await pool.execute('DELETE FROM responses WHERE id = ?', [id]);
    
    // Update response count
    await pool.execute(
      'UPDATE questionnaires SET response_count = response_count - 1 WHERE id = ?',
      [r[0].questionnaire_id]
    );
    
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Delete response error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Save response progress (public)
router.post('/questionnaire/:questionnaireId/progress', async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { answers, cookie_token } = req.body;
    
    // Validate questionnaire exists
    const [q] = await pool.execute(
      'SELECT id FROM questionnaires WHERE id = ?',
      [questionnaireId]
    );
    
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    
    // If no cookie_token, generate one
    const token = cookie_token || `progress_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    
    // Check if progress already exists
    const [existing] = await pool.execute(
      'SELECT id FROM response_progress WHERE questionnaire_id = ? AND token = ?',
      [questionnaireId, token]
    );
    
    if (existing.length > 0) {
      // Update existing progress
      await pool.execute(
        'UPDATE response_progress SET answers = ?, updated_at = NOW() WHERE questionnaire_id = ? AND token = ?',
        [JSON.stringify(answers), questionnaireId, token]
      );
    } else {
      // Create new progress
      await pool.execute(
        'INSERT INTO response_progress (questionnaire_id, token, answers, created_at, updated_at) VALUES (?, ?, ?, NOW(), NOW())',
        [questionnaireId, token, JSON.stringify(answers)]
      );
    }
    
    res.json({
      code: 0,
      data: { token }
    });
  } catch (error) {
    console.error('Save progress error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get response progress (public)
router.get('/questionnaire/:questionnaireId/progress', async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { token } = req.query;
    
    if (!token) {
      return res.status(400).json({ code: 1001, message: '缺少 token 参数' });
    }
    
    const [progress] = await pool.execute(
      'SELECT * FROM response_progress WHERE questionnaire_id = ? AND token = ?',
      [questionnaireId, token]
    );
    
    if (progress.length === 0) {
      return res.json({
        code: 0,
        data: null
      });
    }
    
    res.json({
      code: 0,
      data: {
        answers: JSON.parse(progress[0].answers),
        token: progress[0].token
      }
    });
  } catch (error) {
    console.error('Get progress error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Check if already submitted (public)
router.get('/questionnaire/:questionnaireId/check', async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { cookie_token } = req.query;
    
    // Check IP
    const ip = req.ip || req.connection.remoteAddress;
    const [byIp] = await pool.execute(
      'SELECT id FROM responses WHERE questionnaire_id = ? AND ip_address = ? AND status = "completed"',
      [questionnaireId, ip]
    );
    
    if (byIp.length > 0) {
      return res.json({
        code: 0,
        data: { submitted: true, reason: 'ip' }
      });
    }
    
    // Check cookie token
    if (cookie_token) {
      const [byToken] = await pool.execute(
        'SELECT id FROM responses WHERE questionnaire_id = ? AND token = ? AND status = "completed"',
        [questionnaireId, cookie_token]
      );
      
      if (byToken.length > 0) {
        return res.json({
          code: 0,
          data: { submitted: true, reason: 'cookie' }
        });
      }
    }
    
    return res.json({
      code: 0,
      data: { submitted: false }
    });
  } catch (error) {
    console.error('Check submission error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Batch delete responses
router.post('/questionnaire/:questionnaireId/batch-delete', authMiddleware, async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { ids } = req.body;
    
    // Check questionnaire ownership
    const [q] = await pool.execute('SELECT creator_id FROM questionnaires WHERE id = ?', [questionnaireId]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ code: 1001, message: '答卷ID列表不能为空' });
    }
    
    const placeholders = ids.map(() => '?').join(',');
    await pool.execute(`DELETE FROM responses WHERE id IN (${placeholders})`, ids);
    
    // Update response count
    await pool.execute(
      'UPDATE questionnaires SET response_count = response_count - ? WHERE id = ?',
      [ids.length, questionnaireId]
    );
    
    res.json({ code: 0, message: 'success', data: { deleted_count: ids.length } });
  } catch (error) {
    console.error('Batch delete responses error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

module.exports = router;
