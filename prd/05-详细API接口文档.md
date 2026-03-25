# Mozin 问卷系统 - 详细API接口文档

**版本**: v1.0  
**日期**: 2026-03-24  
**作者**: 小代

---

## 一、接口规范

### 1.1 基本约定

| 项目 | 规范 |
|---|---|
| 基础URL | `https://api.mozin.cn/v1` |
| 认证方式 | Bearer Token (JWT) |
| 请求格式 | JSON (`Content-Type: application/json`) |
| 响应格式 | JSON |
| 字符编码 | UTF-8 |
| 时间格式 | ISO 8601 (`2026-03-24T10:30:00Z`) |

### 1.2 响应格式

**成功响应**
```json
{
  "code": 0,
  "message": "success",
  "data": { },
  "timestamp": "2026-03-24T10:30:00Z"
}
```

**错误响应**
```json
{
  "code": 1001,
  "message": "参数错误",
  "details": {},
  "timestamp": "2026-03-24T10:30:00Z"
}
```

### 1.3 状态码

| 状态码 | 说明 |
|---|---|
| 200 | 成功 |
| 201 | 创建成功 |
| 400 | 请求参数错误 |
| 401 | 未授权 |
| 403 | 无权限 |
| 404 | 资源不存在 |
| 409 | 资源冲突 |
| 422 | 业务验证失败 |
| 429 | 请求过于频繁 |
| 500 | 服务器内部错误 |

### 1.4 分页参数

| 参数 | 类型 | 说明 |
|---|---|---|
| page | int | 页码，默认1 |
| page_size | int | 每页数量，默认20，最大100 |

**响应示例**
```json
{
  "data": [],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total": 100,
    "total_pages": 5
  }
}
```

---

## 二、认证接口

### 2.1 登录

```
POST /auth/login
```

**请求体**
```json
{
  "username": "admin",
  "password": "test123456",
  "captcha": "abc123",
  "captcha_key": "xxx"
}
```

**响应**
```json
{
  "code": 0,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "xxx",
    "expires_in": 7200,
    "user": {
      "id": "1001",
      "username": "admin",
      "nickname": "管理员",
      "role": "admin",
      "avatar": "https://xxx.com/avatar.png"
    }
  }
}
```

### 2.2 登出

```
POST /auth/logout
```

**请求头**
```
Authorization: Bearer <token>
```

**响应**
```json
{
  "code": 0,
  "message": "success"
}
```

### 2.3 刷新Token

```
POST /auth/refresh
```

**请求体**
```json
{
  "refresh_token": "xxx"
}
```

**响应**
```json
{
  "code": 0,
  "data": {
    "token": "eyJhbGci...",
    "expires_in": 7200
  }
}
```

### 2.4 获取当前用户

```
GET /auth/me
```

**响应**
```json
{
  "code": 0,
  "data": {
    "id": "1001",
    "username": "admin",
    "nickname": "管理员",
    "role": "admin",
    "email": "admin@mozin.cn",
    "phone": "13800138000",
    "avatar": "https://xxx.com/avatar.png",
    "created_at": "2026-01-01T00:00:00Z"
  }
}
```

---

## 三、用户管理接口

### 3.1 用户列表

```
GET /users
```

**查询参数**
| 参数 | 类型 | 说明 |
|---|---|---|
| page | int | 页码 |
| page_size | int | 每页数量 |
| role | string | 角色筛选(admin/manager/viewer) |
| keyword | string | 搜索(用户名/昵称/邮箱) |
| status | string | 状态(active/inactive) |

**响应**
```json
{
  "code": 0,
  "data": [
    {
      "id": "1001",
      "username": "admin",
      "nickname": "管理员",
      "role": "admin",
      "email": "admin@mozin.cn",
      "status": "active",
      "created_at": "2026-01-01T00:00:00Z",
      "last_login_at": "2026-03-24T10:00:00Z"
    }
  ],
  "pagination": {}
}
```

### 3.2 创建用户

```
POST /users
```

**请求体**
```json
{
  "username": "newuser",
  "password": "123456",
  "nickname": "新用户",
  "email": "user@mozin.cn",
  "phone": "13800138000",
  "role": "manager"
}
```

### 3.3 获取用户详情

```
GET /users/:id
```

### 3.4 更新用户

```
PUT /users/:id
```

**请求体**
```json
{
  "nickname": "新昵称",
  "email": "new@mozin.cn",
  "role": "viewer"
}
```

### 3.5 删除用户

```
DELETE /users/:id
```

### 3.6 修改密码

```
POST /users/:id/password
```

**请求体**
```json
{
  "old_password": "123456",
  "new_password": "654321"
}
```

---

## 四、问卷管理接口

### 4.1 问卷列表

```
GET /questionnaires
```

**查询参数**
| 参数 | 类型 | 说明 |
|---|---|---|
| page | int | 页码 |
| page_size | int | 每页数量 |
| status | string | 状态(draft/published/closed) |
| keyword | string | 搜索问卷标题 |
| creator_id | string | 创建者ID |
| category_id | string | 分类ID |
| start_date | string | 创建开始日期 |
| end_date | string | 创建结束日期 |

**响应**
```json
{
  "code": 0,
  "data": [
    {
      "id": "2001",
      "title": "客户满意度调查",
      "description": "感谢您参加本次调查",
      "status": "published",
      "response_count": 1234,
      "category_id": "c1",
      "creator_id": "1001",
      "created_at": "2026-03-20T10:00:00Z",
      "updated_at": "2026-03-20T10:00:00Z",
      "published_at": "2026-03-20T10:30:00Z"
    }
  ],
  "pagination": {}
}
```

### 4.2 创建问卷

```
POST /questionnaires
```

**请求体**
```json
{
  "title": "客户满意度调查",
  "description": "感谢您参加本次调查",
  "category_id": "c1",
  "settings": {
    "anonymous": false,
    "one_response_per_ip": true,
    "show_ip": true,
    "start_time": "2026-03-25T00:00:00Z",
    "end_time": "2026-04-25T23:59:59Z",
    "thank_page_title": "感谢您的参与",
    "thank_page_content": "您的意见对我们很重要",
    "custom_domain": "survey.mozin.cn"
  }
}
```

**settings 详细说明**
| 字段 | 类型 | 说明 |
|---|---|---|
| anonymous | boolean | 是否匿名填写 |
| one_response_per_ip | boolean | 是否每个IP限答一次 |
| show_ip | boolean | 是否显示IP地址 |
| start_time | string | 开始时间 |
| end_time | string | 结束时间 |
| thank_page_title | string | 感谢页标题 |
| thank_page_content | string | 感谢页内容 |
| custom_domain | string | 自定义域名 |

### 4.3 获取问卷详情

```
GET /questionnaires/:id
```

**响应**
```json
{
  "code": 0,
  "data": {
    "id": "2001",
    "title": "客户满意度调查",
    "description": "感谢您参加本次调查",
    "cover_image": "https://xxx.com/cover.png",
    "status": "published",
    "settings": {},
    "questions": [
      {
        "id": "q1",
        "type": "single",
        "title": "您的年龄是？",
        "options": [
          {"id": "o1", "text": "18-25岁"},
          {"id": "o2", "text": "26-35岁"}
        ],
        "required": true,
        "sort_order": 1,
        "logic": null
      }
    ],
    "response_count": 1234,
    "creator_id": "1001",
    "created_at": "2026-03-20T10:00:00Z",
    "updated_at": "2026-03-20T10:00:00Z",
    "published_at": "2026-03-20T10:30:00Z"
  }
}
```

### 4.4 更新问卷

```
PUT /questionnaires/:id
```

**请求体**
```json
{
  "title": "新标题",
  "description": "新描述",
  "settings": {}
}
```

### 4.5 删除问卷

```
DELETE /questionnaires/:id
```

### 4.6 发布问卷

```
POST /questionnaires/:id/publish
```

**响应**
```json
{
  "code": 0,
  "data": {
    "status": "published",
    "published_at": "2026-03-24T10:00:00Z",
    "share_url": "https://q.mozin.cn/s/abc123"
  }
}
```

### 4.7 关闭问卷

```
POST /questionnaires/:id/close
```

### 4.8 复制问卷

```
POST /questionnaires/:id/duplicate
```

**响应**
```json
{
  "code": 0,
  "data": {
    "new_id": "2002",
    "title": "客户满意度调查(副本)"
  }
}
```

### 4.9 预览问卷

```
GET /questionnaires/:id/preview
```

**查询参数**
| 参数 | 类型 | 说明 |
|---|---|---|
| token | string | 预览Token(可选) |

---

## 五、题目管理接口

### 5.1 获取题目列表

```
GET /questionnaires/:id/questions
```

**响应**
```json
{
  "code": 0,
  "data": [
    {
      "id": "q1",
      "type": "single",
      "title": "您的年龄是？",
      "description": "",
      "options": [
        {"id": "o1", "text": "18-25岁"},
        {"id": "o2", "text": "26-35岁"}
      ],
      "required": true,
      "sort_order": 1,
      "validation": {},
      "logic": null
    }
  ]
}
```

### 5.2 创建题目

```
POST /questionnaires/:id/questions
```

**请求体 - 单选题**
```json
{
  "type": "single",
  "title": "您的年龄是？",
  "description": "",
  "options": [
    {"text": "18-25岁"},
    {"text": "26-35岁"},
    {"text": "36-45岁"},
    {"text": "45岁以上"}
  ],
  "required": true,
  "has_other": true,
  "random_options": false
}
```

**请求体 - 多选题**
```json
{
  "type": "multiple",
  "title": "您使用过哪些功能？",
  "options": [
    {"text": "问卷创建"},
    {"text": "数据统计"},
    {"text": "导出功能"}
  ],
  "required": true,
  "min_select": 1,
  "max_select": 3,
  "has_other": false
}
```

**请求体 - 填空题**
```json
{
  "type": "text",
  "title": "您的建议是？",
  "required": false,
  "validation": {
    "type": "text",
    "min_length": 0,
    "max_length": 500,
    "placeholder": "请输入您的建议"
  }
}
```

**请求体 - 量表题**
```json
{
  "type": "scale",
  "title": "您对服务满意度评分？",
  "required": true,
  "scale_min": 1,
  "scale_max": 5,
  "scale_min_label": "非常不满意",
  "scale_max_label": "非常满意"
}
```

**请求体 - 评分题**
```json
{
  "type": "rating",
  "title": "给我们的产品评分",
  "required": true,
  "max_stars": 5,
  "show_score": true
}
```

**请求体 - 排序题**
```json
{
  "type": "sort",
  "title": "请按重要性排序",
  "required": true,
  "options": [
    {"text": "价格"},
    {"text": "质量"},
    {"text": "服务"}
  ]
}
```

**请求体 - 上传题**
```json
{
  "type": "upload",
  "title": "上传您的产品图片",
  "required": true,
  "upload_type": "image",
  "max_count": 3,
  "max_size": 5,
  "allowed_types": ["jpg", "png"]
}
```

**请求体 - 矩阵题**
```json
{
  "type": "matrix",
  "title": "请评价以下各项",
  "required": true,
  "matrix_type": "single",
  "rows": [
    {"id": "r1", "text": "产品质量"},
    {"id": "r2", "text": "配送速度"},
    {"id": "r3", "text": "售后服务"}
  ],
  "columns": [
    {"id": "c1", "text": "满意"},
    {"id": "c2", "text": "一般"},
    {"id": "c3", "text": "不满意"}
  ]
}
```

**请求体 - 日期题**
```json
{
  "type": "date",
  "title": "您的出生日期？",
  "required": true,
  "date_format": "YYYY-MM-DD",
  "date_range": {
    "start": "1950-01-01",
    "end": "2026-12-31"
  }
}
```

**请求体 - 地理位置**
```json
{
  "type": "location",
  "title": "您的所在地？",
  "required": true,
  "location_type": "city"
}
```

### 5.3 更新题目

```
PUT /questions/:id
```

### 5.4 删除题目

```
DELETE /questions/:id
```

### 5.5 题目排序

```
PUT /questionnaires/:id/questions/sort
```

**请求体**
```json
{
  "orders": [
    {"id": "q1", "sort_order": 1},
    {"id": "q3", "sort_order": 2},
    {"id": "q2", "sort_order": 3}
  ]
}
```

### 5.6 题目复制

```
POST /questions/:id/duplicate
```

---

## 六、条件逻辑接口

### 6.1 设置题目逻辑

```
PUT /questions/:id/logic
```

**请求体**
```json
{
  "enabled": true,
  "rules": [
    {
      "id": "rule1",
      "conditions": [
        {
          "question_id": "q1",
          "operator": "equals",
          "value": "A"
        }
      ],
      "action": "jump",
      "target_question_id": "q3"
    }
  ]
}
```

**条件运算符**
| 运算符 | 说明 |
|---|---|
| equals | 等于 |
| not_equals | 不等于 |
| contains | 包含 |
| not_contains | 不包含 |
| greater_than | 大于 |
| less_than | 小于 |
| between | 介于 |
| is_empty | 为空 |
| is_not_empty | 不为空 |

**动作类型**
| 动作 | 说明 |
|---|---|
| jump | 跳转到指定题目 |
| show | 显示题目 |
| hide | 隐藏题目 |
| required | 设为必填 |
| optional | 设为选填 |

---

## 七、答卷管理接口

### 7.1 答卷列表

```
GET /questionnaires/:id/responses
```

**查询参数**
| 参数 | 类型 | 说明 |
|---|---|---|
| page | int | 页码 |
| page_size | int | 每页数量 |
| status | string | 状态(completed/partial) |
| start_date | string | 提交开始时间 |
| end_date | string | 提交结束时间 |
| keyword | string | 搜索(IP地址/备注) |

**响应**
```json
{
  "code": 0,
  "data": [
    {
      "id": "3001",
      "questionnaire_id": "2001",
      "user_id": null,
      "ip_address": "192.168.1.1",
      "device_info": "Chrome/110.0.0",
      "duration": 205,
      "status": "completed",
      "submitted_at": "2026-03-24T10:30:00Z"
    }
  ],
  "pagination": {}
}
```

### 7.2 获取答卷详情

```
GET /responses/:id
```

**响应**
```json
{
  "code": 0,
  "data": {
    "id": "3001",
    "questionnaire_id": "2001",
    "user_id": null,
    "ip_address": "192.168.1.1",
    "device_info": "Chrome/110.0.0",
    "duration": 205,
    "status": "completed",
    "submitted_at": "2026-03-24T10:30:00Z",
    "answers": [
      {
        "question_id": "q1",
        "question_title": "您的年龄是？",
        "value": "26-35岁"
      },
      {
        "question_id": "q2",
        "question_title": "您的建议是？",
        "value": "服务很好"
      }
    ]
  }
}
```

### 7.3 提交答卷

```
POST /questionnaires/:id/submit
```

**请求体**
```json
{
  "answers": [
    {"question_id": "q1", "value": "26-35岁"},
    {"question_id": "q2", "value": "服务很好"},
    {"question_id": "q3", "value": ["选项A", "选项B"]}
  ],
  "device_info": "Chrome/110.0.0"
}
```

**响应**
```json
{
  "code": 0,
  "data": {
    "response_id": "3002",
    "submitted_at": "2026-03-24T10:35:00Z",
    "thank_page": {
      "title": "感谢您的参与",
      "content": "您的意见对我们很重要"
    }
  }
}
```

### 7.4 删除答卷

```
DELETE /responses/:id
```

### 7.5 批量删除答卷

```
POST /questionnaires/:id/responses/batch-delete
```

**请求体**
```json
{
  "ids": ["3001", "3002", "3003"]
}
```

---

## 八、数据统计接口

### 8.1 统计概览

```
GET /questionnaires/:id/statistics
```

**响应**
```json
{
  "code": 0,
  "data": {
    "total_responses": 1234,
    "valid_responses": 1200,
    "invalid_responses": 34,
    "completion_rate": 97.2,
    "avg_duration": 205,
    "device_distribution": {
      "PC": 45,
      "Mobile": 50,
      "Tablet": 5
    },
    "source_distribution": {
      "Direct": 800,
      "WeChat": 300,
      "QRCode": 134
    },
    "time_trend": [
      {"date": "2026-03-18", "count": 50},
      {"date": "2026-03-19", "count": 65}
    ]
  }
}
```

### 8.2 题目统计

```
GET /questionnaires/:id/statistics/questions/:questionId
```

**响应 - 单选题**
```json
{
  "code": 0,
  "data": {
    "question_id": "q1",
    "question_title": "您的年龄是？",
    "question_type": "single",
    "total": 1200,
    "statistics": {
      "distribution": [
        {"option": "18-25岁", "count": 360, "percentage": 30},
        {"option": "26-35岁", "count": 540, "percentage": 45},
        {"option": "36-45岁", "count": 240, "percentage": 20},
        {"option": "45岁以上", "count": 60, "percentage": 5}
      ]
    }
  }
}
```

**响应 - 量表题**
```json
{
  "code": 0,
  "data": {
    "question_id": "q2",
    "question_title": "满意度评分",
    "question_type": "scale",
    "total": 1200,
    "statistics": {
      "average": 4.3,
      "median": 4,
      "mode": 5,
      "std_dev": 0.9,
      "min": 1,
      "max": 5,
      "distribution": [
        {"value": 1, "count": 30, "percentage": 2.5},
        {"value": 2, "count": 60, "percentage": 5},
        {"value": 3, "count": 180, "percentage": 15},
        {"value": 4, "count": 360, "percentage": 30},
        {"value": 5, "count": 570, "percentage": 47.5}
      ]
    }
  }
}
```

**响应 - 填空题**
```json
{
  "code": 0,
  "data": {
    "question_id": "q3",
    "question_title": "您的建议",
    "question_type": "text",
    "total": 1200,
    "statistics": {
      "word_cloud": [
        {"word": "服务好", "count": 150},
        {"word": "性价比高", "count": 120},
        {"word": "需要改进", "count": 80}
      ],
      "samples": [
        "服务态度很好",
        "希望价格更优惠"
      ]
    }
  }
}
```

### 8.3 交叉分析

```
GET /questionnaires/:id/statistics/cross-analysis
```

**查询参数**
| 参数 | 类型 | 说明 |
|---|---|---|
| dimension_x | string | X维度题目ID |
| dimension_y | string | Y维度题目ID |

**响应**
```json
{
  "code": 0,
  "data": {
    "dimension_x": {
      "id": "q1",
      "title": "年龄段"
    },
    "dimension_y": {
      "id": "q2",
      "title": "满意度"
    },
    "matrix": [
      {
        "x": "18-25岁",
        "y": "满意",
        "count": 100
      },
      {
        "x": "18-25岁",
        "y": "一般",
        "count": 50
      }
    ]
  }
}
```

---

## 九、数据导出接口

### 9.1 导出答卷数据

```
POST /questionnaires/:id/export
```

**请求体**
```json
{
  "type": "excel",
  "format": "xlsx",
  "scope": "all",
  "filters": {
    "status": "completed",
    "start_date": "2026-03-01",
    "end_date": "2026-03-31"
  },
  "columns": [
    {"key": "id", "label": "答卷ID"},
    {"key": "submitted_at", "label": "提交时间"},
    {"key": "q1", "label": "Q1:年龄"}
  ]
}
```

**响应**
```json
{
  "code": 0,
  "data": {
    "task_id": "task_123",
    "status": "processing",
    "download_url": null,
    "expired_at": null
  }
}
```

### 9.2 查询导出状态

```
GET /exports/:task_id
```

**响应**
```json
{
  "code": 0,
  "data": {
    "task_id": "task_123",
    "status": "completed",
    "download_url": "https://xxx.com/exports/task_123.xlsx",
    "expired_at": "2026-03-25T10:00:00Z",
    "file_size": 2048000
  }
}
```

### 9.3 导出统计报表

```
POST /questionnaires/:id/export/report
```

**请求体**
```json
{
  "type": "pdf",
  "include_cover": true,
  "include_toc": true,
  "charts": ["pie", "bar", "line"]
}
```

---

## 十、分类管理接口

### 10.1 分类列表

```
GET /categories
```

### 10.2 创建分类

```
POST /categories
```

**请求体**
```json
{
  "name": "客户调研",
  "parent_id": null,
  "sort_order": 1
}
```

### 10.3 更新分类

```
PUT /categories/:id
```

### 10.4 删除分类

```
DELETE /categories/:id
```

---

## 十一、公共接口

### 11.1 上传文件

```
POST /upload
```

**请求体 (multipart/form-data)**
| 字段 | 类型 | 说明 |
|---|---|---|
| file | File | 文件 |
| type | string | 类型(image/document) |

**响应**
```json
{
  "code": 0,
  "data": {
    "file_id": "file_123",
    "file_name": "image.png",
    "file_url": "https://xxx.com/uploads/image.png",
    "file_size": 102400,
    "mime_type": "image/png"
  }
}
```

### 11.2 获取配置

```
GET /config
```

### 11.3 验证码

```
GET /captcha
```

**响应**
```json
{
  "code": 0,
  "data": {
    "captcha_key": "xxx",
    "captcha_image": "data:image/svg+xml;base64,..."
  }
}
```

---

## 十二、Webhook接口

### 12.1 创建Webhook

```
POST /webhooks
```

**请求体**
```json
{
  "name": "答卷提交通知",
  "url": "https://your-server.com/webhook",
  "event": "response.submitted",
  "secret": "xxx"
}
```

### 12.2 Webhook事件

| 事件 | 说明 |
|---|---|
| questionnaire.created | 问卷创建 |
| questionnaire.published | 问卷发布 |
| questionnaire.closed | 问卷关闭 |
| response.submitted | 答卷提交 |
| response.deleted | 答卷删除 |

**Webhook Payload**
```json
{
  "event": "response.submitted",
  "timestamp": "2026-03-24T10:30:00Z",
  "data": {
    "questionnaire_id": "2001",
    "response_id": "3001"
  }
}
```

---

## 错误码汇总

| 错误码 | 说明 |
|---|---|
| 1000 | 系统错误 |
| 1001 | 参数错误 |
| 1002 | 资源不存在 |
| 1003 | 资源已存在 |
| 1004 | 无权限 |
| 1005 | 未授权 |
| 1006 | Token过期 |
| 1007 | Token无效 |
| 2001 | 用户名或密码错误 |
| 2002 | 用户已被禁用 |
| 2003 | 角色不存在 |
| 3001 | 问卷不存在 |
| 3002 | 问卷未发布 |
| 3003 | 问卷已关闭 |
| 3004 | 问卷已删除 |
| 4001 | 题目不存在 |
| 4002 | 题型不支持 |
| 4003 | 逻辑配置错误 |
| 5001 | 答卷不存在 |
| 5002 | 已提交过答卷 |
| 5003 | IP限制 |
| 5004 | 答题时间已过期 |
| 6001 | 导出任务不存在 |
| 6002 | 导出任务进行中 |
| 6003 | 导出文件已过期 |
