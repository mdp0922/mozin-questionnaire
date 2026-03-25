const express = require('express');
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get questions by questionnaire
router.get('/questionnaire/:questionnaireId', authMiddleware, async (req, res) => {
  try {
    // Check questionnaire ownership
    const [q] = await pool.execute('SELECT creator_id FROM questionnaires WHERE id = ?', [req.params.questionnaireId]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }

    const [questions] = await pool.execute(
      `SELECT id, questionnaire_id, type, title, description, options, validation, required, sort_order, logic, matrix_config, creator_id, created_at
       FROM questions WHERE questionnaire_id = ? ORDER BY sort_order`,
      [req.params.questionnaireId]
    );
    
    res.json({ code: 0, data: questions });
  } catch (error) {
    console.error('Get questions error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Create question
router.post('/questionnaire/:questionnaireId', authMiddleware, async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { type, title, description, options, validation, required = false, sort_order = 0, logic, matrix_config } = req.body;
    
    if (!type || !title) {
      return res.status(400).json({ code: 1001, message: '题型和标题不能为空' });
    }
    
    // Check questionnaire ownership
    const [q] = await pool.execute('SELECT creator_id FROM questionnaires WHERE id = ?', [questionnaireId]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    // Auto set sort order if not provided
    let finalSortOrder = sort_order;
    if (sort_order === 0) {
      const [[{ maxOrder }]] = await pool.execute(
        'SELECT COALESCE(MAX(sort_order), 0) + 1 as maxOrder FROM questions WHERE questionnaire_id = ?',
        [questionnaireId]
      );
      finalSortOrder = maxOrder;
    }
    
    const [result] = await pool.execute(
      `INSERT INTO questions (questionnaire_id, type, title, description, options, validation, required, sort_order, logic, matrix_config, creator_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        questionnaireId, 
        type, 
        title, 
        description || null, 
        JSON.stringify(options || []), 
        JSON.stringify(validation || {}), 
        required ? 1 : 0, 
        finalSortOrder, 
        JSON.stringify(logic || []), 
        JSON.stringify(matrix_config || {}), 
        req.user.id
      ]
    );
    
    res.status(201).json({
      code: 0,
      message: 'success',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create question error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get question by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [questions] = await pool.execute(
      'SELECT * FROM questions WHERE id = ?',
      [req.params.id]
    );
    
    if (questions.length === 0) {
      return res.status(404).json({ code: 4001, message: '题目不存在' });
    }
    
    if (questions[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    res.json({ code: 0, data: questions[0] });
  } catch (error) {
    console.error('Get question error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Update question
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { type, title, description, options, validation, required, sort_order, logic, matrix_config } = req.body;
    
    // Check ownership
    const [q] = await pool.execute(
      `SELECT q.*, qu.creator_id FROM questions q 
       JOIN questionnaires qu ON q.questionnaire_id = qu.id 
       WHERE q.id = ?`,
      [id]
    );
    
    if (q.length === 0) {
      return res.status(404).json({ code: 4001, message: '题目不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    const updates = [];
    const params = [];
    
    if (type !== undefined) { updates.push('type = ?'); params.push(type); }
    if (title !== undefined) { updates.push('title = ?'); params.push(title); }
    if (description !== undefined) { updates.push('description = ?'); params.push(description); }
    if (options !== undefined) { updates.push('options = ?'); params.push(JSON.stringify(options)); }
    if (validation !== undefined) { updates.push('validation = ?'); params.push(JSON.stringify(validation)); }
    if (required !== undefined) { updates.push('required = ?'); params.push(required ? 1 : 0); }
    if (sort_order !== undefined) { updates.push('sort_order = ?'); params.push(sort_order); }
    if (logic !== undefined) { updates.push('logic = ?'); params.push(JSON.stringify(logic)); }
    if (matrix_config !== undefined) { updates.push('matrix_config = ?'); params.push(JSON.stringify(matrix_config)); }
    
    if (updates.length === 0) {
      return res.status(400).json({ code: 1001, message: '没有要更新的字段' });
    }
    
    params.push(id);
    
    await pool.execute(
      `UPDATE questions SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Update question error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Delete question
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check ownership
    const [q] = await pool.execute(
      `SELECT q.*, qu.creator_id FROM questions q 
       JOIN questionnaires qu ON q.questionnaire_id = qu.id 
       WHERE q.id = ?`,
      [id]
    );
    
    if (q.length === 0) {
      return res.status(404).json({ code: 4001, message: '题目不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    await pool.execute('DELETE FROM questions WHERE id = ?', [id]);
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Delete question error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Batch create questions
router.post('/questionnaire/:questionnaireId/batch', authMiddleware, async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { questions } = req.body;
    
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ code: 1001, message: '题目列表不能为空' });
    }
    
    // Check questionnaire ownership
    const [q] = await pool.execute('SELECT creator_id FROM questionnaires WHERE id = ?', [questionnaireId]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    const createdIds = [];
    
    for (let i = 0; i < questions.length; i++) {
      const qu = questions[i];
      const [result] = await pool.execute(
        `INSERT INTO questions (questionnaire_id, type, title, description, options, validation, required, sort_order, logic, matrix_config, creator_id) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          questionnaireId,
          qu.type,
          qu.title,
          qu.description,
          JSON.stringify(qu.options || []),
          JSON.stringify(qu.validation || {}),
          qu.required ? 1 : 0,
          qu.sort_order || (i + 1),
          JSON.stringify(qu.logic || {}),
          JSON.stringify(qu.matrix_config || {}),
          req.user.id
        ]
      );
      createdIds.push(result.insertId);
    }
    
    res.status(201).json({
      code: 0,
      message: 'success',
      data: { ids: createdIds }
    });
  } catch (error) {
    console.error('Batch create questions error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Sort questions
router.put('/questionnaire/:questionnaireId/sort', authMiddleware, async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { orders } = req.body;
    
    if (!Array.isArray(orders) || orders.length === 0) {
      return res.status(400).json({ code: 1001, message: '排序数据不能为空' });
    }
    
    // Check questionnaire ownership
    const [q] = await pool.execute('SELECT creator_id FROM questionnaires WHERE id = ?', [questionnaireId]);
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    for (const order of orders) {
      await pool.execute(
        'UPDATE questions SET sort_order = ? WHERE id = ? AND questionnaire_id = ?',
        [order.sort_order, order.id, questionnaireId]
      );
    }
    
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Sort questions error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Duplicate question
router.post('/:id/duplicate', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get original question
    const [questions] = await pool.execute(
      `SELECT q.*, qu.creator_id FROM questions q 
       JOIN questionnaires qu ON q.questionnaire_id = qu.id 
       WHERE q.id = ?`,
      [id]
    );
    
    if (questions.length === 0) {
      return res.status(404).json({ code: 4001, message: '题目不存在' });
    }
    if (questions[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    const question = questions[0];
    
    // Get new sort order
    const [[{ maxOrder }]] = await pool.execute(
      'SELECT COALESCE(MAX(sort_order), 0) + 1 as maxOrder FROM questions WHERE questionnaire_id = ?',
      [question.questionnaire_id]
    );
    
    const [result] = await pool.execute(
      `INSERT INTO questions (questionnaire_id, type, title, description, options, validation, required, sort_order, logic, matrix_config, creator_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        question.questionnaire_id,
        question.type,
        `${question.title}(副本)`,
        question.description,
        question.options,
        question.validation,
        question.required,
        maxOrder,
        question.logic,
        question.matrix_config,
        req.user.id
      ]
    );
    
    res.status(201).json({
      code: 0,
      message: 'success',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Duplicate question error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

module.exports = router;
