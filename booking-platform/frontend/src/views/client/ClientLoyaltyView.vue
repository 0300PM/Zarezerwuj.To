<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Gift, Star } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { clientApi } from '@/services/api'
import type { Loyalty } from '@/types'

const data = ref<Loyalty | null>(null)
const loading = ref(true)

onMounted(async () => {
  try {
    data.value = await clientApi.loyalty()
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DashboardLayout title="Program lojalnościowy" subtitle="Zbieraj punkty za każdą wizytę i wymieniaj je na nagrody.">
    <LoadingSpinner v-if="loading" />
    <template v-else-if="data">
      <div class="grid gap-4 sm:grid-cols-3">
        <div class="card p-6">
          <p class="text-xs uppercase tracking-wide text-ink-400">Punkty</p>
          <p class="mt-1 font-display text-3xl font-bold text-gold-700">{{ data.points }}</p>
        </div>
        <div class="card p-6">
          <p class="text-xs uppercase tracking-wide text-ink-400">Poziom</p>
          <p class="mt-1 flex items-center gap-2 font-display text-3xl font-bold"><Star :size="24" class="fill-gold-400 text-gold-400" /> {{ data.tier }}</p>
        </div>
        <div class="card p-6">
          <p class="text-xs uppercase tracking-wide text-ink-400">Wizyty</p>
          <p class="mt-1 font-display text-3xl font-bold">{{ data.visits_count }}</p>
        </div>
      </div>

      <div class="card mt-6 p-6">
        <h2 class="font-display text-lg font-bold">Historia punktów</h2>
        <div v-if="data.history?.length" class="mt-4 divide-y divide-ink-100">
          <div v-for="(h, i) in data.history" :key="i" class="flex items-center justify-between py-3 text-sm">
            <span class="text-ink-600">{{ h.reason }}</span>
            <span class="font-semibold" :class="h.points >= 0 ? 'text-emerald-600' : 'text-rose-600'">{{ h.points > 0 ? '+' : '' }}{{ h.points }}</span>
          </div>
        </div>
        <p v-else class="mt-3 text-sm text-ink-500">Brak historii punktów.</p>
      </div>
    </template>
  </DashboardLayout>
</template>
