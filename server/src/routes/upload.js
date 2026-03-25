const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = `${uuidv4()}${ext}`;
    cb(null, filename);
  }
});

// File filter
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件类型'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});

// Upload single file (public - for respondents)
router.post('/file', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ code: 1001, message: '请上传文件' });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    
    res.json({
      code: 0,
      data: {
        filename: req.file.originalname,
        file_url: fileUrl,
        file_size: req.file.size,
        mime_type: req.file.mimetype
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ code: 1000, message: '上传失败' });
  }
});

// Upload multiple files
router.post('/files', upload.array('files', 5), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ code: 1001, message: '请上传文件' });
    }

    const files = req.files.map(file => ({
      filename: file.originalname,
      file_url: `/uploads/${file.filename}`,
      file_size: file.size,
      mime_type: file.mimetype
    }));

    res.json({
      code: 0,
      data: files
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ code: 1000, message: '上传失败' });
  }
});

// Delete file (auth required)
router.delete('/file', authMiddleware, async (req, res) => {
  try {
    const { file_url } = req.body;
    
    if (!file_url) {
      return res.status(400).json({ code: 1001, message: '文件路径不能为空' });
    }

    // Extract filename from URL
    const filename = path.basename(file_url);
    const filePath = path.join(__dirname, '../uploads', filename);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({ code: 0, message: '删除成功' });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({ code: 1000, message: '删除失败' });
  }
});

module.exports = router;
