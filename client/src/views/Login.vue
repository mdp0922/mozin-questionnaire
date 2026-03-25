<template>
  <div class="login-container">
    <div class="login-box">
      <div class="login-header">
        <h1>Mozin 问卷系统</h1>
        <p>企业级问卷调查解决方案</p>
      </div>
      
      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-item">
          <Label>用户名</Label>
          <Input 
            v-model="form.username" 
            placeholder="请输入用户名"
            size="large"
          />
        </div>
        
        <div class="form-item">
          <Label>密码</Label>
          <Input 
            v-model="form.password" 
            type="password"
            placeholder="请输入密码"
            size="large"
            @keyup.enter="handleLogin"
          />
        </div>
        
        <Button 
          type="submit"
          size="lg" 
          class="login-button w-full"
          :loading="loading"
        >
          登录
        </Button>
      </form>
      
      <div class="login-tip">
        <p>默认账号: admin / admin123</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useMessage } from '../utils/message'
import Input from '@/components/ui/Input.vue'
import Button from '@/components/ui/Button.vue'
import Label from '@/components/ui/Label.vue'

const router = useRouter()
const authStore = useAuthStore()
const message = useMessage()

const loading = ref(false)

const form = reactive({
  username: '',
  password: ''
})

async function handleLogin() {
  if (!form.username || !form.password) {
    message.warning('请输入用户名和密码')
    return
  }
  
  loading.value = true
  try {
    await authStore.login(form.username, form.password)
    message.success('登录成功')
    router.push('/')
  } catch (error: any) {
    message.error(error.message || '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
/* IoT平台风格登录页 */
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 100%);
  position: relative;
}

.login-box {
  position: relative;
  width: 400px;
  padding: 40px;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}

.login-header h1 {
  font-size: 24px;
  color: #171a1d;
  margin-bottom: 8px;
  font-weight: 600;
}

.login-header p {
  font-size: 14px;
  color: #8a92a5;
}

.login-form {
  margin-top: 20px;
}

.form-item {
  margin-bottom: 20px;
}

.form-item :deep(label) {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #171a1d;
}

.login-button {
  width: 100%;
  background-color: #0066ff !important;
  border-color: #0066ff !important;
  border-radius: 4px !important;
  font-weight: 500;
  height: 44px;
  color: #ffffff !important;
  margin-top: 8px;
}

.login-button:hover {
  background-color: #0052cc !important;
  border-color: #0052cc !important;
}

.login-tip {
  margin-top: 20px;
  text-align: center;
  font-size: 12px;
  color: #8a92a5;
}

.w-full {
  width: 100%;
}
</style>
