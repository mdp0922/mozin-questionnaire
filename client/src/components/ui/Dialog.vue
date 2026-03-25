<script setup lang="ts">

interface Props {
  open?: boolean
  onClose?: () => void
}

const props = withDefaults(defineProps<Props>(), {
  open: false,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const close = () => {
  emit('update:open', false)
  props.onClose?.()
}
</script>

<template>
  <Teleport to="body">
    <Transition name="dialog">
      <div v-if="open" class="fixed inset-0 z-50">
        <!-- Overlay -->
        <div 
          class="fixed inset-0 bg-black/50 backdrop-blur-sm" 
          @click="close"
        />
        
        <!-- Content -->
        <div class="fixed left-[50%] top-[50%] z-[60] flex w-full max-w-lg translate-x-[-50%] translate-y-[-50%] flex-col rounded-lg bg-white p-6 shadow-lg duration-200 dialog-container max-h-[90vh]">
          <button 
            @click="close"
            class="absolute right-6 top-6 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground z-[70]"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-5 w-5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            <span class="sr-only">Close</span>
          </button>
          <!-- Content wrapper with flex layout to properly stretch children -->
          <div class="flex flex-col flex-1 mt-2">
            <slot />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.dialog-enter-active,
.dialog-leave-active {
  transition: opacity 0.2s ease;
}

.dialog-enter-from,
.dialog-leave-to {
  opacity: 0;
}

.dialog-enter-active .fixed:last-child,
.dialog-leave-active .fixed:last-child {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

.dialog-enter-from .fixed:last-child,
.dialog-leave-to .fixed:last-child {
  transform: translate(-50%, -48%) scale(0.96);
  opacity: 0;
}
</style>
