const express = require('express');
const pool = require('../config/database');
const { authMiddleware, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Get category list
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { parent_id } = req.query;
    
    let where = '1=1';
    const params = [];
    
    if (parent_id !== undefined) {
      where += ' AND parent_id IS NULL';
    }
    
    const [categories] = await pool.execute(
      `SELECT c.*, (SELECT COUNT(*) FROM questionnaires WHERE category_id = c.id) as questionnaire_count
       FROM categories c WHERE ${where} ORDER BY c.sort_order`,
      params
    );
    
    res.json({ code: 0, data: categories });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get all categories with tree structure
router.get('/tree', authMiddleware, async (req, res) => {
  try {
    const [categories] = await pool.execute(
      `SELECT * FROM categories ORDER BY sort_order`
    );
    
    // Build tree structure
    const tree = buildTree(categories);
    
    res.json({ code: 0, data: tree });
  } catch (error) {
    console.error('Get category tree error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Helper function to build tree
function buildTree(categories, parentId = null) {
  return categories
    .filter(c => c.parent_id == parentId)
    .map(c => ({
      ...c,
      children: buildTree(categories, c.id)
    }));
}

// Create category
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, parent_id, sort_order } = req.body;
    
    if (!name) {
      return res.status(400).json({ code: 1001, message: '分类名称不能为空' });
    }
    
    // Get max sort order
    let finalSortOrder = sort_order || 0;
    if (!finalSortOrder) {
      const [[{ maxOrder }]] = await pool.execute(
        'SELECT COALESCE(MAX(sort_order), 0) + 1 as maxOrder FROM categories'
      );
      finalSortOrder = maxOrder;
    }
    
    const [result] = await pool.execute(
      'INSERT INTO categories (name, parent_id, sort_order, creator_id) VALUES (?, ?, ?, ?)',
      [name, parent_id || null, finalSortOrder, req.user.id]
    );
    
    res.status(201).json({
      code: 0,
      message: 'success',
      data: { id: result.insertId }
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get category by ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [categories] = await pool.execute(
      'SELECT * FROM categories WHERE id = ?',
      [req.params.id]
    );
    
    if (categories.length === 0) {
      return res.status(404).json({ code: 5001, message: '分类不存在' });
    }
    
    res.json({ code: 0, data: categories[0] });
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Update category
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, parent_id, sort_order } = req.body;
    
    const updates = [];
    const params = [];
    
    if (name !== undefined) { updates.push('name = ?'); params.push(name); }
    if (parent_id !== undefined) { updates.push('parent_id = ?'); params.push(parent_id); }
    if (sort_order !== undefined) { updates.push('sort_order = ?'); params.push(sort_order); }
    
    if (updates.length === 0) {
      return res.status(400).json({ code: 1001, message: '没有要更新的字段' });
    }
    
    params.push(id);
    
    await pool.execute(
      `UPDATE categories SET ${updates.join(', ')} WHERE id = ?`,
      params
    );
    
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Delete category
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if category has questionnaires
    const [[{ count }]] = await pool.execute(
      'SELECT COUNT(*) as count FROM questionnaires WHERE category_id = ?',
      [id]
    );
    
    if (count > 0) {
      return res.status(400).json({ code: 5002, message: '该分类下已有问卷，无法删除' });
    }
    
    // Check if has children
    const [[{ childCount }]] = await pool.execute(
      'SELECT COUNT(*) as childCount FROM categories WHERE parent_id = ?',
      [id]
    );
    
    if (childCount > 0) {
      return res.status(400).json({ code: 5003, message: '该分类下有子分类，无法删除' });
    }
    
    await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ code: 0, message: 'success' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get category statistics
router.get('/:id/stats', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    const [[{ questionnaire_count }]] = await pool.execute(
      'SELECT COUNT(*) as questionnaire_count FROM questionnaires WHERE category_id = ?',
      [id]
    );
    
    const [[{ response_count }]] = await pool.execute(
      `SELECT COUNT(*) as response_count FROM responses r
       JOIN questionnaires q ON r.questionnaire_id = q.id
       WHERE q.category_id = ?`,
      [id]
    );
    
    res.json({
      code: 0,
      data: {
        questionnaire_count,
        response_count
      }
    });
  } catch (error) {
    console.error('Get category stats error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

module.exports = router;