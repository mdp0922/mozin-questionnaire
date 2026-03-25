<script setup lang="ts">
import { cn } from '@/utils/cn'
import { ref, watch } from 'vue'

interface Option {
  label: string
  value: string | number
}

interface Props {
  modelValue?: string | number
  options?: Option[]
  placeholder?: string
  disabled?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  options: () => [],
  placeholder: '请选择',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
}>()

const isOpen = ref(false)

const selectedLabel = ref('')

watch(() => props.modelValue, (val) => {
  const option = props.options.find(o => o.value === val)
  selectedLabel.value = option?.label || ''
}, { immediate: true })

const select = (value: string | number) => {
  emit('update:modelValue', value)
  isOpen.value = false
}
</script>

<template>
  <div class="relative">
    <button
      type="button"
      :disabled="disabled"
      :class="cn(
        'flex h-9 w-full items-center justify-between rounded-md border border-input bg-secondary px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50',
        $attrs.class as string
      )"
      @click="isOpen = !isOpen"
    >
      <span class="truncate">{{ selectedLabel || placeholder }}</span>
      <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m6 9 6 6 6-6"/>
      </svg>
    </button>
    
    <Transition name="dropdown">
      <div 
        v-if="isOpen" 
        class="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border border-border bg-card p-1 shadow-md"
      >
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          :class="cn(
            'relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 px-2 text-sm outline-none transition-colors hover:bg-primary-subtle hover:text-primary',
            option.value === modelValue && 'bg-primary-subtle text-primary'
          )"
          @click="select(option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </Transition>
    
    <!-- Click outside to close -->
    <div 
      v-if="isOpen" 
      class="fixed inset-0 z-40" 
      @click="isOpen = false"
    />
  </div>
</template>

<style scoped>
.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
