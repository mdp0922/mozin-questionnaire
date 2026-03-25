<template>
  <div class="dashboard-content">
    <div class="stats-grid">
      <Card class="stat-card">
        <div class="flex items-center gap-4">
          <div class="stat-icon" style="background: rgba(99, 102, 241, 0.2); color: #6366f1;">
            <component :is="FileText" :size="28" />
          </div>
          <div>
            <div class="stat-value">{{ stats.total_questionnaires }}</div>
            <div class="stat-label">问卷总数</div>
          </div>
        </div>
      </Card>
      
      <Card class="stat-card">
        <div class="flex items-center gap-4">
          <div class="stat-icon" style="background: rgba(16, 185, 129, 0.2); color: #10b981;">
            <component :is="CheckCircle" :size="28" />
          </div>
          <div>
            <div class="stat-value">{{ stats.published_count }}</div>
            <div class="stat-label">已发布</div>
          </div>
        </div>
      </Card>
      
      <Card class="stat-card">
        <div class="flex items-center gap-4">
          <div class="stat-icon" style="background: rgba(245, 158, 11, 0.2); color: #f59e0b;">
            <component :is="Edit3" :size="28" />
          </div>
          <div>
            <div class="stat-value">{{ stats.draft_count }}</div>
            <div class="stat-label">草稿</div>
          </div>
        </div>
      </Card>
      
      <Card class="stat-card">
        <div class="flex items-center gap-4">
          <div class="stat-icon" style="background: rgba(236, 72, 153, 0.2); color: #ec4899;">
            <component :is="MessageCircle" :size="28" />
          </div>
          <div>
            <div class="stat-value">{{ stats.total_responses }}</div>
            <div class="stat-label">答卷总数</div>
          </div>
        </div>
      </Card>
    </div>
    
    <div class="content-grid">
      <!-- 最近问卷 -->
      <Card>
        <CardHeader class="flex flex-row items-center justify-between pb-2">
          <CardTitle>最近问卷</CardTitle>
          <Button variant="ghost" size="sm" @click="goToQuestionnaires">
            查看全部
          </Button>
        </CardHeader>
        <CardContent>
          <div v-if="recentQuestionnaires.length === 0" class="empty-state">
            <component :is="FileText" :size="48" class="text-muted-foreground mb-4" />
            <p class="text-muted-foreground mb-4">暂无问卷</p>
            <Button @click="createQuestionnaire">
              创建第一个问卷
            </Button>
          </div>
          
          <div v-else class="questionnaire-list">
            <div 
              v-for="item in recentQuestionnaires" 
              :key="item.id" 
              class="questionnaire-item"
              @click="editQuestionnaire(item.id)"
            >
              <div class="questionnaire-info">
                <div class="questionnaire-title">{{ item.title }}</div>
                <div class="questionnaire-meta">
                  <Badge :variant="getStatusVariant(item.status)">
                    {{ getStatusText(item.status) }}
                  </Badge>
                  <span class="meta-text">{{ item.response_count }} 答卷</span>
                  <span class="meta-text">{{ formatDate(item.created_at) }}</span>
                </div>
              </div>
              <component :is="ArrowRight" class="arrow-icon" :size="16" />
            </div>
          </div>
        </CardContent>
      </Card>

      <div class="flex flex-col gap-5">
        <!-- 分类统计 -->
        <Card>
          <CardHeader class="pb-2">
            <CardTitle>分类统计</CardTitle>
          </CardHeader>
          <CardContent>
            <div v-if="stats.category_distribution?.length === 0" class="empty-state py-8">
              <p class="text-muted-foreground text-sm">暂无分类数据</p>
            </div>
            <v-chart v-else :option="categoryChartOption" autoresize style="height: 220px" />
          </CardContent>
        </Card>
        
        <!-- 快捷操作 -->
        <Card class="flex-1">
          <CardHeader class="pb-2">
            <CardTitle>快捷操作</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="quick-actions">
              <div class="action-item" @click="createQuestionnaire">
                <div class="action-icon">
                  <component :is="Plus" :size="24" />
                </div>
                <div class="action-text">新建问卷</div>
              </div>
              
              <div class="action-item" @click="goToQuestionnaires">
                <div class="action-icon">
                  <component :is="FileText" :size="24" />
                </div>
                <div class="action-text">问卷管理</div>
              </div>
              
              <div class="action-item" @click="goToCategories">
                <div class="action-icon">
                  <component :is="Folder" :size="24" />
                </div>
                <div class="action-text">分类管理</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useTabsStore } from '../stores/tabs'
import api from '../utils/api'
import { FileText, CheckCircle, Edit3, MessageCircle, ArrowRight, Plus, Folder } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import CardHeader from '@/components/ui/CardHeader.vue'
import CardTitle from '@/components/ui/CardTitle.vue'
import CardContent from '@/components/ui/CardContent.vue'
import Button from '@/components/ui/Button.vue'
import Badge from '@/components/ui/Badge.vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'

use([CanvasRenderer, PieChart, TitleComponent, TooltipComponent, LegendComponent])

const router = useRouter()
const tabsStore = useTabsStore()

const stats = reactive({
  total_questionnaires: 0,
  published_count: 0,
  draft_count: 0,
  total_responses: 0,
  category_distribution: [] as {name: string, value: number}[]
})

const recentQuestionnaires = ref<any[]>([])

const categoryChartOption = computed(() => ({
  tooltip: {
    trigger: 'item',
    formatter: '{b}: {c}个问卷 ({d}%)'
  },
  legend: {
    orient: 'vertical',
    right: 10,
    top: 'center',
    textStyle: {
      color: '#5e6c84'
    }
  },
  series: [
    {
      name: '分类分布',
      type: 'pie',
      radius: ['40%', '70%'],
      center: ['35%', '50%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 4,
        borderColor: '#fff',
        borderWidth: 2
      },
      label: {
        show: false,
        position: 'center'
      },
      emphasis: {
        label: {
          show: true,
          fontSize: 14,
          fontWeight: 'bold'
        }
      },
      labelLine: {
        show: false
      },
      data: stats.category_distribution
    }
  ]
}))

onMounted(() => {
  fetchStats()
  fetchRecentQuestionnaires()
})

async function fetchStats() {
  try {
    const response = await api.get('/questionnaires/stats/overview')
    if (response.code === 0) {
      Object.assign(stats, response.data)
    }
  } catch (error) {
    console.error('获取统计信息失败', error)
  }
}

async function fetchRecentQuestionnaires() {
  try {
    const response = await api.get('/questionnaires', {
      params: { page: 1, page_size: 5 }
    })
    if (response.code === 0) {
      recentQuestionnaires.value = response.data
    }
  } catch (error) {
    console.error('获取最近问卷失败', error)
  }
}

function createQuestionnaire() {
  router.push('/questionnaires/create')
}

function editQuestionnaire(id: number) {
  router.push(`/questionnaires/${id}/edit`)
}

function goToQuestionnaires() {
  tabsStore.addTab({
    path: '/questionnaires',
    title: '问卷管理',
    name: 'QuestionnaireList'
  })
  router.push('/questionnaires')
}

function goToCategories() {
  tabsStore.addTab({
    path: '/categories',
    title: '分类管理',
    name: 'CategoryManagement'
  })
  router.push('/categories')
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
  return new Date(date).toLocaleString('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>

<style scoped>
/* 飞书风格仪表盘 */
.dashboard-content {
  max-width: 1200px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  border-radius: 8px;
  padding: 24px;
}

.stat-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-value {
  font-size: 28px;
  font-weight: 600;
  color: #171a1d;
}

.stat-label {
  font-size: 14px;
  color: #5e6c84;
  margin-top: 4px;
}

.content-grid {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 20px;
}

.empty-state {
  padding: 40px;
  text-align: center;
}

.questionnaire-list {
  padding: 8px;
}

.questionnaire-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.questionnaire-item:hover {
  background: #e8f0fe;
}

.questionnaire-info {
  flex: 1;
}

.questionnaire-title {
  color: #171a1d;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 8px;
}

.questionnaire-meta {
  display: flex;
  align-items: center;
  gap: 12px;
}

.meta-text {
  font-size: 12px;
  color: #8a92a5;
}

.arrow-icon {
  color: #8a92a5;
}

.quick-actions {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.action-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  border: 1px solid transparent;
}

.action-item:hover {
  border-color: #0066ff;
  background: #e8f0fe;
}

.action-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  background: #e8f0fe;
  color: #0066ff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-text {
  color: #171a1d;
  font-size: 14px;
  font-weight: 500;
}

@media (max-width: 1024px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .content-grid {
    grid-template-columns: 1fr;
  }
}

/* 响应式 - 移动端 */
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  .stat-card {
    padding: 16px;
  }
  
  .stat-icon {
    width: 44px;
    height: 44px;
  }
  
  .stat-value {
    font-size: 24px;
  }
  
  .content-grid {
    grid-template-columns: 1fr;
  }
  
  .quick-actions {
    flex-direction: row;
    flex-wrap: wrap;
  }
  
  .action-item {
    flex: 1 1 calc(50% - 8px);
    min-width: 140px;
    padding: 12px;
  }
  
  .action-icon {
    width: 36px;
    height: 36px;
  }
}
</style>
