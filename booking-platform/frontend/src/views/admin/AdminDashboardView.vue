<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Users, Store, CalendarCheck, TrendingUp, ShieldAlert, BadgeCheck } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { adminApi } from '@/services/api'
import { useFormat } from '@/composables/useFormat'
import type { AdminStats } from '@/types'

const { price } = useFormat()
const stats = ref<AdminStats | null>(null)
const loading = ref(true)

onMounted(async () => {
  try {
    stats.value = await adminApi.stats()
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DashboardLayout title="Panel administratora" subtitle="Statystyki i zarządzanie całą platformą.">
    <LoadingSpinner v-if="loading" />
    <template v-else-if="stats">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div class="card p-5"><div class="flex items-center justify-between"><p class="text-xs uppercase text-ink-400">Użytkownicy</p><Users :size="18" class="text-gold-500" /></div><p class="mt-2 font-display text-3xl font-bold">{{ stats.users }}</p></div>
        <div class="card p-5"><div class="flex items-center justify-between"><p class="text-xs uppercase text-ink-400">Salony</p><Store :size="18" class="text-gold-500" /></div><p class="mt-2 font-display text-3xl font-bold">{{ stats.salons }}</p></div>
        <div class="card p-5"><div class="flex items-center justify-between"><p class="text-xs uppercase text-ink-400">Rezerwacje</p><CalendarCheck :size="18" class="text-gold-500" /></div><p class="mt-2 font-display text-3xl font-bold">{{ stats.bookings }}</p></div>
        <div class="card p-5"><div class="flex items-center justify-between"><p class="text-xs uppercase text-ink-400">Przychód</p><TrendingUp :size="18" class="text-emerald-500" /></div><p class="mt-2 font-display text-3xl font-bold">{{ price(stats.revenue) }}</p></div>
        <div class="card p-5"><div class="flex items-center justify-between"><p class="text-xs uppercase text-ink-400">Zablokowani</p><ShieldAlert :size="18" class="text-rose-500" /></div><p class="mt-2 font-display text-3xl font-bold">{{ stats.blocked_users }}</p></div>
        <div class="card p-5"><div class="flex items-center justify-between"><p class="text-xs uppercase text-ink-400">Do weryfikacji</p><BadgeCheck :size="18" class="text-amber-500" /></div><p class="mt-2 font-display text-3xl font-bold">{{ stats.pending_verification }}</p></div>
      </div>
    </template>
  </DashboardLayout>
</template>
