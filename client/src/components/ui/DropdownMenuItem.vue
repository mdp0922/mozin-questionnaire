<script setup lang="ts">
import { cn } from '@/utils/cn'

interface Props {
  disabled?: boolean
  destructive?: boolean
}

withDefaults(defineProps<Props>(), {
  disabled: false,
  destructive: false,
})

const emit = defineEmits<{
  select: []
}>()

const handleClick = () => {
  emit('select')
}
</script>

<template>
  <button
    type="button"
    :disabled="disabled"
    :class="cn(
      'relative flex w-full cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-primary-subtle data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      destructive ? 'text-destructive hover:bg-destructive/10' : 'hover:bg-primary-subtle hover:text-primary',
      $attrs.class as string
    )"
    @click="handleClick"
  >
    <slot />
  </button>
</template>
