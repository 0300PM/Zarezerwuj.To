<script setup lang="ts">
import { onMounted, ref } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { bookingApi } from '@/services/api'
import { BOOKING_STATUSES, useFormat } from '@/composables/useFormat'
import type { Booking } from '@/types'

const { formatDateTime, price } = useFormat()
const items = ref<Booking[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    const all = await bookingApi.my()
    items.value = all.filter((b) => !['pending', 'confirmed'].includes(b.status) || new Date(b.start_at) < new Date())
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DashboardLayout title="Historia wizyt" subtitle="Wszystkie Twoje zakończone i anulowane rezerwacje.">
    <LoadingSpinner v-if="loading" />
    <div v-else-if="items.length" class="card overflow-x-auto">
      <table class="w-full min-w-[680px] text-sm">
        <thead class="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
          <tr><th class="px-5 py-3">Usługa</th><th class="px-5 py-3">Salon</th><th class="px-5 py-3">Termin</th><th class="px-5 py-3">Cena</th><th class="px-5 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-ink-100">
          <tr v-for="b in items" :key="b.id">
            <td class="px-5 py-3 font-medium">{{ b.service_name }}</td>
            <td class="px-5 py-3 text-ink-600">{{ b.salon_name }}</td>
            <td class="px-5 py-3 text-ink-600">{{ formatDateTime(b.start_at) }}</td>
            <td class="px-5 py-3 font-semibold">{{ price(b.price) }}</td>
            <td class="px-5 py-3"><span class="badge" :class="BOOKING_STATUSES[b.status]?.cls">{{ BOOKING_STATUSES[b.status]?.label }}</span></td>
          </tr>
        </tbody>
      </table>
    </div>
    <EmptyState v-else title="Brak historii" description="Twoje zakończone wizyty pojawią się tutaj." />
  </DashboardLayout>
</template>
