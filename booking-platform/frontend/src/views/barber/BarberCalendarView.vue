<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ChevronLeft, ChevronRight, Plus, Clock } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { bookingApi, salonApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { BOOKING_STATUSES, useFormat } from '@/composables/useFormat'
import type { Booking, SalonDetail } from '@/types'

const toast = useToast()
const { formatTime, formatDateTime, price, dayjs } = useFormat()

const salon = ref<SalonDetail | null>(null)
const bookings = ref<Booking[]>([])
const loading = ref(true)
const cursor = ref(dayjs())
const view = ref<'day' | 'week'>('day')
const showManual = ref(false)
const saving = ref(false)

const manual = ref({ service_id: '', employee_id: '', date: '', time: '', client_name: '', client_phone: '', notes: '' })

const startOfWeek = computed(() => cursor.value.startOf('week'))
const days = computed(() => {
  if (view.value === 'day') return [cursor.value.startOf('day')]
  return Array.from({ length: 7 }, (_, i) => startOfWeek.value.add(i, 'day'))
})

function bookingsFor(day: any) {
  return bookings.value
    .filter((b) => dayjs(b.start_at).isSame(day, 'day'))
    .sort((a, b) => +new Date(a.start_at) - +new Date(b.start_at))
}

async function load() {
  loading.value = true
  try {
    const salons = await salonApi.mine()
    salon.value = salons[0] ?? null
    if (salon.value) {
      bookings.value = await bookingApi.salon(salon.value.id, { limit: 500 })
    }
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

function shift(dir: number) {
  cursor.value = view.value === 'day' ? cursor.value.add(dir, 'day') : cursor.value.add(dir, 'week')
}

async function createManual() {
  if (!salon.value) return
  if (!manual.value.service_id || !manual.value.date || !manual.value.time || !manual.value.client_name) {
    toast.error('Uzupełnij usługę, termin i dane klienta.')
    return
  }
  saving.value = true
  try {
    await bookingApi.manual({
      salon_id: salon.value.id,
      service_id: manual.value.service_id,
      employee_id: manual.value.employee_id || null,
      start_at: dayjs(`${manual.value.date} ${manual.value.time}`).toISOString(),
      client_name: manual.value.client_name,
      client_phone: manual.value.client_phone || null,
      notes: manual.value.notes || null,
    })
    toast.success('Wizyta dodana.')
    showManual.value = false
    manual.value = { service_id: '', employee_id: '', date: '', time: '', client_name: '', client_phone: '', notes: '' }
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    saving.value = false
  }
}

async function setStatus(b: Booking, status: string) {
  try {
    await bookingApi.setStatus(b.id, status)
    toast.success('Status zaktualizowany.')
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Kalendarz rezerwacji" subtitle="Przeglądaj i zarządzaj wizytami.">
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <BaseButton variant="outline" size="sm" @click="shift(-1)"><ChevronLeft :size="16" /></BaseButton>
        <p class="min-w-[180px] text-center font-display text-lg font-bold">{{ cursor.format('MMMM YYYY') }}</p>
        <BaseButton variant="outline" size="sm" @click="shift(1)"><ChevronRight :size="16" /></BaseButton>
        <BaseButton variant="ghost" size="sm" @click="cursor = dayjs()">Dziś</BaseButton>
      </div>
      <div class="flex gap-2">
        <div class="flex rounded-full border border-ink-200 bg-white p-1">
          <button class="rounded-full px-3 py-1.5 text-sm font-medium" :class="view === 'day' ? 'bg-ink-900 text-white' : 'text-ink-600'" @click="view = 'day'">Dzień</button>
          <button class="rounded-full px-3 py-1.5 text-sm font-medium" :class="view === 'week' ? 'bg-ink-900 text-white' : 'text-ink-600'" @click="view = 'week'">Tydzień</button>
        </div>
        <BaseButton variant="gold" size="sm" @click="showManual = true"><Plus :size="15" /> Dodaj wizytę</BaseButton>
      </div>
    </div>

    <LoadingSpinner v-if="loading" />

    <div v-else :class="view === 'week' ? 'grid gap-3 md:grid-cols-7' : ''">
      <div v-for="d in days" :key="d.format('YYYY-MM-DD')" class="card p-4" :class="d.isSame(dayjs(), 'day') ? 'ring-2 ring-gold-300' : ''">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs uppercase tracking-wide text-ink-400">{{ d.format('dd') }}</p>
            <p class="font-display text-xl font-bold">{{ d.format('D MMM') }}</p>
          </div>
          <span class="badge-muted">{{ bookingsFor(d).length }}</span>
        </div>

        <div class="mt-4 space-y-2">
          <div v-for="b in bookingsFor(d)" :key="b.id" class="rounded-2xl border border-ink-100 p-3">
            <div class="flex items-center justify-between gap-2">
              <span class="font-semibold">{{ formatTime(b.start_at) }} – {{ formatTime(b.end_at) }}</span>
              <span class="badge" :class="BOOKING_STATUSES[b.status]?.cls">{{ BOOKING_STATUSES[b.status]?.label }}</span>
            </div>
            <p class="mt-1 text-sm font-medium text-ink-800">{{ b.client_name }}</p>
            <p class="text-xs text-ink-500">{{ b.service_name }} · {{ b.employee_name }} · {{ price(b.price) }}</p>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <button v-if="b.status === 'pending'" class="badge-gold" @click="setStatus(b, 'confirmed')">Potwierdź</button>
              <button v-if="['pending','confirmed'].includes(b.status)" class="badge-muted" @click="setStatus(b, 'completed')">Zakończ</button>
              <button v-if="['pending','confirmed'].includes(b.status)" class="badge bg-rose-100 text-rose-700" @click="setStatus(b, 'cancelled')">Anuluj</button>
              <button v-if="b.status === 'confirmed'" class="badge-muted" @click="setStatus(b, 'no_show')">Nieobecność</button>
            </div>
          </div>
          <p v-if="!bookingsFor(d).length" class="flex items-center gap-1.5 text-xs text-ink-400"><Clock :size="13" /> Brak wizyt</p>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showManual" class="fixed inset-0 z-[90] grid place-items-center bg-ink-950/50 p-4 backdrop-blur-sm" @click.self="showManual = false">
        <div class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-lift">
          <h3 class="font-display text-xl font-bold">Dodaj wizytę ręcznie</h3>
          <div class="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label class="label">Usługa *</label>
              <select v-model="manual.service_id" class="input">
                <option value="">Wybierz usługę</option>
                <option v-for="s in salon?.services" :key="s.id" :value="s.id">{{ s.name }} ({{ price(s.price) }})</option>
              </select>
            </div>
            <div>
              <label class="label">Pracownik</label>
              <select v-model="manual.employee_id" class="input">
                <option value="">Dowolny</option>
                <option v-for="e in salon?.employees" :key="e.id" :value="e.id">{{ e.full_name }}</option>
              </select>
            </div>
            <div>
              <label class="label">Data *</label>
              <input v-model="manual.date" type="date" class="input" />
            </div>
            <div>
              <label class="label">Godzina *</label>
              <input v-model="manual.time" type="time" class="input" />
            </div>
            <div>
              <label class="label">Klient *</label>
              <input v-model="manual.client_name" class="input" placeholder="Imię i nazwisko" />
            </div>
            <div>
              <label class="label">Telefon</label>
              <input v-model="manual.client_phone" class="input" />
            </div>
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <BaseButton variant="outline" size="sm" @click="showManual = false">Anuluj</BaseButton>
            <BaseButton variant="gold" size="sm" :loading="saving" @click="createManual">Dodaj wizytę</BaseButton>
          </div>
        </div>
      </div>
    </Teleport>
  </DashboardLayout>
</template>
