# Mozin 问卷调查系统 PRD

**版本**: v1.0  
**作者**: 小代  
**日期**: 2026-03-24  
**状态**: 初稿

---

## 一、产品概述

### 1.1 产品背景

随着 Mozin 业务发展，需要一款自研的问卷调查系统，用于：
- 客户满意度调研
- 内部员工调查
- 市场活动反馈
- 线上线下活动收集

现有问卷工具（问卷星、腾讯问卷）存在数据安全、定制化程度低等问题，需要自建系统。

### 1.2 产品定位

**产品名称**: Mozin 问卷调查系统  
**产品类型**: B/S Web 应用 + H5 移动端  
**核心功能**: 拖拽式问卷创建 + 数据统计与分析  
**目标用户**: 公司内部运营、产品、市场、HR 等部门

### 1.3 产品形态

| 端 | 用途 | 技术 |
|---|---|---|
| **管理后台** | 问卷管理、数据分析 | Web 端（响应式） |
| **答题端 H5** | 用户填写问卷 | H5 嵌入网页 / 微信小程序 |
| **答题端 Web** | PC 端填写 | 响应式网页 |

---

## 二、产品结构

```
┌─────────────────────────────────────────────────────────────┐
│                      Mozin 问卷系统                          │
├─────────────────────┬─────────────────────┬───────────────────┤
│    问卷管理后台      │     答题端 H5       │    答题端 Web     │
│  ┌───────────────┐  │  ┌───────────────┐ │  ┌─────────────┐ │
│  │ 账号登录      │  │  │ 问卷列表      │  │ │ 问卷填写    │ │
│  │ 问卷管理      │  │  │ 问卷填写      │  │ │ 提交成功    │ │
│  │ 问卷编辑(拖拽)│  │  │ 进度条        │  │ │             │ │
│  │ 数据统计      │  │  │ 提交结果      │  │ │             │ │
│  │ 可视化图表    │  │  └───────────────┘ │  └─────────────┘ │
│  │ Excel 导出    │  │                    │                   │
│  └───────────────┘  │                    │                   │
└─────────────────────┴─────────────────────┴───────────────────┘
```

---

## 三、功能模块

### 3.1 用户模块

#### 3.1.1 登录注册

| 功能 | 说明 |
|---|---|
| 账号密码登录 | 企业账号体系，支持账号密码 |
| 权限管理 | 管理员 / 普通用户 |
| 登出 | 安全退出 |

#### 3.1.2 权限说明

| 角色 | 功能 |
|---|---|
| **超级管理员** | 全部功能 |
| **问卷管理员** | 创建/编辑/删除问卷、查看统计数据 |
| **问卷查看者** | 只读查看统计结果 |

### 3.2 问卷管理模块

#### 3.2.1 问卷列表

- 我的问卷 / 全部问卷（按权限）
- 状态筛选：全部 / 已发布 / 未发布 / 已关闭
- 搜索：问卷名称
- 操作：编辑 / 复制 / 删除 / 预览 / 查看数据

#### 3.2.2 新建问卷

```
┌──────────────────────────────────────────────┐
│  新建问卷                                      │
├──────────────────────────────────────────────┤
│  问卷标题: [________________________]         │
│  问卷描述: [________________________]         │
│  分类:     [____▼____]                        │
│  设置:     ○ 匿名填写  ○ 需登录               │
│           ○ 每人限答1次                       │
│           ○ 显示IP                            │
│  开始时间: [____]  结束时间: [____]           │
│                                              │
│  ──────────── 问卷内容 ────────────          │
│                                              │
│  ┌────────────────────────────────────┐      │
│  │ + 单选题    + 多选题    + 填空题   │      │
│  │ + 量表题    + 评分题    + 排序题   │      │
│  │ + 上传题    + 矩阵题    + 地理位置 │      │
│  └────────────────────────────────────┘      │
│                                              │
│  [ 保存草稿 ]  [ 预览 ]  [ 发布 ]            │
└──────────────────────────────────────────────┘
```

#### 3.2.3 拖拽编辑器

| 组件类型 | 说明 | 可配置项 |
|---|---|---|
| **单选题** | 单项选择 | 选项、是否必填、是否其他选项 |
| **多选题** | 多项选择 | 选项数量限制、是否必填 |
| **填空题** | 单行/多行文本 | 验证规则（手机/邮箱/数字） |
| **量表题** | 1-5 / 1-10 分值 | 分值范围、标签 |
| **评分题** | 星级评价 | 星星数量、是否显示分数 |
| **排序题** | 拖拽排序 | 选项、是否必填 |
| **上传题** | 图片/文件上传 | 文件类型、大小限制 |
| **矩阵题** | 行列组合 | 行标题、列标题、单选/多选 |
| **地理位置** | 获取用户位置 | 经纬度、地址 |
| **日期题** | 选择日期 | 日期格式 |
| **分段题** | 个人信息收集 | 字段自定义 |

#### 3.2.4 拖拽操作

- 从左侧组件库拖拽到中间画布
- 拖拽调整题目顺序
- 点击题目弹出属性配置面板
- 复制 / 删除题目
- 条件逻辑设置（选A跳转到X题）

#### 3.2.5 问卷设置

| 设置项 | 说明 |
|---|---|
| 问卷基础信息 | 标题、描述、封面图 |
| 答题限制 | 匿名/需登录、IP限制、答题次数 |
| 时间限制 | 开始/结束时间 |
| 感谢页面 | 提交后显示内容 |
| 自定义域名 | 绑定独立域名 |

### 3.3 答卷管理模块

#### 3.3.1 答卷列表

- 按问卷筛选
- 按时间/状态筛选
- 导出全部答卷
- 查看答卷详情

#### 3.3.2 答卷详情

- 答题者信息（IP、时间、设备）
- 每题答案
- 答题时长

### 3.4 数据统计模块

#### 3.4.1 统计概览

```
┌────────────────────────────────────────────────────────────┐
│  问卷名称：客户满意度调查                        [导出]    │
├────────────────────────────────────────────────────────────┤
│  总收集: 1,234 份  │  有效: 1,200  │  有效率: 97.2%        │
│  平均时长: 3分25秒 │  完答率: 95%  │  昨日新增: +56       │
├────────────────────────────────────────────────────────────┤
│                                                            │
│   [图表1: 提交趋势]     [图表2: 来源分布]                   │
│                                                            │
│   [图表3: 设备分布]     [图表4: 地域分布]                   │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

#### 3.4.2 题目统计

| 图表类型 | 适用题型 |
|---|---|
| 饼图 | 单选题、多选题 |
| 柱状图 | 量表题、评分题 |
| 折线图 | 时间趋势 |
| 条形图 | 排序题 |
| 词云 | 填空题关键词 |
| 表格 | 矩阵题 |

#### 3.4.3 交叉分析

- 选择两个维度进行交叉分析
- 支持多维度下钻

#### 3.4.4 导出功能

- **Excel 导出**：全部数据 / 当前筛选数据
- **统计报表导出**：PDF 格式统计报告
- **原始数据导出**：CSV 格式

---

## 四、用户流程

### 4.1 管理员流程

```
登录 → 仪表盘 → 创建问卷 → 拖拽设计 → 发布问卷 → 查看数据 → 导出报告
```

### 4.2 答题者流程

```
打开链接 → 阅读问卷 → 逐题填写 → 提交 → 显示感谢页
```

### 4.3 流程图

```
┌─────────┐     ┌─────────┐     ┌─────────┐     ┌─────────┐
│  登录   │────▶│ 创建问卷 │────▶│ 发布问卷 │────▶│ 收集答卷│
└─────────┘     └─────────┘     └─────────┘     └─────────┘
                                              │
                                              ▼
                   ┌─────────┐     ┌─────────┐     ┌─────────┐
                   │  数据导出│◀────│ 统计分析 │◀────│  答卷   │
                   └─────────┘     └─────────┘     └─────────┘
```

---

## 五、界面设计

### 5.1 设计规范

#### 颜色系统

| 用途 | 颜色 | 色值 |
|---|---|---|
| 主色 | 品牌蓝 | #2563EB |
| 辅色 | 科技蓝 | #3B82F6 |
| 强调色 | 橙色 | #F59E0B |
| 成功色 | 绿色 | #10B981 |
| 警告色 | 黄色 | #FBBF24 |
| 错误色 | 红色 | #EF4444 |
| 背景色 | 浅灰 | #F9FAFB |
| 文字主色 | 深灰 | #1F2937 |
| 文字辅色 | 中灰 | #6B7280 |

#### 字体系统

- **主字体**: Inter / Noto Sans SC
- **标题**: 700 weight, 24-32px
- **正文**: 400 weight, 14-16px
- **辅助文字**: 400 weight, 12px

#### 间距系统

- 基础单位: 4px
- 常用间距: 8 / 12 / 16 / 24 / 32 / 48px

#### 圆角系统

- 小: 4px
- 中: 8px
- 大: 12px
- 圆: 9999px

### 5.2 响应式断点

| 设备 | 宽度 | 布局 |
|---|---|---|
| 移动端 H5 | < 768px | 单列，全宽 |
| 平板 | 768px - 1024px | 双列/单列自适应 |
| 桌面 Web | > 1024px | 多列布局 |

### 5.3 原型图说明

> **设计工具建议**: Figma / Sketch  
> **高保真程度**: 像素级还原设计稿

#### 核心页面

1. **登录页** - 简洁的企业风格登录界面
2. **仪表盘** - 数据概览卡片 + 快捷入口
3. **问卷列表页** - 表格 + 筛选 + 分页
4. **问卷编辑器** - 左侧组件栏 + 中间画布 + 右侧属性
5. **数据统计页** - 图表网格 + 导出按钮
6. **H5 答题页** - 移动端优化的表单布局
7. **Web 答题页** - 响应式双栏布局

---

## 六、技术架构

### 6.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        用户访问层                            │
│   ┌──────────┐    ┌──────────┐    ┌──────────┐            │
│   │  H5 移动端 │    │  Web 端   │    │  管理后台  │            │
│   └─────┬─────┘    └─────┬─────┘    └─────┬─────┘            │
└────────┼────────────────┼────────────────┼──────────────────┘
         │                │                │
         ▼                ▼                ▼
┌─────────────────────────────────────────────────────────────┐
│                        API 网关层                            │
│                    Nginx / Kong / APISIX                     │
└─────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│                        应用服务层                            │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐              │
│  │ 问卷服务   │  │ 答卷服务   │  │ 统计服务   │              │
│  │ (问卷 CRUD)│  │ (答卷收集) │  │ (数据聚合) │              │
│  └────────────┘  └────────────┘  └────────────┘              │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐              │
│  │ 用户服务   │  │ 文件服务   │  │ 导出服务   │              │
│  │ (认证鉴权) │  │ (图片/文件) │  │ (Excel)   │              │
│  └────────────┘  └────────────┘  └────────────┘              │
└─────────────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────────────┐
│                        数据存储层                            │
│  ┌────────────┐  ┌────────────┐  ┌────────────┐              │
│  │  MySQL     │  │  Redis     │  │  OSS/MinIO │              │
│  │ (主数据库)  │  │ (缓存/会话) │  │ (文件存储) │              │
│  └────────────┘  └────────────┘  └────────────┘              │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 技术选型

#### 前端技术栈

| 层级 | 技术 | 说明 |
|---|---|---|
| **框架** | Vue 3 + TypeScript | 主流前端框架 |
| **状态管理** | Pinia | Vue 3 推荐 |
| **UI 组件库** | Element Plus / Ant Design Vue | 企业级组件 |
| **拖拽引擎** | VueDraggable / SortableJS | 拖拽排序 |
| **图表库** | ECharts | 统计可视化 |
| **表格** | AG Grid / Tables | 高性能表格 |
| **Excel 导出** | ExcelJS / xlsx | 前端导出 |
| **H5 适配** | Vant / UniApp | 移动端组件 |
| **构建工具** | Vite | 快速构建 |

#### 后端技术栈

| 层级 | 技术 | 说明 |
|---|---|---|
| **语言** | Node.js / Python | 推荐 Node.js |
| **框架** | NestJS / Express / Fastify | 企业级框架 |
| **ORM** | Prisma / TypeORM | 数据库操作 |
| **数据库** | MySQL 8.0 | 主数据库 |
| **缓存** | Redis 6.x | 会话/缓存 |
| **文件存储** | MinIO / 阿里云 OSS | 图片/附件 |
| **API 文档** | Swagger | 接口文档 |
| **任务队列** | Bull / Celery | 异步任务 |
| **Excel 生成** | ExcelJS (Node) | 后端导出 |

#### 部署架构

| 层级 | 技术 | 说明 |
|---|---|---|
| **容器** | Docker | 标准化部署 |
| **编排** | Docker Compose / K8s | 服务编排 |
| **反向代理** | Nginx | 负载均衡 |
| **CI/CD** | GitHub Actions / GitLab CI | 持续集成 |
| **监控** | Prometheus + Grafana | 运维监控 |
| **日志** | ELK / Loki | 日志收集 |

### 6.3 数据库设计

#### 核心表结构

```sql
-- 用户表
CREATE TABLE users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'manager', 'viewer') DEFAULT 'manager',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 问卷表
CREATE TABLE questionnaires (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  cover_image VARCHAR(500),
  settings JSON,  -- 问卷设置
  status ENUM('draft', 'published', 'closed') DEFAULT 'draft',
  start_time DATETIME,
  end_time DATETIME,
  creator_id BIGINT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 题目表
CREATE TABLE questions (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  questionnaire_id BIGINT NOT NULL,
  type ENUM('single', 'multiple', 'text', 'scale', 'rating', 'sort', 'upload', 'matrix', 'date', 'location') NOT NULL,
  title VARCHAR(500) NOT NULL,
  options JSON,  -- 选项配置
  validation JSON,  -- 验证规则
  required BOOLEAN DEFAULT FALSE,
  sort_order INT NOT NULL,
  logic JSON,  -- 条件逻辑
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (questionnaire_id) REFERENCES questionnaires(id) ON DELETE CASCADE
);

-- 答卷表
CREATE TABLE responses (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  questionnaire_id BIGINT NOT NULL,
  user_id BIGINT,  -- 登录用户ID，匿名时为空
  ip_address VARCHAR(45),
  device_info VARCHAR(500),
  duration INT,  -- 答题时长(秒)
  status ENUM('completed', 'partial') DEFAULT 'completed',
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (questionnaire_id) REFERENCES questionnaires(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 答案表
CREATE TABLE answers (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  response_id BIGINT NOT NULL,
  question_id BIGINT NOT NULL,
  value TEXT,  -- 答案值(JSON存储)
  FOREIGN KEY (response_id) REFERENCES responses(id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
);

-- 附件表
CREATE TABLE attachments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  answer_id BIGINT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_url VARCHAR(500) NOT NULL,
  file_size BIGINT,
  file_type VARCHAR(50),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (answer_id) REFERENCES answers(id) ON DELETE CASCADE
);
```

### 6.4 API 设计

#### 认证接口

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | /api/auth/login | 账号密码登录 |
| POST | /api/auth/logout | 登出 |
| GET | /api/auth/me | 获取当前用户 |

#### 问卷接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/questionnaires | 问卷列表 |
| POST | /api/questionnaires | 创建问卷 |
| GET | /api/questionnaires/:id | 获取问卷详情 |
| PUT | /api/questionnaires/:id | 更新问卷 |
| DELETE | /api/questionnaires/:id | 删除问卷 |
| POST | /api/questionnaires/:id/publish | 发布问卷 |
| POST | /api/questionnaires/:id/close | 关闭问卷 |
| GET | /api/questionnaires/:id/preview | 预览问卷 |

#### 题目接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/questionnaires/:id/questions | 获取题目列表 |
| POST | /api/questionnaires/:id/questions | 创建题目 |
| PUT | /api/questions/:id | 更新题目 |
| DELETE | /api/questions/:id | 删除题目 |
| PUT | /api/questionnaires/:id/questions/sort | 题目排序 |

#### 答卷接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/questionnaires/:id/responses | 答卷列表 |
| GET | /api/responses/:id | 答卷详情 |
| POST | /api/questionnaires/:id/submit | 提交答卷 |

#### 统计接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | /api/questionnaires/:id/statistics | 统计概览 |
| GET | /api/questionnaires/:id/statistics/question/:questionId | 题目统计 |
| GET | /api/questionnaires/:id/statistics/export | 导出数据 |

### 6.5 核心模块设计

#### 拖拽编辑器架构

```
┌─────────────────────────────────────────────────────────────┐
│                    Vue 组件树                                │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐     │
│  │ComponentPane│    │  EditorPane │    │ PropertyPane │     │
│  │(左侧组件库) │    │  (中间画布)  │    │ (右侧属性)   │     │
│  └─────────────┘    └─────────────┘    └─────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    状态管理 (Pinia)                          │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  questionnaireStore                                 │   │
│  │  - questions: Question[]                            │   │
│  │  - selectedQuestion: string                        │   │
│  │  - addQuestion(type)                               │   │
│  │  - removeQuestion(id)                              │   │
│  │  - updateQuestion(id, data)                        │   │
│  │  - reorderQuestions(from, to)                     │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

#### 统计计算模块

```typescript
// 统计计算服务
class StatisticsService {
  
  // 计算题目统计数据
  calculateQuestionStats(questionId: string, responses: Response[]): QuestionStatResult {
    const answers = responses.map(r => r.answers[questionId]);
    
    switch (question.type) {
      case 'single':
        return this.calculateSingleChoice(answers);
      case 'multiple':
        return this.calculateMultipleChoice(answers);
      case 'scale':
        return this.calculateScale(answers);
      case 'text':
        return this.calculateText(answers);
      // ...
    }
  }
  
  // 单选题统计 - 饼图/柱状图
  calculateSingleChoice(answers: Answer[]): SingleChoiceStat {
    const distribution = {};
    answers.forEach(a => {
      distribution[a.value] = (distribution[a.value] || 0) + 1;
    });
    return { distribution, total: answers.length };
  }
  
  // 量表题统计 - 平均分/分布图
  calculateScale(answers: Answer[]): ScaleStat {
    const values = answers.map(a => parseInt(a.value)).filter(v => !isNaN(v));
    return {
      average: values.reduce((a, b) => a + b, 0) / values.length,
      distribution: this.getDistribution(values),
      min: Math.min(...values),
      max: Math.max(...values)
    };
  }
  
  // 填空题统计 - 词云
  calculateText(answers: Answer[]): TextStat {
    const words = answers.flatMap(a => this.extractKeywords(a.value));
    return { keywords: this.getWordFrequency(words) };
  }
}
```

### 6.6 Excel 导出模块

```typescript
// Excel 导出服务
class ExportService {
  
  // 导出答卷数据
  async exportResponses(questionnaireId: string, options: ExportOptions): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    
    // Sheet1: 答卷数据
    const dataSheet = workbook.addWorksheet('答卷数据');
    const questions = await this.getQuestions(questionnaireId);
    const responses = await this.getResponses(questionnaireId);
    
    // 表头
    dataSheet.addRow(['答卷ID', '提交时间', '答题时长', 'IP地址', ...questions.map(q => q.title)]);
    
    // 数据行
    responses.forEach(response => {
      dataSheet.addRow([
        response.id,
        response.submittedAt,
        response.duration,
        response.ipAddress,
        ...questions.map(q => response.answers[q.id])
      ]);
    });
    
    // Sheet2: 统计汇总
    const statSheet = workbook.addWorksheet('统计汇总');
    // ... 添加统计数据
    
    return workbook.xlsx.writeBuffer();
  }
}
```

---

## 七、非功能需求

### 7.1 性能要求

| 指标 | 要求 |
|---|---|
| 页面加载时间 | < 2s |
| 问卷提交响应 | < 500ms |
| 1000题问卷渲染 | < 1s |
| 10万答卷统计 | < 5s |
| 支持并发 | 1000 QPS |

### 7.2 安全要求

- 密码加密存储（bcrypt）
- SQL 注入防护
- XSS 防护
- CSRF 防护
- 接口限流
- 敏感数据脱敏

### 7.3 兼容性要求

| 平台 | 最低版本 |
|---|---|
| Chrome | 90+ |
| Firefox | 88+ |
| Safari | 14+ |
| iOS Safari | 14+ |
| Android Chrome | 90+ |
| 微信内置浏览器 | 8.0+ |

### 7.4 响应式适配

- **H5 (< 768px)**: 单列布局，触摸优化
- **平板 (768-1024px)**: 自适应双列
- **桌面 (> 1024px)**: 多列完整布局

---

## 八、项目里程碑

| 阶段 | 周期 | 主要交付物 |
|---|---|---|
| **Phase 1: 基础框架** | 2周 | 项目搭建、数据库设计、基础CRUD |
| **Phase 2: 问卷管理** | 3周 | 拖拽编辑器、问卷发布 |
| **Phase 3: 答卷收集** | 2周 | 答题端H5/Web、答卷提交 |
| **Phase 4: 数据统计** | 3周 | 统计概览、图表、可视化 |
| **Phase 5: 导出功能** | 1周 | Excel导出、报表 |
| **Phase 6: 测试上线** | 2周 | 测试、修复、部署 |
| **总计** | **13周** | |

---

## 九、风险与挑战

| 风险 | 影响 | 应对方案 |
|---|---|---|
| 拖拽编辑器复杂 | 开发周期长 | 使用成熟库，分步实现 |
| 大量答卷统计性能 | 查询慢 | 预计算、缓存、异步处理 |
| 跨端兼容性 | H5适配工作量大 | 使用UniApp一套代码 |
| Excel大文件导出 | 内存问题 | 流式导出、分批处理 |

---

## 十、附录

### 10.1 参考产品

- 问卷星: https://www.wjx.cn
- 腾讯问卷: https://wj.qq.com
- 问卷网: https://www.wenjuan.com

### 10.2 设计资源

- 组件库: Element Plus (https://element-plus.org)
- 图表库: ECharts (https://echarts.apache.org)
- 拖拽库: VueDraggable (https://sortablejs.github.io/vue.draggable.next)

---

*文档版本记录*
- v1.0 (2026-03-24): 初始版本
