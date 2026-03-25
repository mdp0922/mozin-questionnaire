<script setup lang="ts">
import { cn } from '@/utils/cn'
</script>

<template>
  <tr :class="cn('border-b border-border transition-colors hover:bg-primary-subtle/50 data-[state=selected]:bg-primary-subtle', $attrs.class as string)">
    <slot />
  </tr>
</template>
