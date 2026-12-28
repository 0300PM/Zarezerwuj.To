<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import ToastHost from '@/components/ui/ToastHost.vue'
import { useAuthStore } from '@/stores/auth'
import { tokenStore } from '@/services/http'

const auth = useAuthStore()
const router = useRouter()

function onUnauthorized() {
  auth.user = null
  tokenStore.clear()
  router.push('/login')
}

onMounted(async () => {
  if (!auth.initialized) await auth.fetchMe()
  window.addEventListener('zt:unauthorized', onUnauthorized)
})

onUnmounted(() => window.removeEventListener('zt:unauthorized', onUnauthorized))
</script>

<template>
  <RouterView />
  <ToastHost />
</template>
