<script setup lang="ts">
import { cn } from '@/utils/cn'

interface Props {
  modelValue?: string | number
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
}>()

const select = (value: string | number) => {
  if (!props.disabled) {
    emit('update:modelValue', value)
  }
}

defineExpose({ select })
</script>

<template>
  <div :class="cn('space-y-2', $attrs.class as string)">
    <slot :select="select" :modelValue="modelValue" />
  </div>
</template>
