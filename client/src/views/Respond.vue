<template>
  <div class="respond-page" :class="['is-' + currentTheme, { 'is-mobile': isMobile }]">
    <!-- 顶部操作栏（如果是预览模式） -->
    <div v-if="isPreviewMode" class="preview-header">
      <div class="preview-badge">预览模式</div>
      <div class="preview-actions">
        <el-button @click="closePreview">关闭预览</el-button>
      </div>
    </div>

    <!-- Password dialog -->
    <el-dialog v-model="showPasswordDialog" title="请输入访问密码" width="400px" :close-on-click-modal="false" :show-close="false">
      <el-input v-model="inputPassword" type="password" placeholder="请输入问卷访问密码" @keyup.enter="verifyPassword" />
      <template #footer>
        <el-button @click="showPasswordDialog = false">取消</el-button>
        <el-button type="primary" @click="verifyPassword">确认</el-button>
      </template>
    </el-dialog>
    
    <div class="theme-selector">
      <el-dropdown @command="changeTheme">
        <el-button size="small">
          切换主题
          <el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item command="default">默认蓝</el-dropdown-item>
            <el-dropdown-item command="green">清新绿</el-dropdown-item>
            <el-dropdown-item command="orange">活力橙</el-dropdown-item>
            <el-dropdown-item command="purple">浪漫紫</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
    
    <div class="respond-container">
      <div class="respond-header" v-if="questionnaire.title">
        <h1>{{ questionnaire.title }}</h1>
        <p v-if="questionnaire.description">{{ questionnaire.description }}</p>
      </div>
      
      <div v-if="!submitted" class="respond-form">
        <div
          v-for="(question) in visibleQuestions"
          :key="question.id"
          class="question-block"
        >
          <div class="question-title">
            <span class="question-number">Q{{ getQuestionNumber(question) }}</span>
            <span class="question-text">{{ question.title }}</span>
            <span v-if="question.required" class="required-mark">*</span>
          </div>
          
          <!-- Single choice -->
          <div v-if="question.type === 'single'" class="options-list">
            <el-radio-group v-model="answers[question.id]" @change="onAnswerChange(question.id)">
              <el-radio
                v-for="option in question.options"
                :key="option.id"
                :label="option.text"
                class="option-item"
              >
                {{ option.text }}
              </el-radio>
            </el-radio-group>
          </div>
          
          <!-- Multiple choice -->
          <div v-if="question.type === 'multiple'" class="options-list">
            <el-checkbox-group v-model="answers[question.id]" @change="onAnswerChange(question.id)">
              <el-checkbox
                v-for="option in question.options"
                :key="option.id"
                :label="option.text"
                class="option-item"
              >
                {{ option.text }}
              </el-checkbox>
            </el-checkbox-group>
          </div>
          
          <!-- Text input -->
          <div v-if="question.type === 'text'" class="text-input">
            <el-input
              v-model="answers[question.id]"
              type="textarea"
              :rows="3"
              :placeholder="question.validation?.placeholder || '请输入...'"
            />
          </div>
          
          <!-- Scale -->
          <div v-if="question.type === 'scale'" class="scale-input">
            <el-radio-group v-model="answers[question.id]" @change="onAnswerChange(question.id)" class="scale-group">
              <el-radio-button
                v-for="option in question.options"
                :key="option.value"
                :label="option.value"
              >
                <span>{{ option.value }}</span>
                <span class="scale-label">{{ option.label }}</span>
              </el-radio-button>
            </el-radio-group>
          </div>
          
          <!-- Slider -->
          <div v-if="question.type === 'slider'" class="slider-input">
            <div class="slider-value-display">
              当前数值：<span class="value-text">{{ answers[question.id] !== undefined ? answers[question.id] : 0 }}</span>
            </div>
            <el-slider 
              v-model="answers[question.id]" 
              :min="question.validation?.min || 0"
              :max="question.validation?.max || 100"
              :step="question.validation?.step || 1"
              show-stops
              @change="onAnswerChange(question.id)"
            />
          </div>
          
          <!-- Rating -->
          <div v-if="question.type === 'rating'" class="rating-input">
            <el-rate v-model="answers[question.id]" :max="question.options[0]?.max || 5" @change="onAnswerChange(question.id)" />
          </div>
          
          <!-- Matrix -->
          <div v-if="question.type === 'matrix'" class="matrix-input">
            <el-table :data="question.matrix_config?.rows" border class="matrix-table">
              <el-table-column prop="text" label="" width="120" />
              <el-table-column
                v-for="col in question.matrix_config?.columns"
                :key="col.id"
                :label="col.text"
                align="center"
              >
                <template #default="{ row }">
                  <el-radio-group 
                    v-if="question.matrix_config?.type === 'single'"
                    :model-value="getMatrixValue(question.id, row.text)"
                    @update:model-value="setMatrixValue(question.id, row.text, $event)"
                    @change="onAnswerChange(question.id)"
                  >
                    <el-radio label="true"></el-radio>
                  </el-radio-group>
                  <el-rate 
                    v-else
                    :model-value="getMatrixValue(question.id, row.text)"
                    @update:model-value="setMatrixValue(question.id, row.text, $event)"
                    :max="5"
                    @change="onAnswerChange(question.id)"
                  />
                </template>
              </el-table-column>
            </el-table>
          </div>
          
          <!-- Upload -->
          <div v-if="question.type === 'upload'" class="upload-input">
            <el-upload
              v-model:file-list="fileLists[question.id]"
              action="/api/upload/file"
              :on-success="(res: any) => handleUploadSuccess(question.id, res)"
              :on-error="handleUploadError"
              :before-upload="beforeUpload"
              :limit="1"
              accept="image/*"
              list-type="picture"
            >
              <el-button type="primary" size="small">
                <el-icon><Upload /></el-icon>
                上传图片
              </el-button>
              <template #tip>
                <div class="upload-tip">支持 jpg, png, gif 格式，最大 5MB</div>
              </template>
            </el-upload>
          </div>
          
          <!-- Date -->
          <div v-if="question.type === 'date'" class="date-input">
            <el-date-picker
              v-model="answers[question.id]"
              type="date"
              placeholder="选择日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
            />
          </div>
          
          <!-- Sort -->
          <div v-if="question.type === 'sort'" class="sort-input">
            <VueDraggable
              v-model="sortAnswers[question.id]"
              :animation="200"
              handle=".drag-handle"
              class="sort-list"
            >
              <div
                v-for="(option, optIndex) in sortAnswers[question.id]"
                :key="optIndex"
                class="sort-item"
              >
                <el-icon class="drag-handle"><Rank /></el-icon>
                <span class="sort-index">{{ Number(optIndex) + 1 }}</span>
                <span class="sort-text">{{ option.text }}</span>
              </div>
            </VueDraggable>
          </div>
          
          <!-- Location -->
          <div v-if="question.type === 'location'" class="location-input">
            <div v-if="locationLoading[question.id]" class="location-loading">
              <el-icon class="is-loading"><Loading /></el-icon>
              <span>正在获取位置...</span>
            </div>
            <div v-else-if="answers[question.id]" class="location-result">
              <el-icon><Location /></el-icon>
              <div class="location-info">
                <div>纬度: {{ answers[question.id].latitude }}</div>
                <div>经度: {{ answers[question.id].longitude }}</div>
                <div v-if="answers[question.id].address">地址: {{ answers[question.id].address }}</div>
              </div>
            </div>
            <el-button v-else type="primary" @click="getLocation(question.id)" :disabled="locationLoading[question.id]">
              <el-icon><Location /></el-icon>
              获取当前位置
            </el-button>
          </div>
          
          <!-- Supplementary Remark -->
          <div v-if="hasRemark(question)" class="remark-input">
            <div class="remark-label">补充说明：</div>
            <el-input
              v-model="remarks[question.id]"
              type="textarea"
              :rows="2"
              placeholder="请输入补充说明..."
              @change="onAnswerChange(question.id)"
            />
          </div>
        </div>
        
        <div class="submit-section">
          <el-button type="primary" size="large" @click="submitResponse" :loading="submitting" class="submit-btn">
            提交答卷
          </el-button>
        </div>
      </div>
      
      <div v-else class="thank-page">
        <el-result
          icon="success"
          :title="thankPage.title"
          :sub-title="thankPage.content"
        >
          <template #extra>
            <el-button type="primary" @click="resetForm">再答一次</el-button>
          </template>
        </el-result>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { VueDraggable } from 'vue-draggable-plus'
import api from '../utils/api'
import { ElMessage } from 'element-plus'
import { Upload, ArrowDown, Rank, Location, Loading } from '@element-plus/icons-vue'

const route = useRoute()

const isMobile = ref(false)
const currentTheme = ref('default')
const questionnaire = ref<any>({
  title: '',
  description: '',
  questions: []
})

// Theme colors
const themeColors: Record<string, { primary: string; bg: string; card: string }> = {
  default: { primary: '#409eff', bg: '#f5f7fa', card: '#ffffff' },
  green: { primary: '#67c23a', bg: '#f0f9eb', card: '#ffffff' },
  orange: { primary: '#e6a23c', bg: '#fdf6ec', card: '#ffffff' },
  purple: { primary: '#9c27b0', bg: '#f3e5f5', card: '#ffffff' }
}

const answers = reactive<Record<string, any>>({})
const remarks = reactive<Record<string, string>>({})
const fileLists = reactive<Record<string, any>>({})
const submitted = ref(false)
const submitting = ref(false)
const skippedQuestions = ref<Set<number>>(new Set())
const progressToken = ref<string>('')
const alreadySubmitted = ref(false)
const submitCheckDone = ref(false)

// Password dialog
const showPasswordDialog = ref(false)
const inputPassword = ref('')
const requirePassword = ref(false)

// Sort answers (for sort questions)
const sortAnswers = reactive<Record<string, any>>({})

// Location loading state
const locationLoading = reactive<Record<string, boolean>>({})

const thankPage = ref({
  title: '感谢您的参与',
  content: '您的意见对我们很重要'
})

// 判断是否为预览模式
const isPreviewMode = computed(() => {
  return questionnaire.value?.status === 'draft' || questionnaire.value?.status === 'closed'
})

function closePreview() {
  window.close()
}

// Theme change
function changeTheme(theme: string) {
  currentTheme.value = theme
  // Save theme preference
  localStorage.setItem('questionnaire_theme', theme)
}

// Apply theme CSS variables
watch(currentTheme, (theme) => {
  const colors = themeColors[theme]
  const root = document.documentElement
  root.style.setProperty('--theme-primary', colors.primary)
  root.style.setProperty('--theme-bg', colors.bg)
  root.style.setProperty('--theme-card', colors.card)
}, { immediate: true })

// Check if mobile
function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

// Get matrix cell value
function getMatrixValue(questionId: number, rowText: string): any {
  return answers[questionId]?.[rowText] || ''
}

// Set matrix cell value
function setMatrixValue(questionId: number, rowText: string, value: any) {
  if (!answers[questionId]) {
    answers[questionId] = {}
  }
  answers[questionId][rowText] = value
}

// Get visible questions based on logic
const visibleQuestions = computed(() => {
  return questionnaire.value.questions.filter((q: any) => !skippedQuestions.value.has(q.id))
})

// Check if question has remark enabled
function hasRemark(question: any) {
  if (question.validation && typeof question.validation === 'object') {
    return question.validation.has_remark === true;
  }
  if (typeof question.validation === 'string') {
    try {
      const val = JSON.parse(question.validation);
      return val.has_remark === true;
    } catch (e) {
      return false;
    }
  }
  return false;
}

// Get question number (considering skipped questions)
function getQuestionNumber(question: any) {
  const index = questionnaire.value.questions.findIndex((q: any) => q.id === question.id)
  return index + 1
}

// Handle answer change for logic
function onAnswerChange(_questionId: number) {
  checkLogic()
  // Auto save progress
  saveProgress()
}

// Check logic rules
function checkLogic() {
  const newSkipped = new Set<number>()
  
  questionnaire.value.questions.forEach((question: any) => {
    if (!question.logic || question.logic.length === 0) return
    
    const logic = typeof question.logic === 'string' ? JSON.parse(question.logic) : question.logic
    
    logic.forEach((rule: any) => {
      if (rule.action === 'skip' && rule.trigger_question_id) {
        // 确保使用数字类型的ID来查找答案
        const triggerQuestionId = Number(rule.trigger_question_id)
        const triggerAnswer = answers[triggerQuestionId]
        let shouldSkip = false
        
        if (triggerAnswer !== undefined && triggerAnswer !== null && triggerAnswer !== '') {
          if (Array.isArray(triggerAnswer)) {
            if (triggerAnswer.includes(rule.trigger_value)) {
              shouldSkip = true
            }
          } else if (triggerAnswer === rule.trigger_value) {
            shouldSkip = true
          }
        }
        
        if (shouldSkip) {
          newSkipped.add(question.id)
        }
      }
    })
  })
  
  skippedQuestions.value = newSkipped
}

onMounted(async () => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
  
  // Load theme preference
  const savedTheme = localStorage.getItem('questionnaire_theme')
  if (savedTheme && themeColors[savedTheme]) {
    currentTheme.value = savedTheme
  }
  
  // Try to get questionnaire by ID or share URL
  const idOrUrl = route.params.id || route.params.shareUrl
  if (idOrUrl) {
    try {
      // First try as ID (without password)
      let url = `/questionnaires/${idOrUrl}/preview`
      
      // If it looks like a share URL (starts with q_), use that parameter
      if (typeof idOrUrl === 'string' && idOrUrl.startsWith('q_')) {
        url = `/questionnaires/share/${idOrUrl}/preview`
      }
      
      let response: any = await api.get<any>(url).catch(e => ({ code: -1, message: e.message }))
      
      if (response.code !== 0 && url !== `/questionnaires/${idOrUrl}/preview`) {
        // Fallback to ID if share URL fails (just in case)
        response = await api.get<any>(`/questionnaires/${idOrUrl}/preview`).catch(e => ({ code: -1, message: e.message }))
      }
      
      if (response.code === 0 && response.data) {
        // Check if requires password
        if (response.data.require_password) {
          requirePassword.value = true
          showPasswordDialog.value = true
          return
        }
        
        questionnaire.value = response.data
        
        // Initialize sort answers
        initSortAnswers()
        
        // Check if already submitted
        await checkSubmitted()
        
        // Restore progress from localStorage
        restoreProgress()
        
        // Parse settings
        if (questionnaire.value.settings) {
          let settings = questionnaire.value.settings
          if (typeof settings === 'string') {
            try {
              settings = JSON.parse(settings)
            } catch (e) {
              settings = {}
            }
          }
          
          thankPage.value = {
            title: settings.thank_page_title || '感谢您的参与',
            content: settings.thank_page_content || '您的意见对我们很重要'
          }
        }
      } else {
        ElMessage.error(response.message || '获取问卷失败')
      }
    } catch (error: any) {
      console.error('Error fetching questionnaire:', error)
      ElMessage.error(error.message || '获取问卷失败')
    }
  }
})

// Verify password and load questionnaire
async function verifyPassword() {
  if (!inputPassword.value) {
    ElMessage.warning('请输入密码')
    return
  }
  
  const idOrUrl = route.params.id || route.params.shareUrl
  try {
    const response = await api.get<any>(`/questionnaires/${idOrUrl}/preview?password=${encodeURIComponent(inputPassword.value)}`)
    
    if (response.code === 0) {
      showPasswordDialog.value = false
      requirePassword.value = false
      questionnaire.value = response.data
      
      // Initialize sort answers
      initSortAnswers()
      
      // Check if already submitted
      await checkSubmitted()
      
      // Restore progress from localStorage
      restoreProgress()
      
      // Parse settings
      if (questionnaire.value.settings) {
        const settings = typeof questionnaire.value.settings === 'string'
          ? JSON.parse(questionnaire.value.settings)
          : questionnaire.value.settings
        
        thankPage.value = {
          title: settings.thank_page_title || '感谢您的参与',
          content: settings.thank_page_content || '您的意见对我们很重要'
        }
      }
    } else {
      ElMessage.error(response.message || '密码错误')
    }
  } catch (error: any) {
    ElMessage.error(error.message || '验证失败')
  }
}

onUnmounted(() => {
  window.removeEventListener('resize', checkMobile)
})

// Save progress to localStorage and server
async function saveProgress() {
  const qId = questionnaire.value.id
  if (!qId) return
  
  // Save to localStorage
  const progressData = {
    answers: JSON.parse(JSON.stringify(answers)),
    remarks: JSON.parse(JSON.stringify(remarks)),
    timestamp: Date.now()
  }
  localStorage.setItem(`progress_${qId}`, JSON.stringify(progressData))
  
  // Save to server
  try {
    const response = await api.post(`/responses/questionnaire/${qId}/progress`, {
      answers: Object.entries(answers).map(([question_id, value]) => ({
        question_id: parseInt(question_id),
        value,
        remark: remarks[question_id]
      })),
      cookie_token: progressToken.value
    })
    
    if (response.code === 0 && response.data.token) {
      progressToken.value = response.data.token
      localStorage.setItem(`progress_token_${qId}`, response.data.token)
    }
  } catch (error) {
    console.error('Save progress error:', error)
  }
}

// Restore progress from localStorage
function restoreProgress() {
  const qId = questionnaire.value.id
  if (!qId) return
  
  // Try to get progress token from localStorage
  const savedToken = localStorage.getItem(`progress_token_${qId}`)
  if (savedToken) {
    progressToken.value = savedToken
  }
  
  // Try localStorage first
  const savedProgress = localStorage.getItem(`progress_${qId}`)
  if (savedProgress) {
    try {
      const data = JSON.parse(savedProgress)
      if (data.answers) {
        Object.assign(answers, data.answers)
        // Reinitialize file lists for upload questions
        questionnaire.value.questions?.forEach((q: any) => {
          if (q.type === 'upload' && answers[q.id]) {
            // Keep the uploaded file reference
          }
        })
      }
      if (data.remarks) {
        Object.assign(remarks, data.remarks)
      }
    } catch (e) {
      console.error('Restore progress error:', e)
    }
  }
}

// Check if already submitted
async function checkSubmitted() {
  const qId = questionnaire.value.id
  if (!qId) return
  
  submitCheckDone.value = true
  
  // Check localStorage token
  const savedToken = localStorage.getItem(`progress_token_${qId}`)
  if (savedToken) {
    progressToken.value = savedToken
  }
  
  try {
    const response = await api.get(`/responses/questionnaire/${qId}/check`, {
      params: { cookie_token: progressToken.value }
    })
    
    if (response.code === 0 && response.data.submitted) {
      alreadySubmitted.value = true
      ElMessage.warning('您已提交过答卷，每人只能提交一次')
    }
  } catch (error) {
    console.error('Check submission error:', error)
  }
}

async function submitResponse() {
  // Validate required questions (only visible ones)
  const visibleQs = visibleQuestions.value
  const requiredQuestions = visibleQs.filter((q: any) => q.required)
  for (const q of requiredQuestions) {
    let answer = answers[q.id]
    // For sort questions, validate using sortAnswers
    if (q.type === 'sort') {
      answer = sortAnswers[q.id]
    }
    // For location questions, validate that we have location data
    if (q.type === 'location' && !answer) {
      ElMessage.warning(`请获取"${q.title}"的位置信息`)
      return
    }
    if (answer === undefined || answer === '' || (Array.isArray(answer) && answer.length === 0) || (typeof answer === 'object' && Object.keys(answer).length === 0)) {
      ElMessage.warning(`请回答"${q.title}"`)
      return
    }
  }
  
  submitting.value = true
  try {
    // Convert answers to API format (include all answers, backend will handle logic)
    const answerList = Object.entries(answers).map(([question_id, value]) => ({
      question_id: parseInt(question_id),
      value,
      remark: remarks[question_id]
    }))
    
    // Add sort answers
    Object.entries(sortAnswers).forEach(([question_id, options]) => {
      const sortedOrder = (options as any[]).map((o, index) => ({
        id: o.id,
        text: o.text,
        order: index + 1
      }))
      // Check if already exists in answers
      const existingIndex = answerList.findIndex(a => a.question_id === parseInt(question_id))
      if (existingIndex >= 0) {
        answerList[existingIndex].value = sortedOrder
      } else {
        answerList.push({
          question_id: parseInt(question_id),
          value: sortedOrder,
          remark: ''
        })
      }
    })
    
    const response = await api.post(`/responses/questionnaire/${questionnaire.value.id}/submit`, {
      answers: answerList,
      device_info: navigator.userAgent,
      cookie_token: progressToken.value
    })
    
    if (response.code === 0) {
      submitted.value = true
      // Clear progress after successful submission
      localStorage.removeItem(`progress_${questionnaire.value.id}`)
      localStorage.removeItem(`progress_token_${questionnaire.value.id}`)
      if (response.data.thank_page) {
        thankPage.value = response.data.thank_page
      }
    } else {
      ElMessage.error(response.message || '提交失败')
    }
  } catch (error: any) {
    ElMessage.error(error.message || '提交失败')
  } finally {
    submitting.value = false
  }
}

// Initialize sort answers when questionnaire loads
function initSortAnswers() {
  questionnaire.value.questions?.forEach((q: any) => {
    if (q.type === 'sort' && q.options) {
      // Initialize with default order
      sortAnswers[q.id] = [...q.options].map((o: any) => ({ ...o }))
    }
  })
}

// Get user location
function getLocation(questionId: number) {
  if (!navigator.geolocation) {
    ElMessage.error('您的浏览器不支持地理位置功能')
    return
  }
  
  locationLoading[questionId] = true
  
  navigator.geolocation.getCurrentPosition(
    (position) => {
      answers[questionId] = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      }
      locationLoading[questionId] = false
      ElMessage.success('位置获取成功')
      onAnswerChange(questionId)
    },
    (error) => {
      locationLoading[questionId] = false
      let msg = '获取位置失败'
      switch (error.code) {
        case 1: msg = '用户拒绝提供位置权限'; break;
        case 2: msg = '无法获取位置信息'; break;
        case 3: msg = '获取位置超时'; break;
      }
      ElMessage.error(msg)
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  )
}

function resetForm() {
  // Reset answers
  Object.keys(answers).forEach(key => {
    delete answers[key]
  })
  // Reset remarks
  Object.keys(remarks).forEach(key => {
    delete remarks[key]
  })
  // Reset file lists
  Object.keys(fileLists).forEach(key => {
    fileLists[key] = []
  })
  // Reset skipped questions
  skippedQuestions.value = new Set()
  submitted.value = false
}

// Upload handlers
function handleUploadSuccess(questionId: number, res: any) {
  if (res.code === 0) {
    answers[questionId] = res.data.url
    onAnswerChange(questionId)
  } else {
    ElMessage.error(res.message || '上传失败')
  }
}

function handleUploadError() {
  ElMessage.error('上传失败，请重试')
}

function beforeUpload(file: any) {
  const isImage = file.type.startsWith('image/')
  const isLt5M = file.size / 1024 / 1024 < 5
  
  if (!isImage) {
    ElMessage.error('只能上传图片文件')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('文件大小不能超过 5MB')
    return false
  }
  return true
}
</script>

<style scoped>
/* IoT平台表单风格 */
.respond-page {
  min-height: 100vh;
  background: #ffffff;
  padding: 40px 20px;
  transition: background-color 0.3s;
}

.theme-selector {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 100;
}

/* 预览模式顶部栏 */
.preview-header {
  position: sticky;
  top: 0;
  z-index: 200;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 24px;
  background-color: #fffbe6;
  border-bottom: 1px solid #ffe58f;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.preview-badge {
  font-weight: 600;
  color: #fa8c16;
  display: flex;
  align-items: center;
  gap: 8px;
}

.preview-badge::before {
  content: '';
  display: block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: #fa8c16;
}

.is-mobile .preview-header {
  padding: 10px 16px;
}

.respond-container {
  max-width: 800px;
  margin: 0 auto;
  background: #ffffff;
  border-radius: 4px;
  padding: 40px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
  transition: background-color 0.3s;
}

.respond-header {
  text-align: center;
  margin-bottom: 40px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e2e5ed;
}

.respond-header h1 {
  font-size: 28px;
  color: #171a1d;
  margin-bottom: 12px;
  font-weight: 600;
}

.respond-header p {
  font-size: 14px;
  color: #5e6c84;
}

/* 问题卡片 - 飞书风格 */
.question-block {
  margin-bottom: 24px;
  padding: 24px;
  background: #ffffff;
  border-radius: 4px;
  border: 1px solid #e2e5ed;
  transition: all 0.2s ease;
}

.question-block:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.question-title {
  font-size: 16px;
  margin-bottom: 16px;
  display: flex;
  align-items: flex-start;
}

.question-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  background: #0066ff;
  color: #ffffff;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 600;
  margin-right: 12px;
}

.question-text {
  flex: 1;
  color: #171a1d;
  font-weight: 500;
  line-height: 1.6;
}

.required-mark {
  color: #ff4d4f;
  margin-left: 4px;
  font-size: 18px;
}

/* 选项列表 */
.options-list {
  padding-left: 40px;
}

.options-list .el-radio,
.options-list .el-checkbox {
  display: block;
  margin-bottom: 12px;
}

.respond-page :deep(.el-radio-group),
.respond-page :deep(.el-checkbox-group) {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.respond-page :deep(.el-radio),
.respond-page :deep(.el-checkbox) {
  padding: 12px 16px;
  background: #f5f7fa;
  border: 1px solid #e2e5ed;
  border-radius: 4px;
  transition: all 0.2s;
}

.respond-page :deep(.el-radio:hover),
.respond-page :deep(.el-checkbox:hover) {
  border-color: #0066ff;
}

.respond-page :deep(.el-radio.is-checked),
.respond-page :deep(.el-checkbox.is-checked) {
  background: #e8f0fe;
  border-color: #0066ff;
}

.respond-page :deep(.el-radio__label),
.respond-page :deep(.el-checkbox__label) {
  color: #171a1d !important;
  font-size: 14px;
}

/* 文本输入 */
.text-input {
  padding-left: 40px;
  margin-top: 12px;
}

.remark-input {
  padding-left: 40px;
  margin-top: 16px;
}

.remark-label {
  font-size: 13px;
  color: #5e6c84;
  margin-bottom: 8px;
}

.respond-page :deep(.el-textarea__inner) {
  background-color: #f5f7fa !important;
  border: 1px solid #e2e5ed !important;
  color: #171a1d !important;
  border-radius: 4px;
}

.respond-page :deep(.el-textarea__inner:focus) {
  border-color: #0066ff !important;
  box-shadow: 0 0 0 2px rgba(0, 102, 255, 0.1) !important;
}

.respond-page :deep(.el-textarea__inner::placeholder) {
  color: #8a92a5 !important;
}

/* 评分量表 */
.scale-input {
  padding-left: 40px;
}

.scale-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.scale-group .el-radio-button__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 10px 16px;
  background: #f5f7fa;
  border: 1px solid #e2e5ed;
  border-radius: 4px;
}

.scale-group .el-radio-button__original-radio:checked + .el-radio-button__inner {
  background: #e8f0fe;
  border-color: #0066ff;
}

.scale-label {
  font-size: 12px;
  color: #5e6c84;
  margin-top: 4px;
}

/* 评分 */
.rating-input,
.slider-input {
  padding-left: 40px;
}

.slider-value-display {
  font-size: 14px;
  color: #5e6c84;
  margin-bottom: 12px;
  text-align: right;
}

.slider-value-display .value-text {
  font-size: 18px;
  font-weight: 600;
  color: var(--theme-primary, #0066ff);
}

.respond-page :deep(.el-rate) {
  height: auto;
}

.respond-page :deep(.el-rate__icon) {
  font-size: 20px;
}

.respond-page :deep(.el-rate__icon.is-active) {
  color: #0066ff;
}

/* 矩阵 */
.matrix-input {
  padding-left: 24px;
  overflow-x: auto;
}

.matrix-table {
  width: 100%;
  min-width: 500px;
}

.respond-page :deep(.el-table) {
  border-radius: 4px;
  overflow: hidden;
}

/* 提交区域 */
.submit-section {
  text-align: center;
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid #e2e5ed;
}

.submit-btn {
  min-width: 200px;
  background-color: #0066ff !important;
  border-color: #0066ff !important;
  height: 44px;
  font-size: 15px;
  border-radius: 4px;
  font-weight: 500;
}

.submit-btn:hover {
  background-color: #0052cc !important;
  border-color: #0052cc !important;
}

/* 感谢页 */
.thank-page {
  text-align: center;
  padding: 60px 20px;
}

.thank-page h2 {
  color: #171a1d;
  font-size: 24px;
  margin-bottom: 16px;
}

.thank-page p {
  color: #5e6c84;
  font-size: 14px;
}

/* 上传 */
.upload-input,
.date-input,
.location-input {
  padding-left: 24px;
}

.upload-tip {
  font-size: 12px;
  color: #8a92a5;
  margin-top: 8px;
}

/* 排序 */
.sort-input {
  padding-left: 40px;
}

.sort-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sort-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: #ffffff;
  border: 1px solid #e2e5ed;
  border-radius: 4px;
  cursor: move;
}

.sort-item:hover {
  border-color: #0066ff;
}

.drag-handle {
  color: #8a92a5;
  cursor: move;
}

.sort-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  background: #0066ff;
  color: white;
  border-radius: 50%;
  font-size: 12px;
  font-weight: 600;
}

.sort-text {
  flex: 1;
  color: #171a1d;
}

/* 位置 */
.location-input {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.location-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #8a92a5;
}

.location-result {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px;
  background: #f6ffed;
  border-radius: 4px;
}

.location-result .el-icon {
  font-size: 24px;
  color: #00a854;
}

.location-info {
  flex: 1;
  font-size: 14px;
  color: #5e6c84;
  line-height: 1.8;
}

/* 主题变体 - 飞书蓝 */
.is-default .question-number,
.is-default .submit-btn,
.is-default .sort-index {
  background: #0066ff;
  border-color: #0066ff;
}

.is-default .submit-btn:hover {
  background-color: #0052cc !important;
  border-color: #0052cc !important;
}

/* 主题变体 - 清新绿 */
.is-green .question-number,
.is-green .submit-btn,
.is-green .sort-index {
  background: #00a854;
  border-color: #00a854;
}

.is-green .respond-page :deep(.el-radio.is-checked),
.is-green .respond-page :deep(.el-checkbox.is-checked) {
  background: #f6ffed;
  border-color: #00a854;
}

.is-green .respond-page :deep(.el-rate__icon.is-active) {
  color: #00a854;
}

/* 主题变体 - 活力橙 */
.is-orange .question-number,
.is-orange .submit-btn,
.is-orange .sort-index {
  background: #fa8c16;
  border-color: #fa8c16;
}

.is-orange .respond-page :deep(.el-radio.is-checked),
.is-orange .respond-page :deep(.el-checkbox.is-checked) {
  background: #fff7e6;
  border-color: #fa8c16;
}

.is-orange .respond-page :deep(.el-rate__icon.is-active) {
  color: #fa8c16;
}

/* 主题变体 - 浪漫紫 */
.is-purple .question-number,
.is-purple .submit-btn,
.is-purple .sort-index {
  background: #722ed1;
  border-color: #722ed1;
}

.is-purple .respond-page :deep(.el-radio.is-checked),
.is-purple .respond-page :deep(.el-checkbox.is-checked) {
  background: #f9f0ff;
  border-color: #722ed1;
}

.is-purple .respond-page :deep(.el-rate__icon.is-active) {
  color: #722ed1;
}
</style>

<!-- 响应式移动端样式 -->
<style scoped>
@media (max-width: 768px) {
.respond-page {
  padding: 20px 12px;
}

.respond-container {
  padding: 20px 16px;
  border-radius: 4px;
}

.respond-header h1 {
  font-size: 22px;
}

.question-block {
  padding: 16px 12px;
  margin-bottom: 20px;
}

.question-title {
  font-size: 15px;
  margin-bottom: 12px;
}

.options-list,
.text-input,
.scale-input,
.rating-input {
  padding-left: 24px;
}

.scale-group {
  gap: 6px;
}

.scale-group .el-radio-button__inner {
  padding: 6px 10px;
}

.submit-section {
  margin-top: 30px;
  padding-top: 16px;
}

.submit-btn {
  width: 100%;
  min-width: auto;
}

.thank-page {
  padding: 40px 16px;
}
}
</style>

.respond-header p {
  color: #5e6c84;
  font-size: 14px;
}

