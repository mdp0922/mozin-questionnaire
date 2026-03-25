<script setup lang="ts">
import { cn } from '@/utils/cn'
</script>

<template>
  <div :class="cn('flex flex-col space-y-1.5 p-6 border-b border-border', $attrs.class as string)">
    <slot />
  </div>
</template>
