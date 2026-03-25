<script setup lang="ts">
import { cn } from '@/utils/cn'

interface Props {
  value: string | number
  label?: string
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
})

const modelValue = defineModel<string | number>('modelValue', { default: '' })

const isSelected = () => modelValue.value === props.value
</script>

<template>
  <label 
    :class="cn(
      'flex items-center gap-2 cursor-pointer',
      disabled && 'cursor-not-allowed opacity-50'
    )"
  >
    <div
      :class="cn(
        'h-4 w-4 rounded-full border flex items-center justify-center transition-colors',
        isSelected() ? 'border-primary' : 'border-input'
      )"
      @click="!disabled && (modelValue = value)"
    >
      <div 
        v-if="isSelected()" 
        class="h-2 w-2 rounded-full bg-primary" 
      />
    </div>
    <span v-if="label" class="text-sm">{{ label }}</span>
  </label>
</template>
