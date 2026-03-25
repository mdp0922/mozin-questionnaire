<template>
  <div class="response-list">
    <div class="page-header">
      <el-button @click="goBack">返回</el-button>
      <h2>{{ questionnaire?.title }} - 答卷列表</h2>
      <el-button type="success" @click="exportExcel" :loading="exporting">
        <el-icon><Download /></el-icon>
        导出Excel
      </el-button>
    </div>
    
    <el-card>
      <el-table :data="responses" v-loading="loading" style="width: 100%">
        <el-table-column prop="id" label="ID" width="80" />
        
        <el-table-column prop="ip_address" label="IP地址" width="140" />
        
        <el-table-column prop="device_info" label="设备信息" min-width="200">
          <template #default="{ row }">
            {{ truncateText(row.device_info, 40) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="duration" label="答题时长" width="100">
          <template #default="{ row }">
            {{ formatDuration(row.duration) }}
          </template>
        </el-table-column>
        
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : 'warning'">
              {{ row.status === 'completed' ? '已完成' : ' partial' }}
            </el-tag>
          </template>
        </el-table-column>
        
        <el-table-column prop="created_at" label="提交时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <div style="display: flex; gap: 8px;">
              <Button variant="ghost" size="sm" @click="viewDetail(row.id)">查看</Button>
              <Button variant="ghost" size="sm" class="text-destructive" @click="deleteResponse(row)">删除</Button>
            </div>
          </template>
        </el-table-column>
      </el-table>
      
      <el-pagination
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :total="pagination.total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        style="margin-top: 20px; justify-content: flex-end"
        @size-change="fetchResponses"
        @current-change="fetchResponses"
      />
    </el-card>
    
    <!-- Response Detail Dialog -->
    <el-dialog v-model="detailVisible" title="答卷详情" width="700px">
      <el-descriptions v-if="currentResponse" :column="2" border>
        <el-descriptions-item label="答卷ID">{{ currentResponse.id }}</el-descriptions-item>
        <el-descriptions-item label="提交时间">{{ formatDate(currentResponse.created_at) }}</el-descriptions-item>
        <el-descriptions-item label="IP地址">{{ currentResponse.ip_address }}</el-descriptions-item>
        <el-descriptions-item label="答题时长">{{ formatDuration(currentResponse.duration) }}</el-descriptions-item>
        <el-descriptions-item label="设备信息" :span="2">{{ currentResponse.device_info }}</el-descriptions-item>
      </el-descriptions>
      
      <el-divider>答案</el-divider>
      
      <div v-if="currentResponse?.answers?.length" class="answers-list">
        <div v-for="answer in currentResponse.answers" :key="answer.id" class="answer-item">
          <div class="answer-question">{{ answer.question_title }}</div>
          <div class="answer-value">{{ formatAnswerValue(answer.value) }}</div>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../utils/api'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import Button from '../components/ui/Button.vue'

const route = useRoute()
const router = useRouter()

const questionnaire = ref<any>(null)
const responses = ref<any[]>([])
const loading = ref(false)
const exporting = ref(false)
const detailVisible = ref(false)
const currentResponse = ref<any>(null)

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

onMounted(() => {
  fetchQuestionnaire()
  fetchResponses()
})

async function fetchQuestionnaire() {
  try {
    const response = await api.get(`/questionnaires/${route.params.id}`)
    if (response.code === 0) {
      questionnaire.value = response.data
    }
  } catch (error) {
    console.error(error)
  }
}

async function fetchResponses() {
  loading.value = true
  try {
    const response = await api.get(`/responses/questionnaire/${route.params.id}`, {
      params: {
        page: pagination.page,
        page_size: pagination.pageSize
      }
    })
    
    if (response.code === 0) {
      responses.value = response.data
      pagination.total = response.pagination?.total || 0
    }
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

async function viewDetail(id: number) {
  try {
    const response = await api.get(`/responses/${id}`)
    if (response.code === 0) {
      currentResponse.value = response.data
      detailVisible.value = true
    }
  } catch (error) {
    ElMessage.error('获取答卷详情失败')
  }
}

async function deleteResponse(row: any) {
  await ElMessageBox.confirm('确定要删除该答卷吗？', '警告', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
  
  try {
    await api.delete(`/responses/${row.id}`)
    ElMessage.success('删除成功')
    fetchResponses()
  } catch (error: any) {
    ElMessage.error(error.message || '删除失败')
  }
}

function formatDuration(seconds: number) {
  if (!seconds) return '-'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return mins > 0 ? `${mins}分${secs}秒` : `${secs}秒`
}

function formatDate(date: string) {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}

function truncateText(text: string, maxLength: number) {
  if (!text) return '-'
  return text.length > maxLength ? text.substring(0, maxLength) + '...' : text
}

function formatAnswerValue(value: string) {
  if (!value) return '-'
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.join(', ') : parsed
  } catch {
    return value
  }
}

function goBack() {
  router.push('/questionnaires')
}

async function exportExcel() {
  exporting.value = true
  try {
    const response = await api.get(`/export/questionnaire/${route.params.id}/excel`, {
      responseType: 'blob'
    })
    
    // api interceptor returns response.data directly, so response is the blob
    const blob = new Blob([response as any], { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${questionnaire.value?.title || '答卷数据'}_${new Date().toISOString().slice(0, 10)}.xlsx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
    
    ElMessage.success('导出成功')
  } catch (error: any) {
    console.error(error)
    ElMessage.error(error.message || '导出失败')
  } finally {
    exporting.value = false
  }
}
</script>

<style scoped>
.response-list {
  padding: 0;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #171a1d;
}

.answers-list {
  max-height: 400px;
  overflow-y: auto;
}

.answer-item {
  padding: 12px 0;
  border-bottom: 1px solid #f5f7fa;
}

.answer-question {
  font-weight: 500;
  color: #171a1d;
  margin-bottom: 8px;
}

.answer-value {
  color: #5e6c84;
}

/* IoT平台风格 */
.response-list {
  background-color: #ffffff;
  padding: 0;
}

.page-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #171a1d;
}

.response-list :deep(.el-card) {
  background-color: #ffffff !important;
  border: 1px solid #f5f7fa !important;
  border-radius: 4px !important;
  color: #171a1d !important;
}

.response-list :deep(.el-table) {
  background-color: #ffffff !important;
  color: #171a1d !important;
}

.response-list :deep(.el-table th) {
  background-color: #f5f7fa !important;
  color: #5e6c84 !important;
  font-weight: 500 !important;
  border-bottom: none !important;
}

.response-list :deep(.el-table td) {
  border-bottom: 1px solid #f5f7fa !important;
  color: #171a1d !important;
}

.response-list :deep(.el-table--enable-row-hover .el-table__body tr:hover > td) {
  background-color: #f5f7fa !important;
}

.response-list :deep(.el-pagination) {
  margin-top: 20px;
  justify-content: flex-end;
}

.response-list :deep(.el-pagination .el-pager li) {
  background-color: #ffffff !important;
  border: 1px solid #e2e5ed !important;
  border-radius: 4px !important;
  color: #5e6c84 !important;
}

.response-list :deep(.el-pagination .el-pager li.is-active) {
  background-color: #0066ff !important;
  color: #ffffff !important;
  border-color: #0066ff !important;
}

.response-list :deep(.el-tag--success) {
  background-color: #e8f4ff !important;
  border-color: #adc6ff !important;
  color: #0066ff !important;
  border-radius: 4px !important;
}

.response-list :deep(.el-tag--warning) {
  background-color: #fff7e6 !important;
  border-color: #ffd591 !important;
  color: #fa8c16 !important;
  border-radius: 4px !important;
}
</style>
