<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { bookingApi, salonApi } from '@/services/api'
import { useFormat } from '@/composables/useFormat'
import type { Booking } from '@/types'

const { price, formatDate } = useFormat()
const bookings = ref<Booking[]>([])
const loading = ref(true)
const query = ref('')

const clients = computed(() => {
  const map = new Map<string, { name: string; phone?: string | null; email?: string | null; visits: number; spent: number; last: string }>()
  bookings.value.forEach((b) => {
    const key = b.client_phone || b.client_name
    if (!map.has(key)) map.set(key, { name: b.client_name, phone: b.client_phone, email: b.client_email, visits: 0, spent: 0, last: b.start_at })
    const c = map.get(key)!
    c.visits += 1
    if (b.status === 'completed') c.spent += b.price
    if (+new Date(b.start_at) > +new Date(c.last)) c.last = b.start_at
  })
  return [...map.values()].filter((c) => c.name.toLowerCase().includes(query.value.toLowerCase())).sort((a, b) => b.visits - a.visits)
})

onMounted(async () => {
  try {
    const salons = await salonApi.mine()
    if (salons[0]) bookings.value = await bookingApi.salon(salons[0].id, { limit: 500 })
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DashboardLayout title="Klienci" subtitle="Baza klientów i ich historia wizyt.">
    <input v-model="query" class="input mb-4 max-w-sm" placeholder="Szukaj po nazwisku lub telefonie…" />
    <LoadingSpinner v-if="loading" />
    <div v-else-if="clients.length" class="card overflow-x-auto">
      <table class="w-full min-w-[680px] text-sm">
        <thead class="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
          <tr><th class="px-5 py-3">Klient</th><th class="px-5 py-3">Telefon</th><th class="px-5 py-3">Wizyty</th><th class="px-5 py-3">Wydał</th><th class="px-5 py-3">Ostatnia wizyta</th></tr>
        </thead>
        <tbody class="divide-y divide-ink-100">
          <tr v-for="c in clients" :key="c.name + c.phone">
            <td class="px-5 py-3 font-medium">{{ c.name }}</td>
            <td class="px-5 py-3 text-ink-600">{{ c.phone || '—' }}</td>
            <td class="px-5 py-3">{{ c.visits }}</td>
            <td class="px-5 py-3 font-semibold">{{ price(c.spent) }}</td>
            <td class="px-5 py-3 text-ink-600">{{ formatDate(c.last) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <EmptyState v-else title="Brak klientów" description="Klienci pojawią się po pierwszej rezerwacji." />
  </DashboardLayout>
</template>
