<template>
  <div class="user-management">
    <div class="page-header">
      <h2>用户管理</h2>
      <Button @click="showCreateDialog">
        <component :is="Plus" :size="16" class="mr-1" />
        新增用户
      </Button>
    </div>
    
    <Card>
      <CardContent class="pt-6">
        <div class="filter-bar">
          <Input
            v-model="searchKeyword"
            placeholder="搜索用户名/昵称/邮箱..."
            clearable
            style="width: 300px"
            @clear="fetchUsers"
            @keyup.enter="fetchUsers"
          >
            <template #prefix>
              <component :is="Search" :size="16" />
            </template>
          </Input>
          
          <Select
            v-model="filterRole"
            :options="roleOptions"
            placeholder="角色筛选"
            style="width: 150px"
            @update:modelValue="fetchUsers"
          />
          
          <Select
            v-model="filterStatus"
            :options="statusOptions"
            placeholder="状态筛选"
            style="width: 150px"
            @update:modelValue="fetchUsers"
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
              <TableHead>用户名</TableHead>
              <TableHead>昵称</TableHead>
              <TableHead>邮箱</TableHead>
              <TableHead>手机</TableHead>
              <TableHead>角色</TableHead>
              <TableHead>状态</TableHead>
              <TableHead>最后登录</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="row in users" :key="row.id">
              <TableCell>{{ row.username }}</TableCell>
              <TableCell>{{ row.nickname || '-' }}</TableCell>
              <TableCell>{{ row.email || '-' }}</TableCell>
              <TableCell>{{ row.phone || '-' }}</TableCell>
              <TableCell>
                <Badge :variant="getRoleVariant(row.role)">
                  {{ getRoleText(row.role) }}
                </Badge>
              </TableCell>
              <TableCell>
                <Switch 
                  :model-value="row.status === 'active'" 
                  @update:model-value="handleStatusChange(row, $event)" 
                />
              </TableCell>
              <TableCell>{{ formatDate(row.last_login_at) }}</TableCell>
              <TableCell>
                <div class="flex items-center gap-2">
                  <Button variant="ghost" size="sm" @click="editUser(row)">编辑</Button>
                  <Button variant="ghost" size="sm" @click="resetPassword(row)">重置密码</Button>
                  <Button variant="ghost" size="sm" class="text-destructive" :disabled="row.id === currentUserId" @click="deleteUser(row)">删除</Button>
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
    
    <!-- Create/Edit Dialog -->
    <Dialog v-model:open="dialogVisible">
      <DialogHeader>
        <DialogTitle>{{ isEdit ? '编辑用户' : '新增用户' }}</DialogTitle>
      </DialogHeader>
      <DialogContent>
        <div class="space-y-4">
          <FormItem>
            <Label>用户名</Label>
            <Input v-model="form.username" :disabled="isEdit" placeholder="请输入用户名" />
          </FormItem>
          <FormItem v-if="!isEdit">
            <Label>密码</Label>
            <Input v-model="form.password" type="password" placeholder="请输入密码" />
          </FormItem>
          <FormItem>
            <Label>昵称</Label>
            <Input v-model="form.nickname" placeholder="请输入昵称" />
          </FormItem>
          <FormItem>
            <Label>邮箱</Label>
            <Input v-model="form.email" placeholder="请输入邮箱" />
          </FormItem>
          <FormItem>
            <Label>手机</Label>
            <Input v-model="form.phone" placeholder="请输入手机号" />
          </FormItem>
          <FormItem>
            <Label>角色</Label>
            <Select v-model="form.role" :options="roleOptions" placeholder="请选择角色" />
          </FormItem>
        </div>
      </DialogContent>
      <DialogFooter>
        <Button variant="outline" @click="dialogVisible = false">取消</Button>
        <Button :loading="submitting" @click="submitForm">确定</Button>
      </DialogFooter>
    </Dialog>
    
    <!-- Reset Password Dialog -->
    <Dialog v-model:open="resetPasswordDialog">
      <DialogHeader>
        <DialogTitle>重置密码</DialogTitle>
      </DialogHeader>
      <DialogContent>
        <div class="space-y-4">
          <FormItem>
            <Label>新密码</Label>
            <Input v-model="resetForm.new_password" type="password" placeholder="请输入新密码" />
          </FormItem>
          <FormItem>
            <Label>确认密码</Label>
            <Input v-model="resetForm.confirm_password" type="password" placeholder="请确认新密码" />
          </FormItem>
        </div>
      </DialogContent>
      <DialogFooter>
        <Button variant="outline" @click="resetPasswordDialog = false">取消</Button>
        <Button :loading="submitting" @click="submitResetPassword">确定</Button>
      </DialogFooter>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import api from '../utils/api'
import { useMessage } from '../utils/message'
import { Plus, Search } from 'lucide-vue-next'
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
import Switch from '@/components/ui/Switch.vue'
import Pagination from '@/components/ui/Pagination.vue'
import Dialog from '@/components/ui/Dialog.vue'
import DialogHeader from '@/components/ui/DialogHeader.vue'
import DialogTitle from '@/components/ui/DialogTitle.vue'
import DialogContent from '@/components/ui/DialogContent.vue'
import DialogFooter from '@/components/ui/DialogFooter.vue'
import FormItem from '@/components/ui/FormItem.vue'
import Label from '@/components/ui/Label.vue'
import CryptoJS from 'crypto-js'

const message = useMessage()

const users = ref<any[]>([])
const loading = ref(false)
const submitting = ref(false)
const searchKeyword = ref('')
const filterRole = ref('')
const filterStatus = ref('')

const roleOptions = [
  { label: '管理员', value: 'admin' },
  { label: '运营者', value: 'manager' },
  { label: '查看者', value: 'viewer' }
]

const statusOptions = [
  { label: '正常', value: 'active' },
  { label: '停用', value: 'inactive' }
]

const pagination = reactive({
  page: 1,
  pageSize: 20,
  total: 0
})

// Dialog state
const dialogVisible = ref(false)
const isEdit = ref(false)
const currentUserId = ref<number>(0)

const form = reactive({
  id: undefined as number | undefined,
  username: '',
  password: '',
  nickname: '',
  email: '',
  phone: '',
  role: 'manager'
})

// Reset password dialog
const resetPasswordDialog = ref(false)
const resetForm = reactive({
  new_password: '',
  confirm_password: ''
})

function handlePageChange(page: number) {
  pagination.page = page
  fetchUsers()
}

onMounted(async () => {
  await fetchCurrentUser()
  fetchUsers()
})

async function fetchCurrentUser() {
  try {
    const response = await api.get('/auth/me')
    if (response.code === 0) {
      currentUserId.value = response.data.id
    }
  } catch (error) {
    console.error('获取当前用户失败', error)
  }
}

async function fetchUsers() {
  loading.value = true
  try {
    const params: any = {
      page: pagination.page,
      page_size: pagination.pageSize
    }
    
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value
    }
    if (filterRole.value) {
      params.role = filterRole.value
    }
    if (filterStatus.value) {
      params.status = filterStatus.value
    }
    
    const response = await api.get('/users', { params })
    
    if (response.code === 0) {
      users.value = response.data
      pagination.total = response.pagination?.total || 0
    }
  } finally {
    loading.value = false
  }
}

function showCreateDialog() {
  isEdit.value = false
  form.id = undefined
  form.username = ''
  form.password = ''
  form.nickname = ''
  form.email = ''
  form.phone = ''
  form.role = 'manager'
  dialogVisible.value = true
}

function editUser(row: any) {
  isEdit.value = true
  form.id = row.id
  form.username = row.username
  form.password = ''
  form.nickname = row.nickname || ''
  form.email = row.email || ''
  form.phone = row.phone || ''
  form.role = row.role
  dialogVisible.value = true
}

async function submitForm() {
  if (!form.username && !isEdit.value) {
    message.warning('请输入用户名')
    return
  }
  
  if (!isEdit.value && !form.password) {
    message.warning('请输入密码')
    return
  }
  
  submitting.value = true
  try {
    if (isEdit.value) {
      const response = await api.put(`/users/${form.id}`, {
        nickname: form.nickname,
        email: form.email,
        phone: form.phone,
        role: form.role
      })
      
      if (response.code === 0) {
        message.success('更新成功')
        dialogVisible.value = false
        fetchUsers()
      } else {
        message.error(response.message || '更新失败')
      }
    } else {
      let encryptedPassword = form.password
      if (encryptedPassword) {
        const key = CryptoJS.enc.Utf8.parse('mozin-pwd-secret')
        encryptedPassword = CryptoJS.AES.encrypt(encryptedPassword, key, {
          mode: CryptoJS.mode.ECB,
          padding: CryptoJS.pad.Pkcs7
        }).toString()
      }
      
      const response = await api.post('/users', {
        username: form.username,
        password: encryptedPassword,
        nickname: form.nickname,
        email: form.email,
        phone: form.phone,
        role: form.role
      })
      
      if (response.code === 0) {
        message.success('创建成功')
        dialogVisible.value = false
        fetchUsers()
      } else {
        message.error(response.message || '创建失败')
      }
    }
  } finally {
    submitting.value = false
  }
}

function resetPassword(row: any) {
  form.id = row.id
  resetForm.new_password = ''
  resetForm.confirm_password = ''
  resetPasswordDialog.value = true
}

async function submitResetPassword() {
  if (resetForm.new_password !== resetForm.confirm_password) {
    message.warning('两次输入的密码不一致')
    return
  }
  
  if (resetForm.new_password.length < 6) {
    message.warning('密码长度至少6位')
    return
  }
  
  submitting.value = true
  try {
    const key = CryptoJS.enc.Utf8.parse('mozin-pwd-secret')
    const encryptedPassword = CryptoJS.AES.encrypt(resetForm.new_password, key, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7
    }).toString()

    const response = await api.post(`/users/${form.id}/password`, {
      new_password: encryptedPassword
    })
    
    if (response.code === 0) {
      message.success('密码重置成功')
      resetPasswordDialog.value = false
    } else {
      message.error(response.message || '重置失败')
    }
  } finally {
    submitting.value = false
  }
}

async function handleStatusChange(row: any, value: boolean) {
  const newStatus = value ? 'active' : 'inactive'
  try {
    const response = await api.put(`/users/${row.id}`, {
      status: newStatus
    })
    
    if (response.code === 0) {
      row.status = newStatus
      message.success('状态更新成功')
    } else {
      message.error(response.message || '更新失败')
    }
  } catch (error) {
    message.error('更新失败')
  }
}

async function deleteUser(row: any) {
  if (!confirm(`确定要删除用户"${row.username}"吗？此操作不可恢复。`)) return
  
  try {
    await api.delete(`/users/${row.id}`)
    message.success('删除成功')
    fetchUsers()
  } catch (error: any) {
    message.error(error.message || '删除失败')
  }
}

function getRoleVariant(role: string) {
  const map: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'destructive'> = {
    admin: 'destructive',
    manager: 'default',
    viewer: 'secondary'
  }
  return map[role] || 'secondary'
}

function getRoleText(role: string) {
  const map: Record<string, string> = {
    admin: '管理员',
    manager: '运营者',
    viewer: '查看者'
  }
  return map[role] || role
}

function formatDate(date: string) {
  if (!date) return '-'
  return new Date(date).toLocaleString('zh-CN')
}
</script>

<style scoped>
.user-management {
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

.filter-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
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
