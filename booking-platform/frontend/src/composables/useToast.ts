import { ref } from 'vue'

export interface Toast {
  id: number
  type: 'success' | 'error' | 'info'
  message: string
}

const toasts = ref<Toast[]>([])
let counter = 0

export function useToast() {
  function push(message: string, type: Toast['type'] = 'success', timeout = 4200) {
    const id = ++counter
    toasts.value.push({ id, type, message })
    setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }, timeout)
  }
  return {
    toasts,
    success: (m: string) => push(m, 'success'),
    error: (m: string) => push(m, 'error', 6000),
    info: (m: string) => push(m, 'info'),
    remove: (id: number) => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    },
  }
}
