const mysql = require('mysql2/promise');
require('dotenv').config();
const config = require('../config');

async function initDatabase() {
  // Connect without database first
  const connection = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password
  });

  console.log('Creating database...');
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${config.db.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.query(`USE \`${config.db.database}\``);

  console.log('Creating tables...');

  // Users table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS \`users\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '用户ID',
      \`username\` VARCHAR(50) NOT NULL COMMENT '用户名',
      \`password_hash\` VARCHAR(255) NOT NULL COMMENT '密码哈希',
      \`nickname\` VARCHAR(50) DEFAULT NULL COMMENT '昵称',
      \`role\` ENUM('admin', 'manager', 'viewer') NOT NULL DEFAULT 'manager' COMMENT '角色',
      \`email\` VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
      \`phone\` VARCHAR(20) DEFAULT NULL COMMENT '手机号',
      \`avatar\` VARCHAR(500) DEFAULT NULL COMMENT '头像URL',
      \`status\` ENUM('active', 'inactive') NOT NULL DEFAULT 'active' COMMENT '状态',
      \`last_login_at\` DATETIME DEFAULT NULL COMMENT '最后登录时间',
      \`last_login_ip\` VARCHAR(45) DEFAULT NULL COMMENT '最后登录IP',
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
      \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uk_username\` (\`username\`),
      UNIQUE KEY \`uk_email\` (\`email\`),
      KEY \`idx_status\` (\`status\`),
      KEY \`idx_created_at\` (\`created_at\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表'
  `);

  // Questionnaires table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS \`questionnaires\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '问卷ID',
      \`title\` VARCHAR(255) NOT NULL COMMENT '问卷标题',
      \`description\` TEXT DEFAULT NULL COMMENT '问卷描述',
      \`cover_image\` VARCHAR(500) DEFAULT NULL COMMENT '封面图片',
      \`category_id\` BIGINT UNSIGNED DEFAULT NULL COMMENT '分类ID',
      \`settings\` JSON DEFAULT NULL COMMENT '问卷设置',
      \`status\` ENUM('draft', 'published', 'closed') NOT NULL DEFAULT 'draft' COMMENT '状态',
      \`password\` VARCHAR(100) DEFAULT NULL COMMENT '访问密码',
      \`response_count\` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '答卷数量',
      \`view_count\` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '浏览次数',
      \`start_time\` DATETIME DEFAULT NULL COMMENT '开始时间',
      \`end_time\` DATETIME DEFAULT NULL COMMENT '结束时间',
      \`share_url\` VARCHAR(500) DEFAULT NULL COMMENT '分享链接',
      \`creator_id\` BIGINT UNSIGNED NOT NULL COMMENT '创建者ID',
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
      \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
      \`published_at\` DATETIME DEFAULT NULL COMMENT '发布时间',
      \`closed_at\` DATETIME DEFAULT NULL COMMENT '关闭时间',
      PRIMARY KEY (\`id\`),
      KEY \`idx_category_id\` (\`category_id\`),
      KEY \`idx_creator_id\` (\`creator_id\`),
      KEY \`idx_status\` (\`status\`),
      KEY \`idx_created_at\` (\`created_at\`),
      KEY \`idx_published_at\` (\`published_at\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='问卷表'
  `);

  // Questions table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS \`questions\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '题目ID',
      \`questionnaire_id\` BIGINT UNSIGNED NOT NULL COMMENT '问卷ID',
      \`type\` ENUM('single', 'multiple', 'text', 'scale', 'rating', 'slider', 'sort', 'upload', 'matrix', 'date', 'location', 'section') NOT NULL COMMENT '题型',
      \`title\` VARCHAR(500) NOT NULL COMMENT '题目标题',
      \`description\` TEXT DEFAULT NULL COMMENT '题目描述',
      \`options\` JSON DEFAULT NULL COMMENT '选项配置',
      \`validation\` JSON DEFAULT NULL COMMENT '验证规则',
      \`required\` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否必填',
      \`sort_order\` INT NOT NULL DEFAULT 0 COMMENT '排序',
      \`logic\` JSON DEFAULT NULL COMMENT '条件逻辑',
      \`matrix_config\` JSON DEFAULT NULL COMMENT '矩阵题配置',
      \`creator_id\` BIGINT UNSIGNED NOT NULL COMMENT '创建者ID',
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
      \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
      PRIMARY KEY (\`id\`),
      KEY \`idx_questionnaire_id\` (\`questionnaire_id\`),
      KEY \`idx_sort_order\` (\`sort_order\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='题目表'
  `);

  // Responses table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS \`responses\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '答卷ID',
      \`questionnaire_id\` BIGINT UNSIGNED NOT NULL COMMENT '问卷ID',
      \`user_id\` BIGINT UNSIGNED DEFAULT NULL COMMENT '用户ID(登录用户)',
      \`token\` VARCHAR(64) DEFAULT NULL COMMENT '匿名Token',
      \`ip_address\` VARCHAR(45) DEFAULT NULL COMMENT 'IP地址',
      \`ip_location\` VARCHAR(100) DEFAULT NULL COMMENT 'IP归属地',
      \`device_info\` VARCHAR(500) DEFAULT NULL COMMENT '设备信息',
      \`browser\` VARCHAR(50) DEFAULT NULL COMMENT '浏览器',
      \`os\` VARCHAR(50) DEFAULT NULL COMMENT '操作系统',
      \`screen_size\` VARCHAR(20) DEFAULT NULL COMMENT '屏幕分辨率',
      \`duration\` INT UNSIGNED DEFAULT NULL COMMENT '答题时长(秒)',
      \`status\` ENUM('completed', 'partial', 'screen_out') NOT NULL DEFAULT 'completed' COMMENT '状态',
      \`submit_type\` ENUM('auto', 'manual') NOT NULL DEFAULT 'manual' COMMENT '提交方式',
      \`referer\` VARCHAR(500) DEFAULT NULL COMMENT '来源页面',
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
      \`submitted_at\` DATETIME DEFAULT NULL COMMENT '提交时间',
      PRIMARY KEY (\`id\`),
      KEY \`idx_questionnaire_id\` (\`questionnaire_id\`),
      KEY \`idx_user_id\` (\`user_id\`),
      KEY \`idx_token\` (\`token\`),
      KEY \`idx_ip_address\` (\`ip_address\`),
      KEY \`idx_status\` (\`status\`),
      KEY \`idx_submitted_at\` (\`submitted_at\`),
      KEY \`idx_created_at\` (\`created_at\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='答卷表'
  `);

  // Answers table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS \`answers\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '答案ID',
      \`response_id\` BIGINT UNSIGNED NOT NULL COMMENT '答卷ID',
      \`question_id\` BIGINT UNSIGNED NOT NULL COMMENT '题目ID',
      \`value\` TEXT DEFAULT NULL COMMENT '答案值',
      \`extra\` JSON DEFAULT NULL COMMENT '额外信息',
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
      PRIMARY KEY (\`id\`),
      KEY \`idx_response_id\` (\`response_id\`),
      KEY \`idx_question_id\` (\`question_id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='答案表'
  `);

  // Attachments table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS \`attachments\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '附件ID',
      \`answer_id\` BIGINT UNSIGNED NOT NULL COMMENT '答案ID',
      \`file_name\` VARCHAR(255) NOT NULL COMMENT '文件名',
      \`file_url\` VARCHAR(500) NOT NULL COMMENT '文件URL',
      \`file_size\` BIGINT UNSIGNED DEFAULT NULL COMMENT '文件大小(字节)',
      \`file_type\` VARCHAR(50) DEFAULT NULL COMMENT '文件类型',
      \`mime_type\` VARCHAR(100) DEFAULT NULL COMMENT 'MIME类型',
      \`width\` INT DEFAULT NULL COMMENT '图片宽度',
      \`height\` INT DEFAULT NULL COMMENT '图片高度',
      \`duration\` INT DEFAULT NULL COMMENT '视频/音频时长(秒)',
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
      PRIMARY KEY (\`id\`),
      KEY \`idx_answer_id\` (\`answer_id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='附件表'
  `);

  // Categories table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS \`categories\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '分类ID',
      \`name\` VARCHAR(100) NOT NULL COMMENT '分类名称',
      \`parent_id\` BIGINT UNSIGNED DEFAULT NULL COMMENT '父分类ID',
      \`sort_order\` INT NOT NULL DEFAULT 0 COMMENT '排序',
      \`creator_id\` BIGINT UNSIGNED NOT NULL COMMENT '创建者ID',
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
      \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
      PRIMARY KEY (\`id\`),
      KEY \`idx_parent_id\` (\`parent_id\`),
      KEY \`idx_sort_order\` (\`sort_order\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='分类表'
  `);

  // Response progress table
  await connection.execute(`
    CREATE TABLE IF NOT EXISTS \`response_progress\` (
      \`id\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '进度ID',
      \`questionnaire_id\` BIGINT UNSIGNED NOT NULL COMMENT '问卷ID',
      \`token\` VARCHAR(64) NOT NULL COMMENT '匿名Token',
      \`answers\` JSON DEFAULT NULL COMMENT '答题进度',
      \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
      \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`uk_questionnaire_token\` (\`questionnaire_id\`, \`token\`),
      KEY \`idx_token\` (\`token\`),
      KEY \`idx_updated_at\` (\`updated_at\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='答题进度表'
  `);

  console.log('Inserting default data...');

  // Insert default admin user (password: admin123)
  const bcrypt = require('bcryptjs');
  const passwordHash = await bcrypt.hash('admin123', 10);
  
  await connection.execute(`
    INSERT INTO users (username, password_hash, nickname, role, email, status)
    VALUES ('admin', ?, '系统管理员', 'admin', 'admin@mozin.cn', 'active')
  `, [passwordHash]);

  // Insert default categories
  await connection.execute(`
    INSERT INTO categories (name, parent_id, sort_order, creator_id)
    VALUES ('客户调研', NULL, 1, 1),
           ('员工调查', NULL, 2, 1),
           ('市场活动', NULL, 3, 1),
           ('满意度', NULL, 4, 1)
  `);

  console.log('Database initialization completed!');
  console.log('Default admin login: username=admin, password=admin123');
  
  await connection.end();
}

initDatabase().catch(console.error);
