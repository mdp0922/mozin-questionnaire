<script setup lang="ts">
import { ref, watch } from 'vue'
import { cn } from '@/utils/cn'

interface Props {
  modelValue?: string
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
})

const activeTab = ref(props.modelValue)

watch(() => props.modelValue, (val) => {
  activeTab.value = val
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const tabs = ref<{ value: string; label: string }[]>([])

const registerTab = (tab: { value: string; label: string }) => {
  const exists = tabs.value.find(t => t.value === tab.value)
  if (!exists) {
    tabs.value.push(tab)
  }
}

const selectTab = (value: string) => {
  activeTab.value = value
  emit('update:modelValue', value)
}

defineExpose({ registerTab })
</script>

<template>
  <div :class="cn('w-full', $attrs.class as string)">
    <div class="inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground">
      <button
        v-for="tab in tabs"
        :key="tab.value"
        type="button"
        :class="cn(
          'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
          activeTab === tab.value 
            ? 'bg-card text-foreground shadow' 
            : 'hover:bg-secondary hover:text-foreground'
        )"
        @click="selectTab(tab.value)"
      >
        {{ tab.label }}
      </button>
    </div>
    <slot :activeTab="activeTab" />
  </div>
</template>
