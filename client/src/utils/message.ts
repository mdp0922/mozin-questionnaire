import { ref } from 'vue'

export interface MessageOptions {
  message: string
  type?: 'success' | 'warning' | 'info' | 'error'
  duration?: number
}

// Custom message implementation
const messages = ref<any[]>([])
let id = 0

export const Message = {
  messages,
  success(msg: string, duration?: number) {
    return this.show({ message: msg, type: 'success', duration })
  },
  error(msg: string, duration?: number) {
    return this.show({ message: msg, type: 'error', duration })
  },
  warning(msg: string, duration?: number) {
    return this.show({ message: msg, type: 'warning', duration })
  },
  info(msg: string, duration?: number) {
    return this.show({ message: msg, type: 'info', duration })
  },
  show(options: MessageOptions) {
    const _id = id++
    messages.value.push({ ...options, id: _id })
    setTimeout(() => {
      messages.value = messages.value.filter((m) => m.id !== _id)
    }, options.duration || 3000)
    return _id
  },
}

export function useMessage() {
  return Message
}
