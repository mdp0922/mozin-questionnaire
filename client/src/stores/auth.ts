import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import api from '../utils/api'
import CryptoJS from 'crypto-js'

interface User {
  id: number
  username: string
  nickname: string
  role: string
  email: string
  avatar: string
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string>(localStorage.getItem('token') || '')
  const user = ref<User | null>(null)
  
  const isAuthenticated = computed(() => !!token.value)
  
  async function login(username: string, password: string) {
    // Encrypt password before sending
    const key = CryptoJS.enc.Utf8.parse('mozin-pwd-secret')
    const encryptedPassword = CryptoJS.AES.encrypt(password, key, {
      mode: CryptoJS.mode.ECB,
      padding: CryptoJS.pad.Pkcs7
    }).toString()

    const response = await api.post('/auth/login', { username, password: encryptedPassword })
    
    if (response.code === 0) {
      token.value = response.data.token
      user.value = response.data.user
      localStorage.setItem('token', response.data.token)
      return true
    }
    
    throw new Error(response.message)
  }
  
  async function logout() {
    try {
      await api.post('/auth/logout')
    } catch (e) {
      // Ignore logout error
    }
    
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
  }
  
  async function fetchCurrentUser() {
    if (!token.value) return
    
    try {
      const response = await api.get('/auth/me')
      if (response.code === 0) {
        user.value = response.data
      }
    } catch (e) {
      // Token might be invalid
      logout()
    }
  }
  
  return {
    token,
    user,
    isAuthenticated,
    login,
    logout,
    fetchCurrentUser
  }
})
