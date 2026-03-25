<template>
  <div class="questionnaire-editor">
    <div class="editor-header">
      <el-button @click="goBack">返回</el-button>
      <el-button type="primary" @click="saveQuestionnaire" :loading="saving">
        保存问卷
      </el-button>
      <el-button type="success" @click="previewQuestionnaire">预览</el-button>
      <el-button v-if="!isPublished" type="warning" @click="publishQuestionnaire">
        发布问卷
      </el-button>
    </div>
    
    <div class="editor-content">
      <!-- Left: Question Types -->
      <div class="components-panel">
        <h3>题目组件</h3>
        <div class="component-list">
          <div
            v-for="type in questionTypes"
            :key="type.value"
            class="component-item"
            draggable="true"
            @dragstart="onDragStart($event, type.value)"
          >
            <el-icon><component :is="type.icon" /></el-icon>
            <span>{{ type.label }}</span>
          </div>
        </div>
      </div>
      
      <!-- Center: Canvas -->
      <div class="canvas-panel">
        <el-card class="questionnaire-basic">
          <el-form :model="questionnaire" label-width="80px">
            <el-form-item label="问卷标题">
              <el-input v-model="questionnaire.title" placeholder="请输入问卷标题" />
            </el-form-item>
            <el-form-item label="问卷描述">
              <el-input v-model="questionnaire.description" type="textarea" rows="3" placeholder="请输入问卷描述" />
            </el-form-item>
          </el-form>
        </el-card>
        
        <div
          class="questions-canvas"
          @dragover.prevent
          @drop="onDrop"
        >
          <div v-if="questionnaire.questions.length === 0" class="empty-tip">
            从左侧拖拽题目到此处，或点击上方按钮添加题目
          </div>
          
          <VueDraggable
            v-model="questionnaire.questions"
            :animation="200"
            handle=".drag-handle"
            @end="onDragEnd"
          >
            <div
              v-for="(question, index) in questionnaire.questions"
              :key="index"
              class="question-item"
              :class="{ active: selectedIndex === index }"
              @click="selectQuestion(index)"
            >
              <div class="question-header">
                <el-icon class="drag-handle"><Rank /></el-icon>
                <span class="question-type-tag">{{ getTypeLabel(question.type) }}</span>
                <span class="question-number">Q{{ index + 1 }}</span>
                <el-button type="danger" @click.stop="removeQuestion(index)">
                  <el-icon><Delete /></el-icon>
                </el-button>
              </div>
              
              <el-input
                v-model="question.title"
                placeholder="请输入题目标题"
                @click.stop
              />
              
              <!-- Options for choice questions -->
              <div v-if="['single', 'multiple', 'sort'].includes(question.type)" class="options-editor">
                <div v-for="(option, optIndex) in question.options" :key="optIndex" class="option-item">
                  <el-checkbox v-if="question.type === 'multiple'" disabled />
                  <el-radio v-else-if="question.type === 'single'" disabled />
                  <el-input v-model="option.text" placeholder="选项文字" />
                  <el-button type="danger" @click.stop="removeOption(index, Number(optIndex))">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </div>
                <el-button type="primary" @click.stop="addOption(index)">
                  <el-icon><Plus /></el-icon> 添加选项
                </el-button>
              </div>
              
              <!-- Scale options -->
              <div v-if="question.type === 'scale'" class="scale-config">
              </div>

              <!-- Slider options -->
              <div v-if="question.type === 'slider'" class="slider-config">
                <el-divider>滑块配置</el-divider>
                <div class="slider-settings">
                  <div class="setting-item">
                    <span class="setting-label">最小值:</span>
                    <el-input-number v-model="question.validation.min" :step="1" size="small" controls-position="right" />
                  </div>
                  <div class="setting-item">
                    <span class="setting-label">最大值:</span>
                    <el-input-number v-model="question.validation.max" :step="1" size="small" controls-position="right" />
                  </div>
                  <div class="setting-item">
                    <span class="setting-label">步长:</span>
                    <el-input-number v-model="question.validation.step" :min="1" size="small" controls-position="right" />
                  </div>
                </div>
              </div>
              
              <!-- Text question config -->
              <div v-if="question.type === 'text'" class="text-config">
              </div>
              
              <!-- Matrix question config -->
              <div v-if="question.type === 'matrix'" class="matrix-config">
                <el-divider>矩阵配置</el-divider>
                <div class="matrix-rows">
                  <div class="config-label">行设置：</div>
                  <div v-for="(row, rowIndex) in question.matrix_config?.rows" :key="rowIndex" class="matrix-row-item">
                    <el-input v-model="row.text" placeholder="行标题" />
                    <el-button type="danger" @click.stop="removeMatrixRow(index, Number(rowIndex))">
                      <el-icon><Delete /></el-icon>
                    </el-button>
                  </div>
                  <el-button type="primary" @click.stop="addMatrixRow(index)">
                    <el-icon><Plus /></el-icon> 添加行
                  </el-button>
                </div>
                <div class="matrix-cols">
                  <div class="config-label">列设置：</div>
                  <div v-for="(col, colIndex) in question.matrix_config?.columns" :key="colIndex" class="matrix-col-item">
                    <el-input v-model="col.text" placeholder="列标题" />
                    <el-button type="danger" @click.stop="removeMatrixCol(index, Number(colIndex))">
                      <el-icon><Delete /></el-icon>
                    </el-button>
                  </div>
                  <el-button type="primary" @click.stop="addMatrixCol(index)">
                    <el-icon><Plus /></el-icon> 添加列
                  </el-button>
                </div>
                <el-radio-group v-model="question.matrix_config.type" class="matrix-type">
                  <el-radio value="single">单选题式矩阵</el-radio>
                  <el-radio value="scale">量表式矩阵</el-radio>
                </el-radio-group>
              </div>
              
              <!-- Upload question config -->
              <div v-if="question.type === 'upload'" class="upload-config">
                <div class="upload-tip">支持 jpg, png, gif 格式，最大 5MB</div>
              </div>
              
              <!-- Date question config -->
              <div v-if="question.type === 'date'" class="date-config">
              </div>
              
              <!-- Location question config -->
              <div v-if="question.type === 'location'" class="location-config">
                <div class="location-tip">获取用户当前地理位置（经纬度）</div>
              </div>
              
              <!-- Sort question config -->
              <div v-if="question.type === 'sort'" class="sort-config">
                <div class="sort-tip">拖拽选项进行排序</div>
              </div>
              
              <!-- Logic settings -->
              <div v-if="question.type !== 'section'" class="logic-config">
                <el-divider>条件逻辑</el-divider>
                <div class="logic-rules">
                  <div v-for="(rule, ruleIndex) in question.logic" :key="ruleIndex" class="logic-rule-item">
                    <span>当 </span>
                    <el-select v-model="rule.trigger_question_index" placeholder="选择题目" size="small" @change="onTriggerQuestionChange(rule)">
                      <el-option
                        v-for="(q, qIdx) in getPreviousQuestions(index)"
                        :key="qIdx"
                        :label="`Q${qIdx + 1}: ${q.title || '未命名'}`"
                        :value="qIdx"
                      />
                    </el-select>
                    <span> 等于 </span>
                    <el-select v-model="rule.trigger_value" placeholder="选择选项" size="small" :disabled="!rule.trigger_question_index && rule.trigger_question_index !== 0">
                      <el-option
                        v-for="opt in getTriggerOptionsByIndex(rule.trigger_question_index)"
                        :key="opt"
                        :label="opt"
                        :value="opt"
                      />
                    </el-select>
                    <span> 时，跳过本题</span>
                    <el-button type="danger" @click.stop="removeLogicRule(index, Number(ruleIndex))">
                      <el-icon><Delete /></el-icon>
                    </el-button>
                  </div>
                  <el-button type="primary" @click.stop="addLogicRule(index)" :disabled="index === 0">
                    <el-icon><Plus /></el-icon> 添加逻辑
                  </el-button>
                </div>
              </div>
              
              <div class="question-footer">
                <el-checkbox v-model="question.required">设为必填</el-checkbox>
                <el-checkbox v-model="question.has_remark">允许补充说明</el-checkbox>
              </div>
            </div>
          </VueDraggable>
          
          <div class="quick-add">
            <el-button
              v-for="type in questionTypes"
              :key="type.value"
              size="small"
              @click="addQuestion(type.value)"
            >
              <el-icon><component :is="type.icon" /></el-icon>
              {{ type.label }}
            </el-button>
          </div>
        </div>
      </div>
      
      <!-- Right: Properties -->
      <div class="properties-panel">
        <h3>问卷设置</h3>
        <el-form label-width="100px" size="small">
          <el-form-item label="问卷分类">
            <el-select v-model="questionnaire.category_id" placeholder="选择分类" clearable style="width: 100%">
              <el-option
                v-for="cat in categories"
                :key="cat.id"
                :label="cat.name"
                :value="cat.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="访问密码">
            <el-input v-model="questionnaire.password" placeholder="留空则无需密码" show-password clearable />
            <div style="font-size: 12px; color: #909399; margin-top: 4px">
              设置密码后需输入密码才能访问
            </div>
          </el-form-item>
          <el-form-item label="匿名填写">
            <el-switch v-model="questionnaire.settings.anonymous" />
          </el-form-item>
          <el-form-item label="IP限制">
            <el-switch v-model="questionnaire.settings.one_response_per_ip" />
          </el-form-item>
          <el-form-item label="Cookie限制">
            <el-switch v-model="questionnaire.settings.one_response_per_cookie" />
            <div style="font-size: 12px; color: #909399; margin-top: 4px">
              防止同一浏览器重复提交
            </div>
          </el-form-item>
          <el-form-item label="开始时间">
            <el-date-picker
              v-model="questionnaire.start_time"
              type="datetime"
              placeholder="选择开始时间"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="结束时间">
            <el-date-picker
              v-model="questionnaire.end_time"
              type="datetime"
              placeholder="选择结束时间"
              style="width: 100%"
            />
          </el-form-item>
          <el-form-item label="感谢标题">
            <el-input v-model="questionnaire.settings.thank_page_title" />
          </el-form-item>
          <el-form-item label="感谢内容">
            <el-input v-model="questionnaire.settings.thank_page_content" type="textarea" />
          </el-form-item>
        </el-form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { VueDraggable } from 'vue-draggable-plus'
import api from '../utils/api'
import { ElMessage } from 'element-plus'
import { Delete, Plus, Rank } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

const saving = ref(false)
const selectedIndex = ref(-1)

const questionnaire = reactive({
  id: undefined as number | undefined,
  title: '',
  description: '',
  category_id: undefined as number | undefined,
  status: 'draft',
  password: '',
  settings: {
    anonymous: false,
    one_response_per_ip: false,
    thank_page_title: '感谢您的参与',
    thank_page_content: '您的意见对我们很重要'
  } as any,
  start_time: '',
  end_time: '',
  questions: [] as any[]
})

const categories = ref<any[]>([])

const isPublished = computed(() => questionnaire.status === 'published')

const questionTypes = [
  { value: 'single', label: '单选题', icon: 'Circle' },
  { value: 'multiple', label: '多选题', icon: 'Calendar' },
  { value: 'text', label: '填空题', icon: 'Edit' },
  { value: 'scale', label: '量表题', icon: 'ScaleToOriginal' },
  { value: 'rating', label: '评分题', icon: 'Star' },
  { value: 'slider', label: '离散滑块', icon: 'Operation' },
  { value: 'sort', label: '排序题', icon: 'Rank' },
  { value: 'location', label: '地理位置', icon: 'Location' },
  { value: 'matrix', label: '矩阵题', icon: 'Grid' },
  { value: 'upload', label: '上传题', icon: 'Upload' },
  { value: 'date', label: '日期题', icon: 'Calendar' }
]

onMounted(async () => {
  await fetchCategories()
  const id = route.params.id
  // 新建问卷时重置数据
  if (route.path.includes("create")) {
    questionnaire.id = undefined
    questionnaire.title = ""
    questionnaire.description = ""
    questionnaire.category_id = undefined
    questionnaire.password = ""
    questionnaire.settings = { anonymous: false, one_response_per_ip: false, thank_page_title: "感谢您的参与", thank_page_content: "您的意见对我们很重要" }
    questionnaire.start_time = ""
    questionnaire.end_time = ""
    questionnaire.questions = []
  }
  console.log("Route params:", route.params, "Path:", route.path)
  if (id) {
    await fetchQuestionnaire(Number(id))
  }
})

async function fetchCategories() {
  try {
    const response = await api.get('/categories')
    if (response.code === 0) {
      categories.value = response.data
    }
  } catch (error) {
    console.error('获取分类失败', error)
  }
}

async function fetchQuestionnaire(id: number) {
  try {
    const response = await api.get(`/questionnaires/${id}`)
    if (response.code === 0) {
      questionnaire.id = response.data.id
      questionnaire.title = response.data.title
      questionnaire.description = response.data.description || ''
      questionnaire.category_id = response.data.category_id
      questionnaire.status = response.data.status || 'draft'
      questionnaire.password = '' // Don't show actual password
      questionnaire.settings = typeof response.data.settings === 'string' 
        ? JSON.parse(response.data.settings) 
        : response.data.settings || {}
      questionnaire.start_time = response.data.start_time
      questionnaire.end_time = response.data.end_time
      questionnaire.questions = (response.data.questions || []).map((q: any) => {
        // Parse has_remark from validation
        const validation = typeof q.validation === 'string' ? JSON.parse(q.validation) : (q.validation || {})
        q.has_remark = validation.has_remark || false
        return q
      })
    }
  } catch (error) {
    ElMessage.error('获取问卷失败')
  }
}

function onDragStart(event: DragEvent, type: string) {
  event.dataTransfer?.setData('questionType', type)
}

function onDrop(event: DragEvent) {
  const type = event.dataTransfer?.getData('questionType')
  if (type) {
    addQuestion(type)
  }
}

function onDragEnd() {
  // Update sort order after drag
  questionnaire.questions.forEach((q, i) => {
    q.sort_order = i + 1
  })
}

function addQuestion(type: string) {
  const question: any = {
    type,
    title: '',
    required: false,
    has_remark: false,
    sort_order: questionnaire.questions.length + 1,
    logic: []
  }
  
  if (['single', 'multiple', 'sort'].includes(type)) {
    question.options = [
      { id: 1, text: '选项1' },
      { id: 2, text: '选项2' },
      { id: 3, text: '选项3' },
      { id: 4, text: '选项4' }
    ]
  } else if (type === 'scale') {
    question.options = [
      { value: 1, label: '非常不满意' },
      { value: 2, label: '不满意' },
      { value: 3, label: '一般' },
      { value: 4, label: '满意' },
      { value: 5, label: '非常满意' }
    ]
  } else if (type === 'slider') {
    question.validation = {
      min: 0,
      max: 100,
      step: 10
    }
  } else if (type === 'matrix') {
    question.matrix_config = {
      rows: [
        { id: 1, text: '行1' },
        { id: 2, text: '行2' },
        { id: 3, text: '行3' }
      ],
      columns: [
        { id: 1, text: '列1' },
        { id: 2, text: '列2' },
        { id: 3, text: '列3' }
      ],
      type: 'single' // single or scale
    }
    question.options = [
      { value: 1, text: '非常同意' },
      { value: 2, text: '同意' },
      { value: 3, text: '中立' },
      { value: 4, text: '不同意' },
      { value: 5, text: '非常不同意' }
    ]
  } else if (type === 'date') {
    question.validation = {
      format: 'YYYY-MM-DD'
    }
  } else if (type === 'upload') {
    question.validation = {
      max_size: 5, // MB
      allowed_types: ['jpg', 'jpeg', 'png', 'gif']
    }
  }
  
  questionnaire.questions.push(question)
  selectedIndex.value = questionnaire.questions.length - 1
}

function removeQuestion(index: number) {
  questionnaire.questions.splice(index, 1)
  selectedIndex.value = -1
}

function selectQuestion(index: number) {
  selectedIndex.value = index
}

function addOption(questionIndex: number) {
  const options = questionnaire.questions[questionIndex].options
  options.push({
    id: options.length + 1,
    text: `选项${options.length + 1}`
  })
}

const removeOption = (qIndex: number, optIndex: number) => {
  questionnaire.questions[qIndex].options.splice(optIndex, 1)
}

function getTypeLabel(type: string) {
  const typeMap: Record<string, string> = {
    single: '单选题',
    multiple: '多选题',
    text: '填空题',
    scale: '量表题',
    rating: '评分题',
    sort: '排序题',
    matrix: '矩阵题',
    upload: '上传题',
    date: '日期题'
  }
  return typeMap[type] || type
}

// Matrix row/col functions
function addMatrixRow(questionIndex: number) {
  const rows = questionnaire.questions[questionIndex].matrix_config.rows
  rows.push({ id: rows.length + 1, text: `行${rows.length + 1}` })
}

const removeMatrixRow = (qIndex: number, rowIndex: number) => {
  questionnaire.questions[qIndex].matrix_config.rows.splice(rowIndex, 1)
}

function addMatrixCol(questionIndex: number) {
  const cols = questionnaire.questions[questionIndex].matrix_config.columns
  cols.push({ id: cols.length + 1, text: `列${cols.length + 1}` })
}

const removeMatrixCol = (qIndex: number, colIndex: number) => {
  questionnaire.questions[qIndex].matrix_config.columns.splice(colIndex, 1)
}

// Logic functions
function getPreviousQuestions(currentIndex: number) {
  return questionnaire.questions.slice(0, currentIndex).filter(q => 
    ['single', 'multiple', 'rating', 'scale'].includes(q.type)
  )
}


// 新增：通过数组索引获取触发题目的选项
function getTriggerOptionsByIndex(questionIndex: number) {
  if (questionIndex === undefined || questionIndex === null) return []
  const question = questionnaire.questions[questionIndex]
  if (!question) return []
  if (question.options) {
    return question.options.map((o: any) => o.text || o.label)
  }
  if (question.type === 'rating' || question.type === 'scale') {
    const max = question.options?.[0]?.max || 5
    return Array.from({ length: max }, (_, i) => i + 1)
  }
  return []
}

function onTriggerQuestionChange(rule: any) {
  // 当触发题目改变时，清空之前的触发值
  rule.trigger_value = null
}

function addLogicRule(questionIndex: number) {
  if (!questionnaire.questions[questionIndex].logic) {
    questionnaire.questions[questionIndex].logic = []
  }
  questionnaire.questions[questionIndex].logic.push({
    action: 'skip',
    trigger_question_index: null,
    trigger_value: null
  })
}

const removeLogicRule = (qIndex: number, ruleIndex: number) => {
  questionnaire.questions[qIndex].logic.splice(ruleIndex, 1)
}

async function saveQuestionnaire() {
  if (!questionnaire.title) {
    ElMessage.warning('请输入问卷标题')
    return
  }
  
  saving.value = true
  try {
    // Save questionnaire basic info
    let questionnaireId = questionnaire.id
    
    const questionnaireData = {
      title: questionnaire.title,
      description: questionnaire.description,
      category_id: questionnaire.category_id,
      password: questionnaire.password || null,
      settings: questionnaire.settings,
      start_time: questionnaire.start_time,
      end_time: questionnaire.end_time
    }
    
    if (!questionnaireId) {
      const response = await api.post('/questionnaires', questionnaireData)
      
      if (response.code !== 0) {
        throw new Error(response.message)
      }
      
      questionnaireId = response.data.id
      questionnaire.id = questionnaireId
    } else {
      await api.put(`/questionnaires/${questionnaireId}`, questionnaireData)
    }
    
    // Save questions
    for (const question of questionnaire.questions) {
      // 将 trigger_question_index 转换为 trigger_question_id
      const processedLogic = (question.logic || []).map((rule: any) => {
        if (rule.trigger_question_index !== undefined && rule.trigger_question_index !== null) {
          const triggerQuestion = questionnaire.questions[rule.trigger_question_index]
          return {
            action: rule.action,
            trigger_question_id: triggerQuestion?.id || rule.trigger_question_index,
            trigger_value: rule.trigger_value
          }
        }
        return rule
      })
      
      const data = {
        type: question.type,
        title: question.title,
        required: question.required,
        sort_order: question.sort_order,
        options: question.options,
        logic: processedLogic,
        matrix_config: question.matrix_config || null,
        validation: { ...(question.validation || {}), has_remark: question.has_remark || false }
      }
      
      if (question.id) {
        await api.put(`/questions/${question.id}`, data)
      } else {
        const response = await api.post(`/questions/questionnaire/${questionnaireId}`, data)
        question.id = response.data.id
      }
    }
    
    ElMessage.success('保存成功')
  } catch (error: any) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function publishQuestionnaire() {
  if (!questionnaire.id) {
    ElMessage.warning('请先保存问卷')
    return
  }
  
  try {
    const response = await api.post(`/questionnaires/${questionnaire.id}/publish`)
    if (response.code === 0) {
      ElMessage.success('发布成功')
      router.push('/questionnaires')
    } else {
      ElMessage.error(response.message)
    }
  } catch (error: any) {
    ElMessage.error(error.message || '发布失败')
  }
}

function previewQuestionnaire() {
  if (questionnaire.id) {
    window.open(`/respond/${questionnaire.id}`, '_blank')
  } else {
    ElMessage.warning('请先保存问卷')
  }
}

function goBack() {
  router.push('/questionnaires')
}
</script>

<style scoped>
.questionnaire-editor {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: #ffffff;
  padding: 20px;
}

.editor-header {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.editor-content {
  display: flex;
  flex: 1;
  gap: 20px;
  overflow: hidden;
}

/* 组件面板 - IoT风格 */
.components-panel {
  width: 180px;
  background: #ffffff;
  border-radius: 4px;
  padding: 16px;
  overflow-y: auto;
  border: 1px solid #f5f7fa;
}

.components-panel h3 {
  margin: 0 0 16px 0;
  font-size: 14px;
  font-weight: 500;
  color: #5e6c84;
}

.component-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.component-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: #f5f7fa;
  border: 1px solid #e2e5ed;
  border-radius: 4px;
  cursor: grab;
  transition: all 0.2s;
  color: #171a1d;
}

.component-item:hover {
  background: #e8f4ff;
  border-color: #0066ff;
}

.component-item:active {
  cursor: grabbing;
}

/* 画布面板 */
.canvas-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
  background: #ffffff;
  border-radius: 4px;
  padding: 20px;
  border: 1px solid #f5f7fa;
}

.questionnaire-basic {
  background: #ffffff;
  border-radius: 4px;
  border: 1px solid #f5f7fa;
}

.questions-canvas {
  flex: 1;
  min-height: 400px;
  background: #f5f7fa;
  border-radius: 4px;
  padding: 20px;
  border: 2px dashed #e2e5ed;
}

.empty-tip {
  text-align: center;
  padding: 60px 20px;
  color: #8a92a5;
}

/* 题目项 */
.question-item {
  border: 1px solid #e2e5ed;
  border-radius: 4px;
  padding: 16px;
  margin-bottom: 16px;
  cursor: pointer;
  transition: all 0.2s;
  background: #ffffff;
}

.question-item:hover {
  border-color: #0066ff;
}

.question-item.active {
  border-color: #0066ff;
  box-shadow: 0 0 0 2px rgba(0, 102, 255, 0.1);
}

.question-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.drag-handle {
  cursor: grab;
  color: #8a92a5;
}

.question-type-tag {
  font-size: 12px;
  padding: 2px 8px;
  background: #e8f4ff;
  color: #0066ff;
  border-radius: 4px;
}

.question-number {
  flex: 1;
  font-weight: 500;
  color: #171a1d;
}

.options-editor {
  margin-top: 12px;
  padding-left: 24px;
}

.option-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.scale-config,
.text-config {
  margin-top: 12px;
}

.question-footer {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f5f7fa;
}

.quick-add {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 16px;
}

.slider-settings {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  padding: 0 12px;
}

.setting-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.setting-label {
  font-size: 14px;
  color: #5e6c84;
}
.properties-panel {
  width: 280px;
  background: #ffffff;
  border-radius: 4px;
  padding: 16px;
  overflow-y: auto;
  border: 1px solid #f5f7fa;
}

.properties-panel h3 {
  margin: 0 0 16px 0;
  font-size: 14px;
  font-weight: 500;
  color: #5e6c84;
}

.matrix-config,
.upload-config,
.date-config,
.location-config,
.sort-config,
.logic-config {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #f5f7fa;
}

.config-label {
  font-size: 13px;
  color: #5e6c84;
  margin-bottom: 8px;
}

.matrix-row-item,
.matrix-col-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.matrix-type {
  margin-top: 12px;
}

.upload-tip {
  font-size: 12px;
  color: #8a92a5;
  margin-top: 8px;
}

.location-tip,
.sort-tip {
  font-size: 12px;
  color: #8a92a5;
  margin-top: 4px;
}

.logic-rules {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.logic-rule-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  flex-wrap: wrap;
  color: #5e6c84;
}

.logic-rule-item .el-select {
  width: 150px;
}

/* IoT平台通用样式 */
:deep(.el-divider) {
  border-color: #f5f7fa;
}

:deep(.el-divider__text) {
  color: #8a92a5;
  background-color: #ffffff;
}

:deep(.el-checkbox__label) {
  color: #5e6c84 !important;
}

:deep(.el-radio__label) {
  color: #5e6c84 !important;
}

:deep(.el-input__wrapper) {
  background-color: #f5f7fa !important;
  border: 1px solid #e2e5ed !important;
  box-shadow: none !important;
  border-radius: 4px !important;
}

:deep(.el-input__wrapper:hover) {
  border-color: #0066ff !important;
}

:deep(.el-input__wrapper.is-focus) {
  border-color: #0066ff !important;
  box-shadow: 0 0 0 2px rgba(0, 102, 255, 0.1) !important;
}

:deep(.el-input__inner) {
  color: #171a1d !important;
}

:deep(.el-input__inner::placeholder) {
  color: #8a92a5 !important;
}

:deep(.el-form-item__label) {
  color: #5e6c84 !important;
  font-weight: 500;
}

:deep(.el-card) {
  background-color: #ffffff !important;
  border: 1px solid #f5f7fa !important;
  border-radius: 4px !important;
}

:deep(.el-button--primary) {
  background-color: #0066ff !important;
  border-color: #0066ff !important;
  border-radius: 4px !important;
}

:deep(.el-button--primary:hover) {
  background-color: #0052cc !important;
  border-color: #0052cc !important;
}

:deep(.el-button--success) {
  background-color: #00a854 !important;
  border-color: #00a854 !important;
  border-radius: 4px !important;
}

:deep(.el-button--success:hover) {
  background-color: #009250 !important;
  border-color: #009250 !important;
}

:deep(.el-button--warning) {
  background-color: #fa8c16 !important;
  border-color: #fa8c16 !important;
  border-radius: 4px !important;
}

:deep(.el-button--warning:hover) {
  background-color: #e67e00 !important;
  border-color: #e67e00 !important;
}

/* 响应式设计 */
@media (max-width: 1024px) {
  .editor-content {
    flex-direction: column;
  }
  
  .components-panel,
  .properties-panel {
    width: 100%;
  }
  
  .components-panel {
    flex-direction: row;
    overflow-x: auto;
  }
  
  .component-list {
    flex-direction: row;
    flex-wrap: nowrap;
  }
  
  .component-item {
    flex-shrink: 0;
  }
}

@media (max-width: 768px) {
  .questionnaire-editor {
    padding: 12px;
  }
  
  .editor-header {
    flex-wrap: wrap;
  }
  
  .editor-header .el-button {
    padding: 8px 12px;
    font-size: 13px;
  }
  
  .questions-canvas {
    padding: 12px;
  }
  
  .question-item {
    padding: 12px;
  }
  
  .options-editor {
    padding-left: 12px;
  }
}
</style>