import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import router from '../router'

// Define the custom response structure
export interface ApiResponse<T = any> {
  code: number
  data: T
  message?: string
  pagination?: {
    total: number
    page: number
    limit: number
  }
}

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const authStore = useAuthStore()
    if (authStore.token) {
      config.headers.Authorization = `Bearer ${authStore.token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Return the response data directly, casting it to our custom ApiResponse type
    return response.data as any
  },
  (error) => {
    const authStore = useAuthStore()
    
    if (error.response) {
      const { status, data } = error.response
      
      if (status === 401) {
        if (data.code === 1006) {
          // Token expired
          authStore.logout()
          router.push('/login')
        }
      }
      
      return Promise.reject(data)
    }
    
    return Promise.reject(error)
  }
)

// To help TypeScript understand that api calls return ApiResponse instead of AxiosResponse
export default api as unknown as {
  get<T = any>(url: string, config?: any): Promise<ApiResponse<T>>
  post<T = any>(url: string, data?: any, config?: any): Promise<ApiResponse<T>>
  put<T = any>(url: string, data?: any, config?: any): Promise<ApiResponse<T>>
  delete<T = any>(url: string, config?: any): Promise<ApiResponse<T>>
}
