<script setup lang="ts">
import { cn } from '@/utils/cn'
</script>

<template>
  <div :class="cn('space-y-2', $attrs.class as string)">
    <slot />
  </div>
</template>
