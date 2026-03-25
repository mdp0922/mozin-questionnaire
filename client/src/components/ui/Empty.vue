<script setup lang="ts">
import { cn } from '@/utils/cn'

interface Props {
  description?: string
}

withDefaults(defineProps<Props>(), {
  description: '暂无数据',
})
</script>

<template>
  <div :class="cn('flex flex-col items-center justify-center rounded-lg border border-dashed border-border p-8 text-center', $attrs.class as string)">
    <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 text-muted-foreground mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
      <path d="M8 7h6"/>
      <path d="M8 11h8"/>
    </svg>
    <p class="text-sm text-muted-foreground">{{ description }}</p>
    <slot />
  </div>
</template>
