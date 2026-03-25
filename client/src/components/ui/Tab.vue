<script setup lang="ts">
import { cn } from '@/utils/cn'

interface Props {
  value: string
  label: string
}

const props = defineProps<Props>()

const activeTab = defineModel<string>('activeTab', { default: '' })
</script>

<template>
  <div v-show="activeTab === value" :class="cn('mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2', $attrs.class as string)">
    <slot />
  </div>
</template>
