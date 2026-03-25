const express = require('express');
const ExcelJS = require('exceljs');
const pool = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Export responses to Excel
router.get('/questionnaire/:questionnaireId/excel', authMiddleware, async (req, res) => {
  try {
    const { questionnaireId } = req.params;
    
    // Check questionnaire ownership
    const [q] = await pool.execute(
      'SELECT * FROM questionnaires WHERE id = ?',
      [questionnaireId]
    );
    
    if (q.length === 0) {
      return res.status(404).json({ code: 3001, message: '问卷不存在' });
    }
    
    if (q[0].creator_id != req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 1004, message: '无权限' });
    }
    
    // Get questionnaire title
    const questionnaireTitle = q[0].title;
    
    // Get questions
    const [questions] = await pool.execute(
      'SELECT id, type, title, options FROM questions WHERE questionnaire_id = ? ORDER BY sort_order',
      [questionnaireId]
    );
    
    // Get responses
    const [responses] = await pool.execute(
      `SELECT r.id, r.ip_address, r.device_info, r.duration, r.status, r.created_at, r.submitted_at,
              u.username, u.nickname
       FROM responses r
       LEFT JOIN users u ON r.user_id = u.id
       WHERE r.questionnaire_id = ? AND r.status = 'completed'
       ORDER BY r.created_at DESC`,
      [questionnaireId]
    );
    
    // Get all answers
    const [answers] = await pool.execute(
      'SELECT response_id, question_id, value, extra FROM answers'
    );
    
    // Build answer map: responseId -> { questionId: value }
    const answerMap = {};
    answers.forEach(ans => {
      if (!answerMap[ans.response_id]) {
        answerMap[ans.response_id] = {};
      }
      let value = ans.value;
      try {
        value = JSON.parse(ans.value);
      } catch (e) {}
      
      let extra = null;
      try {
        if (ans.extra) extra = typeof ans.extra === 'string' ? JSON.parse(ans.extra) : ans.extra;
      } catch (e) {}
      
      let strValue = '';
      // Handle different question types
      if (Array.isArray(value)) {
        strValue = value.join(', ');
      } else if (typeof value === 'object' && value !== null) {
        // Handle matrix questions
        strValue = JSON.stringify(value);
      } else {
        strValue = value;
      }
      
      if (extra && extra.remark) {
        strValue += ` (补充说明: ${extra.remark})`;
      }
      
      answerMap[ans.response_id][ans.question_id] = strValue;
    });
    
    // Create workbook
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Mozin问卷系统';
    workbook.created = new Date();
    
    // Sheet 1: Response data
    const responseSheet = workbook.addWorksheet('答卷数据');
    
    // Build header
    const headers = ['序号', '提交时间', 'IP地址', '设备信息', '答题时长(秒)', '用户名', '昵称'];
    questions.forEach(q => {
      headers.push(`Q${q.sort_order}: ${q.title}`);
    });
    
    responseSheet.addRow(headers);
    
    // Style header
    const headerRow = responseSheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFCCE5F2' }
    };
    
    // Add data
    responses.forEach((response, index) => {
      const row = [
        index + 1,
        response.submitted_at ? new Date(response.submitted_at).toLocaleString('zh-CN') : '',
        response.ip_address || '',
        response.device_info || '',
        response.duration || '',
        response.username || '匿名',
        response.nickname || ''
      ];
      
      questions.forEach(q => {
        row.push(answerMap[response.id]?.[q.id] || '');
      });
      
      responseSheet.addRow(row);
    });
    
    // Auto-fit columns
    responseSheet.columns.forEach(column => {
      let maxLength = 10;
      column.eachCell?.({ includeEmpty: true }, cell => {
        const length = cell.value ? String(cell.value).length : 0;
        if (length > maxLength) {
          maxLength = Math.min(length, 50);
        }
      });
      column.width = maxLength + 2;
    });
    
    // Sheet 2: Statistics summary
    const statsSheet = workbook.addWorksheet('统计汇总');
    
    statsSheet.addRow(['问卷标题', questionnaireTitle]);
    statsSheet.addRow(['总答卷数', responses.length]);
    statsSheet.addRow(['导出时间', new Date().toLocaleString('zh-CN')]);
    statsSheet.addRow([]);
    
    // Statistics for each question
    statsSheet.addRow(['题目统计']);
    statsSheet.addRow(['题号', '题型', '题目', '有效回答数']);
    
    for (const question of questions) {
      const questionAnswers = answers.filter(a => a.question_id === question.id);
      let displayValue = '';
      
      if (question.type === 'single' || question.type === 'multiple') {
        const options = typeof question.options === 'string' ? JSON.parse(question.options) : question.options;
        const counts = {};
        questionAnswers.forEach(ans => {
          let val = ans.value;
          try { val = JSON.parse(ans.value); } catch (e) {}
          if (Array.isArray(val)) {
            val.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
          } else {
            counts[val] = (counts[val] || 0) + 1;
          }
        });
        
        // Add distribution
        statsSheet.addRow([
          `Q${question.sort_order}`,
          getTypeLabel(question.type),
          question.title,
          questionAnswers.length,
          ...(options?.map(o => `${o.text}: ${counts[o.text] || 0}`) || [])
        ]);
      } else {
        statsSheet.addRow([
          `Q${question.sort_order}`,
          getTypeLabel(question.type),
          question.title,
          questionAnswers.length
        ]);
      }
    }
    
    // Set response headers
    const filename = `${questionnaireTitle}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    
    // Send workbook
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Export Excel error:', error);
    res.status(500).json({ code: 1000, message: '导出失败' });
  }
});

function getTypeLabel(type) {
  const typeMap = {
    single: '单选题',
    multiple: '多选题',
    text: '填空题',
    scale: '量表题',
    rating: '评分题',
    slider: '离散滑块',
    sort: '排序题',
    upload: '上传题',
    matrix: '矩阵题',
    date: '日期题'
  };
  return typeMap[type] || type;
}

module.exports = router;
