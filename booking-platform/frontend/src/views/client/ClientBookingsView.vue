<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { CalendarCheck, Clock, MapPin, Star, XCircle, RefreshCw, MessageSquare } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import StarRating from '@/components/ui/StarRating.vue'
import { bookingApi, reviewApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { BOOKING_STATUSES, useFormat } from '@/composables/useFormat'
import type { Booking } from '@/types'

const toast = useToast()
const { formatDateTime, price } = useFormat()

const bookings = ref<Booking[]>([])
const loading = ref(true)
const tab = ref<'upcoming' | 'past'>('upcoming')
const cancelTarget = ref<Booking | null>(null)
const busy = ref(false)

const reviewFor = ref<Booking | null>(null)
const reviewRating = ref(5)
const reviewComment = ref('')

async function load() {
  loading.value = true
  try {
    bookings.value = await bookingApi.my()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

const isUpcoming = (b: Booking) => ['pending', 'confirmed'].includes(b.status) && new Date(b.start_at) >= new Date()

async function confirmCancel() {
  if (!cancelTarget.value) return
  busy.value = true
  try {
    await bookingApi.cancel(cancelTarget.value.id, 'Anulowana przez klienta')
    toast.success('Rezerwacja została anulowana.')
    cancelTarget.value = null
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    busy.value = false
  }
}

async function submitReview() {
  if (!reviewFor.value) return
  busy.value = true
  try {
    await reviewApi.create({ booking_id: reviewFor.value.id, rating: reviewRating.value, comment: reviewComment.value || undefined })
    toast.success('Dziękujemy za opinię!')
    reviewFor.value = null
    reviewComment.value = ''
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    busy.value = false
  }
}

function canReview(b: Booking) {
  return b.status === 'completed' && !b.review_id
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Moje rezerwacje" subtitle="Zarządzaj nadchodzącymi wizytami i przeglądaj historię.">
    <div class="mb-5 flex gap-2">
      <button class="rounded-full px-4 py-2 text-sm font-semibold" :class="tab === 'upcoming' ? 'bg-ink-900 text-white' : 'bg-white text-ink-600 border border-ink-200'" @click="tab = 'upcoming'">Nadchodzące</button>
      <button class="rounded-full px-4 py-2 text-sm font-semibold" :class="tab === 'past' ? 'bg-ink-900 text-white' : 'bg-white text-ink-600 border border-ink-200'" @click="tab = 'past'">Historia</button>
    </div>

    <LoadingSpinner v-if="loading" />

    <template v-else>
      <div v-if="(tab === 'upcoming' ? bookings.filter(isUpcoming) : bookings.filter((b) => !isUpcoming(b))).length" class="space-y-4">
        <div
          v-for="b in tab === 'upcoming' ? bookings.filter(isUpcoming) : bookings.filter((x) => !isUpcoming(x))"
          :key="b.id"
          class="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex items-start gap-4">
            <div class="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gold-100 text-gold-700"><CalendarCheck :size="20" /></div>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <p class="font-semibold text-ink-900">{{ b.service_name || 'Usługa' }}</p>
                <span class="badge" :class="BOOKING_STATUSES[b.status]?.cls">{{ BOOKING_STATUSES[b.status]?.label || b.status }}</span>
              </div>
              <p class="mt-0.5 text-sm text-ink-500">{{ b.salon_name }} · {{ b.employee_name || 'Dowolny fryzjer' }}</p>
              <div class="mt-2 flex flex-wrap gap-4 text-xs text-ink-500">
                <span class="flex items-center gap-1"><Clock :size="13" /> {{ formatDateTime(b.start_at) }}</span>
                <span v-if="b.salon_address" class="flex items-center gap-1"><MapPin :size="13" /> {{ b.salon_address }}</span>
              </div>
            </div>
          </div>

          <div class="flex shrink-0 flex-col items-end gap-2">
            <p class="font-display text-lg font-bold text-gold-700">{{ price(b.price) }}</p>
            <div class="flex gap-2">
              <BaseButton v-if="isUpcoming(b)" variant="outline" size="sm" @click="cancelTarget = b"><XCircle :size="14" /> Anuluj</BaseButton>
              <BaseButton v-if="canReview(b)" variant="gold" size="sm" @click="reviewFor = b; reviewRating = 5; reviewComment = ''"><Star :size="14" /> Oceń</BaseButton>
            </div>
          </div>
        </div>
      </div>

      <EmptyState
        v-else
        :title="tab === 'upcoming' ? 'Brak nadchodzących wizyt' : 'Brak historii rezerwacji'"
        description="Znajdź fryzjera i zarezerwuj termin online."
      >
        <RouterLink to="/szukaj" class="btn-gold btn-sm">Znajdź fryzjera</RouterLink>
      </EmptyState>
    </template>

    <ConfirmDialog
      :open="!!cancelTarget"
      title="Anulować rezerwację?"
      message="Wizyta zostanie anulowana, a termin zwolniony dla innych klientów."
      confirm-label="Anuluj rezerwację"
      danger
      :loading="busy"
      @confirm="confirmCancel"
      @cancel="cancelTarget = null"
    />

    <Teleport to="body">
      <div v-if="reviewFor" class="fixed inset-0 z-[90] grid place-items-center bg-ink-950/50 p-4 backdrop-blur-sm" @click.self="reviewFor = null">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-lift">
          <h3 class="font-display text-xl font-bold">Oceń wizytę</h3>
          <p class="mt-1 text-sm text-ink-500">{{ reviewFor.service_name }} · {{ reviewFor.salon_name }}</p>
          <div class="mt-5 flex justify-center gap-1">
            <button v-for="i in 5" :key="i" @click="reviewRating = i">
              <Star :size="30" :class="i <= reviewRating ? 'fill-gold-400 text-gold-400' : 'text-ink-200'" />
            </button>
          </div>
          <div class="mt-5">
            <label class="label">Twoja opinia</label>
            <textarea v-model="reviewComment" rows="3" class="input" placeholder="Jak oceniasz wizytę?" />
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <BaseButton variant="outline" size="sm" @click="reviewFor = null">Anuluj</BaseButton>
            <BaseButton variant="gold" size="sm" :loading="busy" @click="submitReview"><MessageSquare :size="14" /> Opublikuj</BaseButton>
          </div>
        </div>
      </div>
    </Teleport>
  </DashboardLayout>
</template>
