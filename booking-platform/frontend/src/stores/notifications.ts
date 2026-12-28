import { defineStore } from 'pinia'
import { ref } from 'vue'
import { notificationApi } from '@/services/api'
import type { AppNotification } from '@/types'

export const useNotificationStore = defineStore('notifications', () => {
  const items = ref<AppNotification[]>([])
  const unread = ref(0)
  const loading = ref(false)

  async function fetch() {
    loading.value = true
    try {
      const data = await notificationApi.list(false, 30)
      items.value = data.items
      unread.value = data.unread
    } catch {
      /* ciche niepowodzenie */
    } finally {
      loading.value = false
    }
  }

  async function markRead(id: string) {
    await notificationApi.read(id)
    const n = items.value.find((x) => x.id === id)
    if (n && !n.is_read) {
      n.is_read = true
      unread.value = Math.max(0, unread.value - 1)
    }
  }

  async function markAllRead() {
    await notificationApi.readAll()
    items.value.forEach((n) => (n.is_read = true))
    unread.value = 0
  }

  function reset() {
    items.value = []
    unread.value = 0
  }

  return { items, unread, loading, fetch, markRead, markAllRead, reset }
})
