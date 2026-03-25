<template>
  <div class="questionnaire-list">
    <div class="page-header">
      <h2>问卷管理</h2>
      <div class="header-actions">
        <Button variant="outline" @click="goToCategories">
          <component :is="Folder" :size="16" class="mr-1" />
          分类管理
        </Button>
        <Button @click="createQuestionnaire">
          <component :is="Plus" :size="16" class="mr-1" />
          新建问卷
        </Button>
      </div>
    </div>
    
    <Card>
      <CardContent class="pt-6">
        <div class="filter-bar">
          <Input
            v-model="searchKeyword"
            placeholder="搜索问卷标题..."
            clearable
            style="width: 300px"
            @clear="fetchQuestionnaires"
            @keyup.enter="fetchQuestionnaires"
          >
            <template #prefix>
              <component :is="Search" :size="16" />
            </template>
          </Input>
          
          <Select
            v-model="filterCategory"
            :options="categoryOptions"
            placeholder="分类筛选"
            style="width: 150px"
            @update:modelValue="fetchQuestionnaires"
          />
          
          <Select
            v-model="filterStatus"
            :options="statusOptions"
            placeholder="状态筛选"
            style="width: 150px"
            @update:modelValue="fetchQuestionnaires"
          />
        </div>
        
        <div v-if="loading" class="flex justify-center py-12">
          <svg class="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>问卷标题</TableHead>
              <TableHead>分类</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>答卷数</TableHead>
              <TableHead>创建时间</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="row in questionnaires" :key="row.id">
              <TableCell>
                <button class="text-primary font-medium hover:underline" @click="editQuestionnaire(row.id)">
                  {{ row.title }}
                </button>
              </TableCell>
              <TableCell>{{ row.category_name || '-' }}</TableCell>
              <TableCell>
                <Badge :variant="getStatusVariant(row.status)">
                  {{ getStatusText(row.status) }}
                </Badge>
              </TableCell>
              <TableCell>{{ row.response_count }}</TableCell>
              <TableCell>{{ formatDate(row.created_at) }}</TableCell>
              <TableCell>
                <div class="flex items-center gap-2">
                  <Button v-if="row.status !== 'published'" variant="ghost" size="sm" @click="editQuestionnaire(row.id)">编辑</Button>
                  <Button v-if="row.status === 'draft'" variant="ghost" size="sm" class="text-success" @click="publishQuestionnaire(row)">发布</Button>
                  <Button v-if="row.status === 'published'" variant="ghost" size="sm" class="text-warning" @click="closeQuestionnaire(row)">关闭</Button>
                  <Button v-if="row.status !== 'draft'" variant="ghost" size="sm" @click="viewStatistics(row.id)">统计</Button>
                  <Button v-if="row.status !== 'draft'" variant="ghost" size="sm" @click="viewResponses(row.id)">答卷</Button>
                  <Button variant="ghost" size="sm" @click="previewQuestionnaire(row.id)">预览</Button>
                  <Button v-if="row.status === 'published'" variant="ghost" size="sm" @click="shareQuestionnaire(row)">分享</Button>
                  <Button variant="ghost" size="sm" class="text-success" @click="duplicateQuestionnaire(row)">复制</Button>
                  <Button v-if="row.status !== 'published'" variant="ghost" size="sm" class="text-destructive" @click="deleteQuestionnaire(row)">删除</Button>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
        
        <div class="mt-4 flex justify-end">
          <Pagination
            :current="pagination.page"
            :total="pagination.total"
            :page-size="pagination.pageSize"
            @change="handlePageChange"
          />
        </div>
      </CardContent>
    </Card>
    
    <!-- 分享对话框 -->
    <Dialog v-model:open="shareDialogVisible">
      <DialogHeader>
        <DialogTitle>分享问卷</DialogTitle>
        <DialogDescription>
          扫描二维码或复制链接分享问卷
        </DialogDescription>
      </DialogHeader>
      <DialogContent>
        <div class="flex flex-col items-center">
          <div class="share-qrcode flex justify-center py-4" id="share-qrcode"></div>
          <Button variant="outline" size="sm" class="mt-2" @click="downloadQRCode">下载二维码</Button>
        </div>
        <div class="flex gap-2 mt-6">
          <Input v-model="shareUrl" readonly class="flex-1" />
          <Button @click="copyShareUrl">复制</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch, nextTick, computed } from 'vue'
import { useRouter } from 'vue-router'
import api from '../utils/api'
import { useTabsStore } from '../stores/tabs'
import { Plus, Search, Folder } from 'lucide-vue-next'
import QRCode from 'qrcode'
import Card from '@/components/ui/Card.vue'
import CardContent from '@/components/ui/CardContent.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Select from '@/components/ui/Select.vue'
import Table from '@/components/ui/Table.vue'
import TableHeader from '@/components/ui/TableHeader.vue'
import TableBody from '@/components/ui/TableBody.vue'
import TableRow from '@/components/ui/TableRow.vue'
import TableHead from '@/components/ui/TableHead.vue'
import TableCell from '@/components/ui/TableCell.vue'
import Badge from '@/components/ui/Badge.vue'
import Pagination from '@/components/ui/Pagination.vue'
import Dialog from '@/components/ui/Dialog.vue'
import DialogHeader from '@/components/ui/DialogHeader.vue'
import DialogTitle from '@/components/ui/DialogTitle.vue'
import DialogDescription from '@/components/ui/DialogDescription.vue'
import DialogContent from '@/components/ui/DialogContent.vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const tabsStore = useTabsStore()
const shareDialogVisible = ref(false)
const currentShareQuestionnaire = ref<any>(null)
const shareUrl = ref('')

const questionnaires = ref<any[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const filterStatus = ref('')
const filterCategory = ref<string | number>('')
const categories = ref<any[]>([])

const categoryOptions = computed(() => 
  categories.value.map(c => ({ label: c.name, value: c.id }))
)

const statusOptions = [
  { label: '草稿', value: 'draft' },
  { label: '已发布', value: 'published' },
  { label: '已关闭', value: 'closed' }
]

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

// Watch share dialog to generate QR code
watch(shareDialogVisible, (val) => {
  if (val && shareUrl.value) {
    nextTick(() => {
      const container = document.getElementById('share-qrcode')
      if (container) {
        container.innerHTML = ''
        QRCode.toCanvas(shareUrl.value, { width: 200, margin: 2 }, (err: any, canvas: any) => {
          if (!err && canvas) {
            container.appendChild(canvas)
          }
        })
      }
    })
  }
})

function copyShareUrl() {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(shareUrl.value)
      .then(() => {
        ElMessage.success('链接已复制到剪贴板')
      })
      .catch((err) => {
        console.error('复制失败:', err)
        fallbackCopyTextToClipboard(shareUrl.value)
      })
  } else {
    fallbackCopyTextToClipboard(shareUrl.value)
  }
}

function fallbackCopyTextToClipboard(text: string) {
  const textArea = document.createElement("textarea");
  textArea.value = text;
  
  // 避免滚动到页面底部
  textArea.style.top = "0";
  textArea.style.left = "0";
  textArea.style.position = "fixed";

  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();

  try {
    const successful = document.execCommand('copy');
    if (successful) {
      ElMessage.success('链接已复制到剪贴板')
    } else {
      ElMessage.error('复制失败，请手动复制')
    }
  } catch (err) {
    console.error('Fallback: Oops, unable to copy', err);
    ElMessage.error('复制失败，请手动复制')
  }

  document.body.removeChild(textArea);
}

function downloadQRCode() {
  const container = document.getElementById('share-qrcode')
  if (container) {
    const canvas = container.querySelector('canvas')
    if (canvas) {
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      // 使用问卷标题作为文件名，如果标题为空则使用默认名称
      const title = currentShareQuestionnaire.value?.title || 'share'
      // 过滤掉文件名中不允许的特殊字符
      const safeTitle = title.replace(/[\\/:*?"<>|]/g, '_')
      a.download = `${safeTitle}_二维码.png`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
  }
}

function handlePageChange(page: number) {
  pagination.page = page
  fetchQuestionnaires()
}

onMounted(() => {
  fetchCategories()
  fetchQuestionnaires()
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

async function fetchQuestionnaires() {
  loading.value = true
  try {
    const params: any = {
      page: pagination.page,
      page_size: pagination.pageSize
    }
    
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value
    }
    if (filterStatus.value) {
      params.status = filterStatus.value
    }
    if (filterCategory.value) {
      params.category_id = filterCategory.value
    }
    
    const response = await api.get('/questionnaires', { params })
    
    if (response.code === 0) {
      questionnaires.value = response.data
      pagination.total = response.pagination?.total || 0
    }
  } finally {
    loading.value = false
  }
}

function createQuestionnaire() {
  router.push('/questionnaires/create')
}

function goToCategories() {
  tabsStore.addTab({
    path: '/categories',
    title: '分类管理',
    name: 'CategoryManagement'
  })
  router.push('/categories')
}

function editQuestionnaire(id: number) {
  router.push(`/questionnaires/${id}/edit`)
}

function viewStatistics(id: number) {
  tabsStore.addTab({
    path: `/questionnaires/${id}/statistics`,
    title: '问卷统计',
    name: 'Statistics',
    query: {}
  })
  router.push(`/questionnaires/${id}/statistics`)
}

function viewResponses(id: number) {
  tabsStore.addTab({
    path: `/questionnaires/${id}/responses`,
    title: '答卷列表',
    name: 'ResponseList',
    query: {}
  })
  router.push(`/questionnaires/${id}/responses`)
}

function previewQuestionnaire(id: number) {
  window.open(`/respond/${id}`, '_blank')
}

function shareQuestionnaire(row: any) {
  currentShareQuestionnaire.value = row
  shareUrl.value = `${window.location.origin}/respond/${row.id}`
  shareDialogVisible.value = true
}

async function duplicateQuestionnaire(row: any) {
  try {
    const response = await api.post(`/questionnaires/${row.id}/duplicate`)
    if (response.code === 0) {
      ElMessage.success('复制成功')
      fetchQuestionnaires()
    } else {
      ElMessage.error(response.message || '复制失败')
    }
  } catch (error: any) {
    ElMessage.error(error.message || '复制失败')
  }
}

async function publishQuestionnaire(row: any) {
  try {
    const response = await api.post(`/questionnaires/${row.id}/publish`)
    if (response.code === 0) {
      ElMessage.success('发布成功')
      fetchQuestionnaires()
    } else {
      ElMessage.error(response.message || '发布失败')
    }
  } catch (error: any) {
    ElMessage.error(error.message || '发布失败')
  }
}

async function closeQuestionnaire(row: any) {
  if (!confirm(`确定要关闭问卷"${row.title}"吗？关闭后将不能继续答题。`)) return
  
  try {
    const response = await api.post(`/questionnaires/${row.id}/close`)
    if (response.code === 0) {
      ElMessage.success('关闭成功')
      fetchQuestionnaires()
    } else {
      ElMessage.error(response.message || '关闭失败')
    }
  } catch (error: any) {
    ElMessage.error(error.message || '关闭失败')
  }
}

async function deleteQuestionnaire(row: any) {
  if (!confirm(`确定要删除问卷"${row.title}"吗？此操作不可恢复。`)) return
  
  try {
    await api.delete(`/questionnaires/${row.id}`)
    ElMessage.success('删除成功')
    fetchQuestionnaires()
  } catch (error: any) {
    ElMessage.error(error.message || '删除失败')
  }
}

function getStatusVariant(status: string) {
  const map: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'destructive'> = {
    draft: 'secondary',
    published: 'success',
    closed: 'destructive'
  }
  return map[status] || 'secondary'
}

function getStatusText(status: string) {
  const map: Record<string, string> = {
    draft: '草稿',
    published: '已发布',
    closed: '已关闭'
  }
  return map[status] || status
}

function formatDate(date: string) {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}
</script>

<style scoped>
.questionnaire-list {
  padding: 0;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.page-header h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 600;
  color: #171a1d;
}

.header-actions {
  display: flex;
  gap: 12px;
}

.filter-bar {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 12px;
}

.share-qrcode {
  display: flex;
  justify-content: center;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 4px;
}

.text-primary {
  color: #0066ff;
}

.text-success {
  color: #00a854;
}

.text-warning {
  color: #fa8c16;
}

.text-destructive {
  color: #ff4d4f;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  
  .page-header h2 {
    font-size: 18px;
  }
  
  .header-actions {
    width: 100%;
    flex-wrap: wrap;
  }
  
  .filter-bar {
    flex-direction: column;
    gap: 8px;
  }
  
  .filter-bar :deep(input),
  .filter-bar :deep(div) {
    width: 100% !important;
    margin-left: 0 !important;
  }
}
</style>
