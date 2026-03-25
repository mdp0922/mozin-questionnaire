<script setup lang="ts">
import { cn } from '@/utils/cn'
</script>

<template>
  <h2 :class="cn('text-lg font-semibold leading-none tracking-tight text-foreground', $attrs.class as string)">
    <slot />
  </h2>
</template>
