<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CalendarCheck, Clock, TrendingUp, Users, Plus, Check, X } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { bookingApi, salonApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { BOOKING_STATUSES, useFormat } from '@/composables/useFormat'
import type { Booking, BookingStats, SalonDetail } from '@/types'

const toast = useToast()
const { formatDateTime, price } = useFormat()

const salon = ref<SalonDetail | null>(null)
const stats = ref<BookingStats | null>(null)
const bookings = ref<Booking[]>([])
const loading = ref(true)
const error = ref('')

const pending = computed(() => bookings.value.filter((b) => b.status === 'pending'))
const today = computed(() => bookings.value.filter((b) => new Date(b.start_at).toDateString() === new Date().toDateString()))

async function load() {
  loading.value = true
  error.value = ''
  try {
    const salons = await salonApi.mine()
    salon.value = salons[0] ?? null
    if (salon.value) {
      const [s, b] = await Promise.all([bookingApi.stats(salon.value.id), bookingApi.salon(salon.value.id)])
      stats.value = s
      bookings.value = b
    }
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    loading.value = false
  }
}

async function confirm(b: Booking) {
  try {
    await bookingApi.confirm(b.id)
    toast.success('Rezerwacja potwierdzona.')
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}

async function reject(b: Booking) {
  try {
    await bookingApi.reject(b.id, 'Odrzucona przez salon')
    toast.success('Rezerwacja odrzucona.')
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Pulpit salonu" :subtitle="salon ? salon.name : 'Zarządzaj swoim salonem'">
    <LoadingSpinner v-if="loading" />
    <div v-else-if="error" class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">{{ error }}</div>

    <template v-else-if="salon">
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="card p-5">
          <div class="flex items-center justify-between"><p class="text-xs uppercase tracking-wide text-ink-400">Dzisiejsze wizyty</p><CalendarCheck :size="18" class="text-gold-500" /></div>
          <p class="mt-2 font-display text-3xl font-bold">{{ stats?.today_count ?? 0 }}</p>
        </div>
        <div class="card p-5">
          <div class="flex items-center justify-between"><p class="text-xs uppercase tracking-wide text-ink-400">Nadchodzące</p><Clock :size="18" class="text-gold-500" /></div>
          <p class="mt-2 font-display text-3xl font-bold">{{ stats?.upcoming_count ?? 0 }}</p>
        </div>
        <div class="card p-5">
          <div class="flex items-center justify-between"><p class="text-xs uppercase tracking-wide text-ink-400">Przychód (miesiąc)</p><TrendingUp :size="18" class="text-emerald-500" /></div>
          <p class="mt-2 font-display text-3xl font-bold">{{ price(stats?.month_revenue ?? 0) }}</p>
        </div>
        <div class="card p-5">
          <div class="flex items-center justify-between"><p class="text-xs uppercase tracking-wide text-ink-400">Klienci</p><Users :size="18" class="text-gold-500" /></div>
          <p class="mt-2 font-display text-3xl font-bold">{{ stats?.total_clients ?? 0 }}</p>
        </div>
      </div>

      <!-- OCZEKUJĄCE -->
      <section v-if="pending.length" class="mt-8">
        <h2 class="font-display text-xl font-bold">Rezerwacje do potwierdzenia</h2>
        <div class="mt-4 space-y-3">
          <div v-for="b in pending" :key="b.id" class="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p class="font-semibold">{{ b.client_name }} · {{ b.service_name }}</p>
              <p class="text-sm text-ink-500">{{ formatDateTime(b.start_at) }} · {{ b.employee_name }}</p>
            </div>
            <div class="flex gap-2">
              <BaseButton variant="gold" size="sm" @click="confirm(b)"><Check :size="14" /> Potwierdź</BaseButton>
              <BaseButton variant="outline" size="sm" @click="reject(b)"><X :size="14" /> Odrzuć</BaseButton>
            </div>
          </div>
        </div>
      </section>

      <!-- DZISIAJ -->
      <section class="mt-8">
        <div class="flex items-center justify-between">
          <h2 class="font-display text-xl font-bold">Dzisiejszy plan ({{ today.length }})</h2>
          <RouterLink to="/panel/kalendarz" class="text-sm font-semibold text-gold-700 hover:underline">Otwórz kalendarz</RouterLink>
        </div>
        <div v-if="today.length" class="mt-4 card divide-y divide-ink-100">
          <div v-for="b in today" :key="b.id" class="flex flex-wrap items-center justify-between gap-3 p-4">
            <div class="flex items-center gap-4">
              <span class="font-display text-lg font-bold text-ink-900">{{ formatDateTime(b.start_at).split(', ')[1] }}</span>
              <div>
                <p class="font-semibold">{{ b.client_name }}</p>
                <p class="text-xs text-ink-500">{{ b.service_name }} · {{ b.employee_name }}</p>
              </div>
            </div>
            <span class="badge" :class="BOOKING_STATUSES[b.status]?.cls">{{ BOOKING_STATUSES[b.status]?.label }}</span>
          </div>
        </div>
        <EmptyState v-else class="mt-4" title="Brak wizyt na dziś" description="Dodaj wizytę ręcznie w kalendarzu lub poczekaj na nowe rezerwacje.">
          <RouterLink to="/panel/kalendarz" class="btn-gold btn-sm"><Plus :size="14" /> Dodaj wizytę</RouterLink>
        </EmptyState>
      </section>
    </template>

    <EmptyState v-else title="Nie masz jeszcze salonu" description="Utwórz profil salonu, aby zacząć przyjmować rezerwacje.">
      <RouterLink to="/panel/ustawienia" class="btn-gold btn-sm">Utwórz salon</RouterLink>
    </EmptyState>
  </DashboardLayout>
</template>
