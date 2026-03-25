<template>
  <div class="category-management">
    <div class="page-header">
      <h2>分类管理</h2>
      <Button @click="showAddDialog">
        <component :is="Plus" :size="16" class="mr-1" />
        新建分类
      </Button>
    </div>
    
    <Card>
      <CardContent class="pt-6">
        <div v-if="loading" class="flex justify-center py-12">
          <svg class="animate-spin h-8 w-8 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
        </div>
        
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>分类名称</TableHead>
              <TableHead>问卷数量</TableHead>
              <TableHead>排序</TableHead>
              <TableHead>创建时间</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="row in categories" :key="row.id">
              <TableCell class="font-medium">{{ row.name }}</TableCell>
              <TableCell>
                <Badge variant="secondary">{{ row.questionnaire_count || 0 }}</Badge>
              </TableCell>
              <TableCell>{{ row.sort_order }}</TableCell>
              <TableCell>{{ formatDate(row.created_at) }}</TableCell>
              <TableCell>
                <div class="flex items-center gap-2">
                  <Button variant="ghost" size="sm" @click="editCategory(row)">编辑</Button>
                  <Button variant="ghost" size="sm" class="text-destructive" @click="deleteCategory(row)">删除</Button>
                </div>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
    
    <!-- 添加/编辑分类对话框 -->
    <Dialog v-model:open="dialogVisible">
      <DialogHeader>
        <DialogTitle>{{ isEdit ? '编辑分类' : '新建分类' }}</DialogTitle>
      </DialogHeader>
      <DialogContent>
        <div class="space-y-6 py-4">
          <div class="flex flex-col gap-2">
            <Label>分类名称</Label>
            <Input v-model="form.name" placeholder="请输入分类名称" />
          </div>
          <div class="flex flex-col gap-2">
            <Label>排序</Label>
            <Input v-model.number="form.sort_order" type="number" placeholder="0" />
            <p class="text-xs text-muted-foreground">数字越小越靠前</p>
          </div>
        </div>
      </DialogContent>
      <DialogFooter>
        <Button variant="outline" @click="dialogVisible = false">取消</Button>
        <Button :loading="submitting" @click="submitForm">确定</Button>
      </DialogFooter>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import api from '../utils/api'
import { useMessage } from '../utils/message'
import { Plus } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import CardContent from '@/components/ui/CardContent.vue'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Table from '@/components/ui/Table.vue'
import TableHeader from '@/components/ui/TableHeader.vue'
import TableBody from '@/components/ui/TableBody.vue'
import TableRow from '@/components/ui/TableRow.vue'
import TableHead from '@/components/ui/TableHead.vue'
import TableCell from '@/components/ui/TableCell.vue'
import Badge from '@/components/ui/Badge.vue'
import Dialog from '@/components/ui/Dialog.vue'
import DialogHeader from '@/components/ui/DialogHeader.vue'
import DialogTitle from '@/components/ui/DialogTitle.vue'
import DialogContent from '@/components/ui/DialogContent.vue'
import DialogFooter from '@/components/ui/DialogFooter.vue'
import Label from '@/components/ui/Label.vue'

const message = useMessage()
const loading = ref(false)
const categories = ref<any[]>([])
const dialogVisible = ref(false)
const isEdit = ref(false)
const submitting = ref(false)

const form = reactive({
  id: null as number | null,
  name: '',
  sort_order: 0
})

onMounted(() => {
  fetchCategories()
})

async function fetchCategories() {
  loading.value = true
  try {
    const response = await api.get('/categories')
    if (response.code === 0) {
      categories.value = response.data
    }
  } catch (error) {
    console.error('获取分类失败', error)
  } finally {
    loading.value = false
  }
}

function showAddDialog() {
  isEdit.value = false
  form.id = null
  form.name = ''
  form.sort_order = 0
  dialogVisible.value = true
}

function editCategory(row: any) {
  isEdit.value = true
  form.id = row.id
  form.name = row.name
  form.sort_order = row.sort_order || 0
  dialogVisible.value = true
}

async function submitForm() {
  if (!form.name.trim()) {
    message.warning('请输入分类名称')
    return
  }
  
  submitting.value = true
  try {
    const data = {
      name: form.name,
      sort_order: form.sort_order
    }
    
    if (isEdit.value && form.id) {
      await api.put(`/categories/${form.id}`, data)
      message.success('编辑成功')
    } else {
      await api.post('/categories', data)
      message.success('创建成功')
    }
    
    dialogVisible.value = false
    fetchCategories()
  } catch (error: any) {
    message.error(error.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

async function deleteCategory(row: any) {
  if (!confirm(`确定要删除分类"${row.name}"吗？${row.questionnaire_count > 0 ? '该分类下已有问卷，无法删除。' : ''}`)) return
  
  try {
    await api.delete(`/categories/${row.id}`)
    message.success('删除成功')
    fetchCategories()
  } catch (error: any) {
    message.error(error.message || '删除失败')
  }
}

function formatDate(date: string) {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}
</script>

<style scoped>
.category-management {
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
}
</style>
