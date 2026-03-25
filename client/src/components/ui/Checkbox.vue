<script setup lang="ts">
import { cn } from '@/utils/cn'

interface Props {
  modelValue?: boolean
  disabled?: boolean
  label?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: false,
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const toggle = () => {
  if (!props.disabled) {
    emit('update:modelValue', !props.modelValue)
  }
}
</script>

<template>
  <label :class="cn('flex items-center gap-2 cursor-pointer', disabled && 'cursor-not-allowed opacity-50')">
    <div
      :class="cn(
        'h-4 w-4 rounded border border-input flex items-center justify-center transition-colors',
        modelValue && 'bg-primary border-primary'
      )"
      @click="toggle"
    >
      <svg 
        v-if="modelValue" 
        xmlns="http://www.w3.org/2000/svg" 
        class="h-3 w-3 text-white" 
        viewBox="0 0 24 24" 
        fill="none" 
        stroke="currentColor" 
        stroke-width="3" 
        stroke-linecap="round" 
        stroke-linejoin="round"
      >
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </div>
    <span v-if="label" class="text-sm">{{ label }}</span>
  </label>
</template>
