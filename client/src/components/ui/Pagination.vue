<script setup lang="ts">
import { cn } from '@/utils/cn'

interface Props {
  current: number
  total: number
  pageSize?: number
}

const props = withDefaults(defineProps<Props>(), {
  pageSize: 10,
})

const emit = defineEmits<{
  'update:current': [page: number]
  change: [page: number]
}>()

const totalPages = Math.ceil(props.total / props.pageSize)

const goToPage = (page: number) => {
  if (page < 1 || page > totalPages) return
  emit('update:current', page)
  emit('change', page)
}

const prevPage = () => {
  if (props.current > 1) {
    goToPage(props.current - 1)
  }
}

const nextPage = () => {
  if (props.current < totalPages) {
    goToPage(props.current + 1)
  }
}

const getPages = () => {
  const pages: (number | string)[] = []
  const maxVisible = 5
  
  if (totalPages <= maxVisible) {
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i)
    }
  } else {
    if (props.current <= 3) {
      for (let i = 1; i <= 4; i++) pages.push(i)
      pages.push('...')
      pages.push(totalPages)
    } else if (props.current >= totalPages - 2) {
      pages.push(1)
      pages.push('...')
      for (let i = totalPages - 3; i <= totalPages; i++) pages.push(i)
    } else {
      pages.push(1)
      pages.push('...')
      for (let i = props.current - 1; i <= props.current + 1; i++) pages.push(i)
      pages.push('...')
      pages.push(totalPages)
    }
  }
  
  return pages
}
</script>

<template>
  <div v-if="totalPages > 1" :class="cn('flex items-center justify-center gap-1', $attrs.class as string)">
    <!-- Prev button -->
    <button
      type="button"
      :class="cn(
        'inline-flex h-8 w-8 items-center justify-center rounded border border-border bg-card text-sm transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed',
        current === 1 && 'opacity-50 cursor-not-allowed'
      )"
      :disabled="current === 1"
      @click="prevPage"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m15 18-6-6 6-6"/>
      </svg>
    </button>
    
    <!-- Page numbers -->
    <button
      v-for="page in getPages()"
      :key="page"
      type="button"
      :class="cn(
        'inline-flex h-8 min-w-[32px] items-center justify-center rounded border text-sm transition-colors',
        page === current 
          ? 'bg-primary text-primary-foreground border-primary hover:bg-primary-hover'
          : page === '...'
            ? 'border-transparent bg-transparent cursor-default'
            : 'border-border bg-card hover:bg-secondary hover:text-foreground'
      )"
      :disabled="page === '...'"
      @click="typeof page === 'number' && goToPage(page)"
    >
      {{ page }}
    </button>
    
    <!-- Next button -->
    <button
      type="button"
      :class="cn(
        'inline-flex h-8 w-8 items-center justify-center rounded border border-border bg-card text-sm transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50 disabled:cursor-not-allowed',
        current === totalPages && 'opacity-50 cursor-not-allowed'
      )"
      :disabled="current === totalPages"
      @click="nextPage"
    >
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m9 18 6-6-6-6"/>
      </svg>
    </button>
  </div>
</template>
