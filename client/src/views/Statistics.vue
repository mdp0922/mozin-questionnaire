<template>
  <div class="statistics">
    <div class="page-header">
      <div class="flex items-center gap-4">
        <Button variant="outline" @click="goBack">
          <component :is="ArrowLeft" :size="16" class="mr-1" />
          返回
        </Button>
        <h2>{{ questionnaire?.title }} - 数据统计</h2>
      </div>
      <Button variant="outline" @click="exportPdf">
        导出 PDF
      </Button>
    </div>
    
    <div class="stats-grid">
      <Card class="stat-card">
        <CardContent class="text-center py-6">
          <div class="stat-value">{{ stats.total_responses }}</div>
          <div class="stat-label">总答卷数</div>
        </CardContent>
      </Card>
      <Card class="stat-card">
        <CardContent class="text-center py-6">
          <div class="stat-value">{{ stats.valid_responses }}</div>
          <div class="stat-label">有效答卷</div>
        </CardContent>
      </Card>
      <Card class="stat-card">
        <CardContent class="text-center py-6">
          <div class="stat-value">{{ stats.completion_rate }}%</div>
          <div class="stat-label">完成率</div>
        </CardContent>
      </Card>
      <Card class="stat-card">
        <CardContent class="text-center py-6">
          <div class="stat-value">{{ formatDuration(stats.avg_duration) }}</div>
          <div class="stat-label">平均时长</div>
        </CardContent>
      </Card>
    </div>
    
    <div class="grid grid-cols-2 gap-4 mt-4">
      <Card>
        <CardHeader>
          <CardTitle>提交趋势</CardTitle>
        </CardHeader>
        <CardContent>
          <v-chart :option="timeTrendOption" autoresize style="height: 300px" />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>设备分布</CardTitle>
        </CardHeader>
        <CardContent>
          <v-chart :option="deviceOption" autoresize style="height: 300px" />
        </CardContent>
      </Card>
    </div>
    
    <Card class="mt-4">
      <CardHeader class="flex flex-row items-center justify-between">
        <CardTitle>题目统计</CardTitle>
        <div 
          :title="selectableQuestions.length < 2 ? '⚠️ 无法交叉分析：您的问卷中目前缺少足够的选择题。交叉分析需要至少包含 2 道【单选题】或【多选题】。' : ''"
        >
          <Button 
            size="sm" 
            @click="showCrossAnalysis = true"
            :disabled="selectableQuestions.length < 2"
          >
            交叉分析
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div class="mb-4 text-sm text-muted-foreground bg-slate-50 p-3 rounded-md">
          <p><strong>💡 提示：</strong>您可以选择下方下拉框查看单题统计。如需探究两个题目选项之间的关联（如“性别”与“满意度”的关系），请点击右上角的【交叉分析】按钮。</p>
        </div>
        <Select
          v-model="selectedQuestion"
          :options="questionOptions"
          placeholder="选择要查看统计结果的题目"
          class="mt-4"
          @update:modelValue="fetchQuestionStats"
        />
        
        <div v-if="questionStats" class="mt-4">
          <!-- Single/Multiple choice chart -->
          <div v-if="['single', 'multiple'].includes(questionStats.question_type)">
            <v-chart :option="choiceChartOption" autoresize style="height: 350px" />
            
            <Table class="mt-4">
              <TableHeader>
                <TableRow>
                  <TableHead>选项</TableHead>
                  <TableHead>数量</TableHead>
                  <TableHead>占比</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="item in questionStats.statistics.distribution" :key="item.option">
                  <TableCell>{{ item.option }}</TableCell>
                  <TableCell>{{ item.count }}</TableCell>
                  <TableCell>{{ item.percentage }}%</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          
          <!-- Scale / Rating / Slider chart -->
          <div v-else-if="['scale', 'rating', 'slider'].includes(questionStats.question_type)">
            <div class="grid grid-cols-4 gap-4">
              <Card>
                <CardContent class="text-center py-6">
                  <div class="text-2xl font-bold text-primary">{{ questionStats.statistics.average }}</div>
                  <div class="text-sm text-muted-foreground mt-2">平均值</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent class="text-center py-6">
                  <div class="text-2xl font-bold text-primary">{{ questionStats.statistics.median }}</div>
                  <div class="text-sm text-muted-foreground mt-2">中位数</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent class="text-center py-6">
                  <div class="text-2xl font-bold text-primary">{{ questionStats.statistics.min }}</div>
                  <div class="text-sm text-muted-foreground mt-2">最小值</div>
                </CardContent>
              </Card>
              <Card>
                <CardContent class="text-center py-6">
                  <div class="text-2xl font-bold text-primary">{{ questionStats.statistics.max }}</div>
                  <div class="text-sm text-muted-foreground mt-2">最大值</div>
                </CardContent>
              </Card>
            </div>
            
            <v-chart :option="scaleChartOption" autoresize style="height: 300px; margin-top: 20px" />
          </div>
          
          <!-- Text samples -->
          <div v-else-if="questionStats.question_type === 'text'">
            <Empty v-if="!questionStats.statistics.samples?.length" description="暂无文本答案" />
            <div v-else>
              <h4 class="font-medium mb-2">示例回答</h4>
              <ul class="space-y-1">
                <li v-for="(sample, idx) in questionStats.statistics.samples" :key="idx" class="text-sm">
                  {{ sample }}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
    
    <!-- 交叉分析对话框 -->
    <Dialog v-model:open="showCrossAnalysis">
      <DialogHeader>
        <DialogTitle>交叉分析 (双变量分析)</DialogTitle>
      </DialogHeader>
      <DialogContent class="max-w-3xl">
        <div class="mb-4 text-sm text-muted-foreground bg-blue-50 p-3 rounded-md text-blue-800">
          <p>交叉分析用于研究两个变量（题目）之间的关系。通常，X轴作为自变量（如：部门、性别、年龄），Y轴作为因变量（如：满意度、选择偏好）。系统会统计出不同X选项下，Y选项的选择频次分布。</p>
          <p class="mt-1 text-xs text-blue-600">*注：目前仅支持单选题和多选题之间的交叉分析。</p>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <FormItem>
            <Label>X轴 (自变量，如分类维度)</Label>
            <Select v-model="crossX" :options="selectableQuestionOptions" placeholder="请选择作为X轴的题目" />
          </FormItem>
          <FormItem>
            <Label>Y轴 (因变量，如考察目标)</Label>
            <Select v-model="crossY" :options="selectableQuestionOptions" placeholder="请选择作为Y轴的题目" />
          </FormItem>
        </div>
        
        <Button 
          class="w-full mt-4" 
          @click="fetchCrossAnalysis"
          :disabled="!crossX || !crossY"
        >
          开始生成分析报表
        </Button>
        
        <div v-if="crossData" class="mt-6">
          <h4 class="font-medium text-center mb-4 text-lg">{{ crossData.dimension_x.title }} × {{ crossData.dimension_y.title }} 交叉分析图</h4>
          <v-chart :option="crossChartOption" autoresize style="height: 400px" />
          
          <Table class="mt-4">
            <TableHeader>
              <TableRow>
                <TableHead>{{ crossData.dimension_x?.title || 'X轴' }}</TableHead>
                <TableHead>{{ crossData.dimension_y?.title || 'Y轴' }}</TableHead>
                <TableHead>选择人次</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="item in crossMatrixData" :key="`${item.x}-${item.y}`">
                <TableCell class="font-medium">{{ item.x }}</TableCell>
                <TableCell>{{ item.y }}</TableCell>
                <TableCell>{{ item.count }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { PieChart, BarChart, LineChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent, GridComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import api from '../utils/api'
import { ArrowLeft } from 'lucide-vue-next'
import Card from '@/components/ui/Card.vue'
import CardHeader from '@/components/ui/CardHeader.vue'
import CardTitle from '@/components/ui/CardTitle.vue'
import CardContent from '@/components/ui/CardContent.vue'
import Button from '@/components/ui/Button.vue'
import Select from '@/components/ui/Select.vue'
import Table from '@/components/ui/Table.vue'
import TableHeader from '@/components/ui/TableHeader.vue'
import TableBody from '@/components/ui/TableBody.vue'
import TableRow from '@/components/ui/TableRow.vue'
import TableHead from '@/components/ui/TableHead.vue'
import TableCell from '@/components/ui/TableCell.vue'
import Dialog from '@/components/ui/Dialog.vue'
import DialogHeader from '@/components/ui/DialogHeader.vue'
import DialogTitle from '@/components/ui/DialogTitle.vue'
import DialogContent from '@/components/ui/DialogContent.vue'
import FormItem from '@/components/ui/FormItem.vue'
import Label from '@/components/ui/Label.vue'
import Empty from '@/components/ui/Empty.vue'

use([CanvasRenderer, PieChart, BarChart, LineChart, TitleComponent, TooltipComponent, LegendComponent, GridComponent])

const route = useRoute()
const router = useRouter()

const questionnaire = ref<any>(null)
const questions = ref<any[]>([])
const selectedQuestion = ref<number>()

// Cross analysis state
const showCrossAnalysis = ref(false)
const crossX = ref<number>()
const crossY = ref<number>()
const crossData = ref<any>(null)

const questionOptions = computed(() => 
  questions.value.map(q => ({ label: `Q${q.sort_order}: ${q.title}`, value: q.id }))
)

// Selectable questions for cross analysis (only single/multiple choice)
const selectableQuestions = computed(() => {
  if (!questions.value || !Array.isArray(questions.value)) return []
  return questions.value.filter(q => ['single', 'multiple'].includes(q.type))
})

const selectableQuestionOptions = computed(() => 
  selectableQuestions.value.map(q => ({ label: `Q${q.sort_order}: ${q.title}`, value: q.id }))
)

// Cross analysis matrix data
const crossMatrixData = computed(() => {
  if (!crossData.value?.matrix) return []
  return crossData.value.matrix.map((item: any) => ({
    x: item.x,
    y: item.y,
    count: item.count
  }))
})

// Cross analysis chart option
const crossChartOption = computed(() => {
  if (!crossData.value) return {}
  
  const xLabels = crossData.value.x_labels || []
  const yLabels = crossData.value.y_labels || []
  
  // Build series for each Y label
  const series = yLabels.map((yLabel: string) => {
    const data = xLabels.map((xLabel: string) => {
      const item = crossData.value.matrix.find((m: any) => m.x === xLabel && m.y === yLabel)
      return item?.count || 0
    })
    
    return {
      name: yLabel,
      type: 'bar',
      data
    }
  })
  
  return {
    tooltip: { trigger: 'axis' },
    legend: { type: 'scroll', bottom: 0 },
    xAxis: { 
      type: 'category', 
      data: xLabels,
      axisLabel: { rotate: xLabels.length > 5 ? 45 : 0 }
    },
    yAxis: { type: 'value' },
    series,
    grid: { bottom: 80 }
  }
})

const stats = reactive({
  total_responses: 0,
  valid_responses: 0,
  invalid_responses: 0,
  completion_rate: 0,
  avg_duration: 0,
  device_distribution: {} as Record<string, number>,
  time_trend: [] as any[]
})

const questionStats = ref<any>(null)

const timeTrendOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  xAxis: { 
    type: 'category', 
    data: stats.time_trend.map((t: any) => t.date) 
  },
  yAxis: { type: 'value' },
  series: [{
    data: stats.time_trend.map((t: any) => t.count),
    type: 'line',
    smooth: true
  }]
}))

const deviceOption = computed(() => ({
  tooltip: { trigger: 'item' },
  legend: { orient: 'vertical', left: 'left' },
  series: [{
    type: 'pie',
    radius: '50%',
    data: Object.entries(stats.device_distribution).map(([name, value]) => ({ name, value })),
    emphasis: {
      itemStyle: {
        shadowBlur: 10,
        shadowOffsetX: 0,
        shadowColor: 'rgba(0, 0, 0, 0.5)'
      }
    }
  }]
}))

const choiceChartOption = computed(() => ({
  tooltip: { trigger: 'item' },
  xAxis: { type: 'category', data: questionStats.value?.statistics?.distribution?.map((d: any) => d.option) || [] },
  yAxis: { type: 'value' },
  series: [{
    data: questionStats.value?.statistics?.distribution?.map((d: any) => d.count) || [],
    type: 'bar',
    itemStyle: { color: '#409eff' }
  }]
}))

const scaleChartOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  xAxis: { 
    type: 'category', 
    data: questionStats.value?.statistics?.distribution?.map((d: any) => d.value.toString()) || [] 
  },
  yAxis: { type: 'value' },
  series: [{
    data: questionStats.value?.statistics?.distribution?.map((d: any) => d.count) || [],
    type: 'bar',
    itemStyle: { color: '#67c23a' }
  }]
}))

onMounted(async () => {
  const id = Number(route.params.id)
  await Promise.all([fetchQuestionnaire(id), fetchStatistics(id)])
})

async function fetchQuestionnaire(id: number) {
  try {
    const response = await api.get(`/questionnaires/${id}`)
    if (response.code === 0) {
      questionnaire.value = response.data
      questions.value = response.data.questions || []
    }
  } catch (error) {
    console.error(error)
  }
}

async function fetchStatistics(id: number) {
  try {
    const response = await api.get(`/statistics/questionnaire/${id}`)
    if (response.code === 0) {
      Object.assign(stats, response.data)
    }
  } catch (error) {
    console.error(error)
  }
}

async function fetchQuestionStats() {
  if (!selectedQuestion.value) return
  
  try {
    const response = await api.get(`/statistics/questionnaire/${route.params.id}/question/${selectedQuestion.value}`)
    if (response.code === 0) {
      questionStats.value = response.data
    }
  } catch (error) {
    console.error(error)
  }
}

async function fetchCrossAnalysis() {
  if (!crossX.value || !crossY.value) return
  
  try {
    const response = await api.get(`/statistics/questionnaire/${route.params.id}/cross-analysis`, {
      params: {
        dimension_x: crossX.value,
        dimension_y: crossY.value
      }
    })
    if (response.code === 0) {
      crossData.value = response.data
    }
  } catch (error) {
    console.error(error)
  }
}

function formatDuration(seconds: number) {
  if (!seconds) return '0秒'
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return mins > 0 ? `${mins}分${secs}秒` : `${secs}秒`
}

function goBack() {
  router.push('/questionnaires')
}

function exportPdf() {
  window.print()
}
</script>

<style scoped>
.statistics {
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

.stat-card {
  text-align: center;
}

.stat-value {
  font-size: 32px;
  font-weight: 600;
  color: #0066ff;
}

.stat-label {
  font-size: 14px;
  color: #8a92a5;
  margin-top: 8px;
}

.text-primary {
  color: #0066ff;
}

.grid {
  display: grid;
}

.grid-cols-2 {
  grid-template-columns: repeat(2, 1fr);
}

.grid-cols-4 {
  grid-template-columns: repeat(4, 1fr);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.gap-4 {
  gap: 1rem;
}

.mt-4 {
  margin-top: 1rem;
}

.mb-2 {
  margin-bottom: 0.5rem;
}

.mb-4 {
  margin-bottom: 1rem;
}

.space-y-1 > * + * {
  margin-top: 0.25rem;
}

.text-center {
  text-align: center;
}

.text-2xl {
  font-size: 1.5rem;
}

.font-bold {
  font-weight: 700;
}

.font-medium {
  font-weight: 500;
}

.text-sm {
  font-size: 0.875rem;
}

.text-muted-foreground {
  color: #8a92a5;
}

.w-full {
  width: 100%;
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
  
  .grid-cols-2,
  .grid-cols-4 {
    grid-template-columns: 1fr;
  }
}
</style>
