const express = require('express');
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get questionnaire statistics overview
router.get('/questionnaire/:questionnaireId', authMiddleware, async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    
    // Get questionnaire basic info
    const [q] = await pool.execute(
      'SELECT * FROM questionnaires WHERE id = ?',
      [questionnaireId]
    );
    
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    
    // Get response statistics
    const [[stats]] = await pool.execute(
      `SELECT 
        COUNT(*) as total_responses,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as valid_responses,
        SUM(CASE WHEN status = 'partial' THEN 1 ELSE 0 END) as invalid_responses,
        AVG(duration) as avg_duration,
        MIN(duration) as min_duration,
        MAX(duration) as max_duration
       FROM responses WHERE questionnaire_id = ?`,
      [questionnaireId]
    );
    
    // Calculate completion rate
    const completionRate = stats.total_responses > 0 
      ? ((stats.valid_responses / stats.total_responses) * 100).toFixed(2)
      : 0;
    
    // Get device distribution
    const [deviceRows] = await pool.execute(
      `SELECT 
        CASE 
          WHEN LOWER(device_info) LIKE '%mobile%' OR LOWER(device_info) LIKE '%android%' OR LOWER(device_info) LIKE '%iphone%' THEN 'Mobile'
          WHEN LOWER(device_info) LIKE '%tablet%' OR LOWER(device_info) LIKE '%ipad%' THEN 'Tablet'
          ELSE 'PC'
        END as device_type,
        COUNT(*) as count
       FROM responses WHERE questionnaire_id = ?
       GROUP BY device_type`,
      [questionnaireId]
    );
    
    const deviceDistribution = {};
    deviceRows.forEach(row => {
      deviceDistribution[row.device_type] = row.count;
    });
    
    // Get time trend (last 7 days)
    const [timeTrend] = await pool.execute(
      `SELECT DATE(created_at) as date, COUNT(*) as count
       FROM responses 
       WHERE questionnaire_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
       GROUP BY DATE(created_at)
       ORDER BY date`,
      [questionnaireId]
    );
    
    res.json({
      code: 0,
      data: {
        total_responses: stats.total_responses || 0,
        valid_responses: stats.valid_responses || 0,
        invalid_responses: stats.invalid_responses || 0,
        completion_rate: parseFloat(completionRate),
        avg_duration: Math.round(stats.avg_duration || 0),
        min_duration: stats.min_duration || 0,
        max_duration: stats.max_duration || 0,
        device_distribution: deviceDistribution,
        time_trend: timeTrend
      }
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get question statistics
router.get('/questionnaire/:questionnaireId/question/:questionId', authMiddleware, async (req, res) => {
  try {
    const { questionnaireId, questionId } = req.params;
    
    // Get question info
    const [questions] = await pool.execute(
      'SELECT * FROM questions WHERE id = ? AND questionnaire_id = ?',
      [questionId, questionnaireId]
    );
    
    if (questions.length === 0) {
      return res.status(404).json({ code: 4001, message: '题目不存在' });
    }
    
    const question = questions[0];
    const questionType = question.type;
    
    // Get all answers for this question
    const [answers] = await pool.execute(
      `SELECT a.value FROM answers a
       JOIN responses r ON a.response_id = r.id
       WHERE a.question_id = ? AND r.questionnaire_id = ? AND r.status = 'completed'`,
      [questionId, questionnaireId]
    );
    
    const total = answers.length;
    let statistics = {};
    
    switch (questionType) {
      case 'single': {
        // Single choice - count distribution
        const distribution = {};
        answers.forEach(ans => {
          const value = JSON.parse(ans.value);
          const key = Array.isArray(value) ? value[0] : value;
          distribution[key] = (distribution[key] || 0) + 1;
        });
        
        statistics = {
          distribution: Object.entries(distribution).map(([option, count]) => ({
            option,
            count,
            percentage: total > 0 ? ((count / total) * 100).toFixed(2) : 0
          }))
        };
        break;
      }
      
      case 'multiple': {
        // Multiple choice - count each option
        const distribution = {};
        answers.forEach(ans => {
          const values = JSON.parse(ans.value);
          if (Array.isArray(values)) {
            values.forEach(v => {
              distribution[v] = (distribution[v] || 0) + 1;
            });
          }
        });
        
        statistics = {
          distribution: Object.entries(distribution).map(([option, count]) => ({
            option,
            count,
            percentage: total > 0 ? ((count / total) * 100).toFixed(2) : 0
          }))
        };
        break;
      }
      
      case 'scale':
      case 'rating':
      case 'slider': {
        // Scale/Rating/Slider - calculate average, median, distribution
        const values = answers
          .map(ans => parseInt(JSON.parse(ans.value)))
          .filter(v => !isNaN(v))
          .sort((a, b) => a - b);
        
        if (values.length > 0) {
          const sum = values.reduce((a, b) => a + b, 0);
          const avg = (sum / values.length).toFixed(2);
          const median = values[Math.floor(values.length / 2)];
          const mode = values.sort((a, b) =>
            values.filter(v => v === a).length - values.filter(v => v === b).length
          ).pop();
          
          // Distribution
          const distribution = {};
          values.forEach(v => {
            distribution[v] = (distribution[v] || 0) + 1;
          });
          
          statistics = {
            average: parseFloat(avg),
            median,
            mode,
            min: Math.min(...values),
            max: Math.max(...values),
            distribution: Object.entries(distribution).map(([value, count]) => ({
              value: parseInt(value),
              count,
              percentage: ((count / values.length) * 100).toFixed(2)
            }))
          };
        }
        break;
      }
      
      case 'text': {
        // Text - get sample answers
        const samples = answers
          .map(ans => JSON.parse(ans.value))
          .filter(v => v && v.trim().length > 0)
          .slice(0, 10);
        
        statistics = { samples };
        break;
      }
      
      default:
        statistics = { message: '暂不支持该题型的统计' };
    }
    
    res.json({
      code: 0,
      data: {
        question_id: questionId,
        question_title: question.title,
        question_type: questionType,
        total,
        statistics
      }
    });
  } catch (error) {
    console.error('Get question statistics error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Get cross analysis
router.get('/questionnaire/:questionnaireId/cross-analysis', authMiddleware, async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { dimension_x, dimension_y } = req.query;
    
    if (!dimension_x || !dimension_y) {
      return res.status(400).json({ code: 1001, message: '请选择两个维度进行交叉分析' });
    }
    
    // Get questions
    const [questions] = await pool.execute(
      'SELECT id, title, type FROM questions WHERE questionnaire_id = ?',
      [questionnaireId]
    );
    
    const xQuestion = questions.find(q => q.id == dimension_x);
    const yQuestion = questions.find(q => q.id == dimension_y);
    
    if (!xQuestion || !yQuestion) {
      return res.status(404).json({ code: 4001, message: '题目不存在' });
    }
    
    // Get answers
    const [answers] = await pool.execute(
      `SELECT a1.value as x_value, a2.value as y_value
       FROM answers a1
       JOIN answers a2 ON a1.response_id = a2.response_id
       JOIN responses r ON a1.response_id = r.id
       WHERE a1.question_id = ? AND a2.question_id = ? AND r.status = 'completed'`,
      [dimension_x, dimension_y]
    );
    
    // Build matrix
    const matrix = {};
    const xLabels = new Set();
    const yLabels = new Set();
    
    answers.forEach(ans => {
      const x = JSON.parse(ans.x_value);
      const y = JSON.parse(ans.y_value);
      const xKey = Array.isArray(x) ? x[0] : x;
      const yKey = Array.isArray(y) ? y[0] : y;
      
      xLabels.add(xKey);
      yLabels.add(yKey);
      
      if (!matrix[xKey]) matrix[xKey] = {};
      matrix[xKey][yKey] = (matrix[xKey][yKey] || 0) + 1;
    });
    
    // Build response matrix with all combinations
    const xLabelsArr = Array.from(xLabels);
    const yLabelsArr = Array.from(yLabels);
    const formattedMatrix = [];
    
    xLabelsArr.forEach(xKey => {
      yLabelsArr.forEach(yKey => {
        formattedMatrix.push({ 
          x: xKey, 
          y: yKey, 
          count: matrix[xKey]?.[yKey] || 0 
        });
      });
    });
    
    res.json({
      code: 0,
      data: {
        dimension_x: { id: xQuestion.id, title: xQuestion.title },
        dimension_y: { id: yQuestion.id, title: yQuestion.title },
        x_labels: xLabelsArr,
        y_labels: yLabelsArr,
        matrix: formattedMatrix
      }
    });
  } catch (error) {
    console.error('Get cross analysis error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

// Public cross analysis (for sharing)
router.get('/questionnaire/:questionnaireId/cross-analysis/public', async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    const { dimension_x, dimension_y } = req.query;
    
    if (!dimension_x || !dimension_y) {
      return res.status(400).json({ code: 1001, message: '请选择两个维度进行交叉分析' });
    }
    
    // Get questions
    const [questions] = await pool.execute(
      'SELECT id, title, type FROM questions WHERE questionnaire_id = ?',
      [questionnaireId]
    );
    
    const xQuestion = questions.find(q => q.id == dimension_x);
    const yQuestion = questions.find(q => q.id == dimension_y);
    
    if (!xQuestion || !yQuestion) {
      return res.status(404).json({ code: 4001, message: '题目不存在' });
    }
    
    // Get answers
    const [answers] = await pool.execute(
      `SELECT a1.value as x_value, a2.value as y_value
       FROM answers a1
       JOIN answers a2 ON a1.response_id = a2.response_id
       JOIN responses r ON a1.response_id = r.id
       WHERE a1.question_id = ? AND a2.question_id = ? AND r.status = 'completed'`,
      [dimension_x, dimension_y]
    );
    
    // Build matrix
    const matrix = {};
    const xLabels = new Set();
    const yLabels = new Set();
    
    answers.forEach(ans => {
      const x = JSON.parse(ans.x_value);
      const y = JSON.parse(ans.y_value);
      const xKey = Array.isArray(x) ? x[0] : x;
      const yKey = Array.isArray(y) ? y[0] : y;
      
      xLabels.add(xKey);
      yLabels.add(yKey);
      
      if (!matrix[xKey]) matrix[xKey] = {};
      matrix[xKey][yKey] = (matrix[xKey][yKey] || 0) + 1;
    });
    
    // Build response matrix with all combinations
    const xLabelsArr = Array.from(xLabels);
    const yLabelsArr = Array.from(yLabels);
    const formattedMatrix = [];
    
    xLabelsArr.forEach(xKey => {
      yLabelsArr.forEach(yKey => {
        formattedMatrix.push({ 
          x: xKey, 
          y: yKey, 
          count: matrix[xKey]?.[yKey] || 0 
        });
      });
    });
    
    res.json({
      code: 0,
      data: {
        dimension_x: { id: xQuestion.id, title: xQuestion.title },
        dimension_y: { id: yQuestion.id, title: yQuestion.title },
        x_labels: xLabelsArr,
        y_labels: yLabelsArr,
        matrix: formattedMatrix
      }
    });
  } catch (error) {
    console.error('Get cross analysis error:', error);
    res.status(500).json({ code: 1000, message: '服务器内部错误' });
  }
});

module.exports = router;
