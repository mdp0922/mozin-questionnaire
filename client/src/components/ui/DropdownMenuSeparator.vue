<script setup lang="ts">
import { cn } from '@/utils/cn'
</script>

<template>
  <div :class="cn('-mx-1 my-1 h-px bg-border', $attrs.class as string)" />
</template>
