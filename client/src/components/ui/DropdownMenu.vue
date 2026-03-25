<script setup lang="ts">
import { ref } from 'vue'
import { cn } from '@/utils/cn'

interface Props {
  align?: 'start' | 'center' | 'end'
}

withDefaults(defineProps<Props>(), {
  align: 'end',
})

const isOpen = ref(false)

const toggle = () => {
  isOpen.value = !isOpen.value
}

defineExpose({ toggle, close: () => isOpen.value = false })
</script>

<template>
  <div class="relative inline-block">
    <slot name="trigger" :toggle="toggle" />
    
    <Transition name="dropdown">
      <div 
        v-if="isOpen" 
        :class="cn(
          'absolute z-50 min-w-[8rem] overflow-hidden rounded-md border border-border bg-card p-1 shadow-md mt-1',
          align === 'start' ? 'left-0' : align === 'center' ? 'left-1/2 -translate-x-1/2' : 'right-0'
        )"
      >
        <slot :close="() => isOpen = false" />
      </div>
    </Transition>
    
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
