<template>
  <el-config-provider :locale="zhCn">
    <div class="app-layout">
      <!-- 登录页单独显示 -->
      <router-view v-if="!authStore.isAuthenticated || route.meta.hideLayout" />
      
      <!-- 登录后显示主布局 -->
      <div v-else class="main-layout">
        <!-- 左侧侧边栏 -->
        <aside class="sidebar">
          <div class="logo">
            <h2>Mozin 问卷</h2>
          </div>
          
          <el-menu
            :default-active="activeMenu"
            class="sidebar-menu"
            @select="handleMenuSelect"
          >
            <el-menu-item index="/">
              <el-icon><DataAnalysis /></el-icon>
              <span>仪表盘</span>
            </el-menu-item>
            
            <el-menu-item index="/questionnaires">
              <el-icon><Document /></el-icon>
              <span>问卷管理</span>
            </el-menu-item>
            
            <el-menu-item index="/categories">
              <el-icon><Folder /></el-icon>
              <span>分类管理</span>
            </el-menu-item>
            
            <el-menu-item v-if="authStore.user?.role === 'admin'" index="/users">
              <el-icon><User /></el-icon>
              <span>用户管理</span>
            </el-menu-item>
          </el-menu>
          
          <div class="sidebar-footer">
            <el-dropdown @command="handleCommand">
              <div class="user-info">
                <el-avatar :size="32" :src="authStore.user?.avatar" class="user-avatar">
                  {{ authStore.user?.username?.charAt(0) }}
                </el-avatar>
                <span class="username">{{ authStore.user?.nickname || authStore.user?.username }}</span>
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="logout">退出登录</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </aside>
        
        <!-- 右侧主内容区 -->
        <main class="main-content">
          <!-- Tabs 标签栏 -->
          <div class="tabs-bar" v-if="tabsStore.tabs.length > 0">
            <el-tabs 
              v-model="tabsStore.activeTab" 
              type="card" 
              class="content-tabs"
              @tab-remove="handleTabRemove"
              @tab-click="handleTabClick"
            >
              <el-tab-pane
                v-for="tab in tabsStore.tabs"
                :key="tab.path"
                :name="tab.path"
                :closable="true"
              >
                <template #label>
                  <span @contextmenu.prevent="handleContextMenu($event, tab)">
                    {{ tab.title }}
                  </span>
                </template>
              </el-tab-pane>
            </el-tabs>
          </div>
          
          <!-- 右键菜单 -->
          <div 
            v-show="contextMenuVisible" 
            class="context-menu" 
            :style="{ left: contextMenuLeft + 'px', top: contextMenuTop + 'px' }"
          >
            <div class="context-menu-item" @click="handleContextMenuCommand('closeOther')">关闭其他</div>
            <div class="context-menu-item" @click="handleContextMenuCommand('closeAll')">关闭所有</div>
          </div>
          
          <!-- 页面内容 + 过渡动画 -->
          <div class="page-content">
            <router-view v-slot="{ Component }">
              <transition name="page-fade" mode="out-in">
                <keep-alive>
                  <component :is="Component" />
                </keep-alive>
              </transition>
            </router-view>
          </div>
        </main>
      </div>
    </div>
  </el-config-provider>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from './stores/auth'
import { useTabsStore } from './stores/tabs'
import { DataAnalysis, Document, User, Folder } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const tabsStore = useTabsStore()

// Context menu state
const contextMenuVisible = ref(false)
const contextMenuLeft = ref(0)
const contextMenuTop = ref(0)
const currentContextTab = ref<any>(null)

// Hide context menu on click outside
const closeContextMenu = () => {
  contextMenuVisible.value = false
}

onMounted(async () => {
  if (authStore.isAuthenticated) {
    await authStore.fetchCurrentUser()
  }
  document.addEventListener('click', closeContextMenu)
})

onUnmounted(() => {
  document.removeEventListener('click', closeContextMenu)
})
const activeMenu = computed(() => {
  // 根据当前路由确定激活的菜单
  const path = route.path
  if (path.startsWith('/questionnaires')) return '/questionnaires'
  if (path.startsWith('/categories')) return '/categories'
  if (path.startsWith('/users')) return '/users'
  return '/'
})

// 页面标题映射
const pageTitles: Record<string, string> = {
  '/': '仪表盘',
  '/questionnaires': '问卷管理',
  '/questionnaires/create': '新建问卷',
  '/categories': '分类管理',
  '/users': '用户管理'
}

// 监听路由变化，自动添加标签页
watch(() => route.path, (newPath) => {
  if (!authStore.isAuthenticated) return
  if (newPath === '/login') return
  
  // 判断是否需要添加到标签页（排除respond等公开页面）
  const noTabPaths = ['/respond', '/login']
  if (noTabPaths.some(p => newPath.startsWith(p))) return
  
  let title = pageTitles[newPath]
  
  // 动态标题（问卷编辑等）
  if (newPath.includes('/edit')) {
    title = '编辑问卷'
  } else if (newPath.includes('/statistics')) {
    title = '问卷统计'
  } else if (newPath.includes('/responses')) {
    title = '答卷列表'
  } else if (newPath.includes('/create')) {
    title = '新建问卷'
  }
  
  if (title) {
    tabsStore.addTab({
      path: newPath,
      title,
      name: route.name as string,
      query: route.query
    })
  }
}, { immediate: true })

onMounted(async () => {
  if (authStore.isAuthenticated) {
    await authStore.fetchCurrentUser()
  }
})

function handleMenuSelect(index: string) {
  router.push(index)
}

function handleTabClick(tab: any) {
  const path = tab.props.name
  router.push(path)
}

function handleTabRemove(path: string) {
  tabsStore.removeTab(path)
  // 如果关闭的是当前页面，跳转到最后一个标签页
  if (path === route.path && tabsStore.tabs.length > 0) {
    router.push(tabsStore.activeTab)
  } else if (tabsStore.tabs.length === 0) {
    router.push('/')
  }
}

function handleContextMenu(event: MouseEvent, tab: any) {
  contextMenuVisible.value = true
  contextMenuLeft.value = event.clientX
  contextMenuTop.value = event.clientY
  currentContextTab.value = tab
}

function handleContextMenuCommand(command: string) {
  contextMenuVisible.value = false
  if (!currentContextTab.value) return
  
  const tabPath = currentContextTab.value.path
  
  if (command === 'closeOther') {
    tabsStore.closeOtherTabs(tabPath)
    if (route.path !== tabPath) {
      router.push(tabPath)
    }
  } else if (command === 'closeAll') {
    tabsStore.closeAllTabs()
    router.push('/')
  }
}

async function handleCommand(command: string) {
  if (command === 'logout') {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await authStore.logout()
    tabsStore.closeAllTabs()
    router.push('/login')
  }
}
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background-color: #ffffff;
  -webkit-font-smoothing: antialiased;
}

#app {
  min-height: 100vh;
}

.app-layout {
  min-height: 100vh;
}

.main-layout {
  display: flex;
  min-height: 100vh;
}

/* IoT平台风格 - 侧边栏 + 动画效果 */
.sidebar {
  width: 220px;
  background-color: #f5f7fa;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  transition: width var(--transition-slow);
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  transition: all var(--transition-normal);
}

.logo h2 {
  color: #171a1d;
  font-size: 18px;
  margin: 0;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.sidebar-menu {
  flex: 1;
  border-right: none;
  background-color: #f5f7fa !important;
  transition: all var(--transition-normal);
}

.sidebar-menu :deep(.el-menu-item) {
  color: #ffffff !important;
  margin: 4px 8px;
  border-radius: 4px;
  height: 44px;
  line-height: 44px;
  background-color: transparent !important;
  border: none !important;
  transition: all var(--transition-normal);
  position: relative;
  overflow: hidden;
}

.sidebar-menu :deep(.el-menu-item:hover) {
  background-color: rgba(255, 255, 255, 0.1) !important;
}

.sidebar-menu :deep(.el-menu-item.is-active) {
  background-color: #0066ff !important;
  color: #ffffff !important;
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.4) !important;
}

.sidebar-menu :deep(.el-menu-item.is-active)::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 24px;
  background: #ffffff;
  border-radius: 0 2px 2px 0;
}

.sidebar-menu :deep(.el-icon) {
  color: #ffffff !important;
  transition: all var(--transition-normal);
}

.sidebar-footer {
  padding: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  transition: all var(--transition-normal);
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 8px;
  border-radius: 4px;
  transition: background-color 0.2s;
}

.user-info:hover {
  background-color: rgba(255, 255, 255, 0.1);
}

.username {
  color: #171a1d;
  font-size: 14px;
}

.user-avatar {
  background-color: #0066ff;
  color: #fff;
}

/* 主内容区样式 - IoT平台 */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background-color: #ffffff;
}

/* Tabs 标签栏 - IoT平台风格 + 动画 */
.tabs-bar {
  display: flex;
  align-items: center;
  background-color: #ffffff;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-color);
  transition: all var(--transition-normal);
}

.content-tabs {
  flex: 1;
}

.content-tabs :deep(.el-tabs__header) {
  margin: 0;
}

.content-tabs :deep(.el-tabs__nav) {
  border: none !important;
}

.content-tabs :deep(.el-tabs__item) {
  background-color: transparent !important;
  border: none !important;
  color: #5e6c84 !important;
  height: 40px;
  line-height: 40px;
  padding: 0 16px;
  border-radius: 4px 4px 0 0;
  transition: all var(--transition-normal);
  font-size: 14px;
  position: relative;
}

.content-tabs :deep(.el-tabs__item:hover) {
  color: #171a1d !important;
  background-color: #f5f7fa !important;
}

.content-tabs :deep(.el-tabs__item.is-active) {
  background-color: #f5f7fa !important;
  color: #0066ff !important;
  font-weight: 500;
}

.content-tabs :deep(.el-tabs__item.is-active)::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 24px;
  height: 3px;
  background: #0066ff;
  border-radius: 2px 2px 0 0;
}

.content-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}

.content-tabs :deep(.el-tabs__tab) {
  border: none !important;
}

.content-tabs :deep(.el-tabs__active-bar) {
  display: none;
}

.content-tabs :deep(.el-icon-close) {
  color: #8a92a5 !important;
  margin-left: 8px;
  font-size: 12px;
  transition: all var(--transition-fast);
  border-radius: 50%;
}

.content-tabs :deep(.el-icon-close:hover) {
  color: #ff4d4f !important;
  background-color: #fff2f0 !important;
}

/* 右键菜单 */
.context-menu {
  position: fixed;
  z-index: 3000;
  background: #ffffff;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  padding: 4px 0;
  min-width: 120px;
  border: 1px solid var(--border-color);
}

.context-menu-item {
  padding: 8px 16px;
  font-size: 14px;
  color: #171a1d;
  cursor: pointer;
  transition: background-color 0.2s;
}

.context-menu-item:hover {
  background-color: #f5f7fa;
  color: #0066ff;
}

/* 页面内容区 - IoT平台 + 过渡动画 */
.page-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  background-color: var(--bg-secondary);
  transition: all var(--transition-normal);
}

/* Element Plus 组件主题适配 + 动画 */
:deep(.el-button--primary) {
  background-color: #0066ff !important;
  border-color: #0066ff !important;
  border-radius: 4px !important;
  transition: all var(--transition-normal);
  position: relative;
  overflow: hidden;
}

:deep(.el-button--primary:hover) {
  background-color: #0052cc !important;
  border-color: #0052cc !important;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.3) !important;
}

:deep(.el-button) {
  border-radius: 4px !important;
  transition: all var(--transition-normal);
}

:deep(.el-dropdown-menu) {
  background-color: #ffffff !important;
  border: 1px solid #e2e5ed !important;
  transition: all var(--transition-normal);
}

:deep(.el-dropdown-menu__item) {
  color: #5e6c84 !important;
  transition: all var(--transition-fast);
}

:deep(.el-dropdown-menu__item:hover) {
  background-color: #f5f7fa !important;
  color: #171a1d !important;
}

/* 页面标题样式 */
:deep(.page-header) {
  margin-bottom: 20px;
  transition: all var(--transition-normal);
}

:deep(.page-title) {
  color: #171a1d;
  font-size: 20px;
  font-weight: 600;
  margin: 0;
  transition: all var(--transition-normal);
}

/* 表格 hover 效果 + 动画 */
:deep(.el-table__row) {
  transition: all var(--transition-fast);
}

:deep(.el-table__row:hover) {
  cursor: pointer;
  background-color: #e8f4ff !important;
}

/* 搜索框样式 - 圆角 */
:deep(.search-input .el-input__wrapper) {
  border-radius: 20px;
  transition: all var(--transition-normal);
}

:deep(.search-input .el-input__wrapper:hover) {
  border-radius: 20px;
}

:deep(.el-input__wrapper) {
  border-radius: 4px !important;
  transition: all var(--transition-normal);
}

/* 操作按钮组 */
:deep(.action-buttons) {
  display: flex;
  gap: 8px;
}

/* 状态标签 */
:deep(.status-tag) {
  border-radius: 4px;
  padding: 2px 8px;
  font-size: 12px;
}

:deep(.status-tag.draft) {
  background-color: #f5f7fa;
  color: #5e6c84;
  border: 1px solid #e2e5ed;
}

:deep(.status-tag.published) {
  background-color: #e8f4ff;
  color: #0066ff;
  border: 1px solid #adc6ff;
}

:deep(.status-tag.closed) {
  background-color: #fff2f0;
  color: #ff4d4f;
  border: 1px solid #ffccc7;
}

/* 响应式设计 - 移动端适配 */
@media (max-width: 768px) {
  .sidebar {
    width: 60px;
    overflow: hidden;
    transition: width var(--transition-slow);
  }
  
  .logo h2 {
    font-size: 14px;
    opacity: 0;
    width: 0;
  }
  
  .sidebar-menu :deep(.el-menu-item span) {
    display: none;
  }
  
  .sidebar-menu :deep(.el-menu-item) {
    justify-content: center;
    padding: 0 12px;
  }
  
  .sidebar-menu :deep(.el-menu-item.is-active)::before {
    display: none;
  }
  
  .username {
    display: none;
  }
  
  .sidebar-footer {
    padding: 12px 8px;
  }
  
  .user-info {
    justify-content: center;
  }
  
  .page-content {
    padding: 12px;
    background-color: #f5f7fa;
  }
  
  .content-tabs :deep(.el-tabs__item) {
    padding: 0 12px;
    font-size: 13px;
  }
  
  .content-tabs :deep(.el-tabs__item.is-active)::after {
    width: 16px;
  }
  
  /* 移动端优化表格 */
  :deep(.el-table) {
    font-size: 12px;
  }
  
  :deep(.el-table th),
  :deep(.el-table td) {
    padding: 8px 0 !important;
  }
  
  /* 移动端优化卡片 */
  :deep(.el-card) {
    margin-bottom: 12px;
  }
  
  /* 移动端优化按钮 */
  :deep(.el-button) {
    padding: 8px 12px;
    font-size: 13px;
  }
  
  /* 移动端隐藏不必要的元素 */
  :deep(.desktop-only) {
    display: none !important;
  }
  
  /* 移动端调整页面标题 */
  :deep(.page-title) {
    font-size: 18px;
  }
}

/* 输入框 IoT风格 */
:deep(.el-input__wrapper) {
  background-color: #f5f7fa !important;
  border: 1px solid #e2e5ed !important;
  box-shadow: none !important;
}

:deep(.el-input__wrapper:hover) {
  border-color: #0066ff !important;
}

:deep(.el-input__wrapper.is-focus) {
  border-color: #0066ff !important;
  box-shadow: 0 0 0 2px rgba(0, 102, 255, 0.1) !important;
}

/* 下拉框 */
:deep(.el-select .el-input__wrapper) {
  border-radius: 4px !important;
}

:deep(.el-select-dropdown) {
  border-radius: 4px !important;
}

/* 表格 - IoT平台风格 */
:deep(.el-table) {
  background-color: #ffffff !important;
  color: #171a1d !important;
}

:deep(.el-table th) {
  background-color: #f5f7fa !important;
  color: #5e6c84 !important;
  font-weight: 500 !important;
}

:deep(.el-table td) {
  border-bottom: 1px solid #f5f7fa !important;
  color: #171a1d !important;
}

:deep(.el-table--enable-row-hover .el-table__body tr:hover > td) {
  background-color: #f5f7fa !important;
}

/* 卡片 - IoT平台 */
:deep(.el-card) {
  border: 1px solid #f5f7fa !important;
  border-radius: 4px !important;
}

:deep(.el-card__header) {
  border-bottom: 1px solid #f5f7fa !important;
}

/* 分页 */
:deep(.el-pagination) {
  --el-pagination-bg-color: #ffffff;
  --el-pagination-text-color: #5e6c84;
  --el-pagination-button-bg-color: #ffffff;
  --el-pagination-button-color: #5e6c84;
}

:deep(.el-pagination .el-pager li) {
  background-color: #ffffff !important;
  border: 1px solid #e2e5ed !important;
  border-radius: 4px !important;
  color: #5e6c84 !important;
}

:deep(.el-pagination .el-pager li.is-active) {
  background-color: #0066ff !important;
  color: #ffffff !important;
  border-color: #0066ff !important;
}

:deep(.el-pagination .btn-prev),
:deep(.el-pagination .btn-next) {
  background-color: #ffffff !important;
  border: 1px solid #e2e5ed !important;
  border-radius: 4px !important;
}
</style>
