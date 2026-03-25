import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('../views/Dashboard.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/questionnaires',
    name: 'QuestionnaireList',
    component: () => import('../views/QuestionnaireList.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/questionnaires/create',
    name: 'QuestionnaireCreate',
    component: () => import('../views/QuestionnaireEditor.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/questionnaires/:id/edit',
    name: 'QuestionnaireEdit',
    component: () => import('../views/QuestionnaireEditor.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/questionnaires/:id/statistics',
    name: 'Statistics',
    component: () => import('../views/Statistics.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/questionnaires/:id/responses',
    name: 'ResponseList',
    component: () => import('../views/ResponseList.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/categories',
    name: 'CategoryManagement',
    component: () => import('../views/CategoryManagement.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/users',
    name: 'UserManagement',
    component: () => import('../views/UserManagement.vue'),
    meta: { requiresAuth: true, requiresAdmin: true }
  },
  {
    path: '/respond/:shareUrl',
    name: 'Respond',
    component: () => import('../views/Respond.vue'),
    meta: { requiresAuth: false, hideLayout: true }
  },
  {
    path: '/respond/id/:id',
    name: 'RespondById',
    component: () => import('../views/Respond.vue'),
    meta: { requiresAuth: false, hideLayout: true }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to, _from, next) => {
  const authStore = useAuthStore()
  
  // Wait for user info to be loaded if authenticated but user is null
  if (authStore.isAuthenticated && !authStore.user) {
    await authStore.fetchCurrentUser()
  }
  
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next('/login')
  } else if (to.meta.requiresAdmin && authStore.user?.role !== 'admin') {
    next('/')
  } else if (to.path === '/login' && authStore.isAuthenticated) {
    next('/')
  } else {
    next()
  }
})

export default router
