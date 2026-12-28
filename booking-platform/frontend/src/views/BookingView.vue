<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock, CreditCard, Scissors, User, Users } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { availabilityApi, bookingApi } from '@/services/api'
import { apiErrorMessage, apiErrorCode } from '@/services/http'
import { useAuthStore } from '@/stores/auth'
import { useBookingStore } from '@/stores/booking'
import { useToast } from '@/composables/useToast'
import { SERVICE_CATEGORIES, useFormat } from '@/composables/useFormat'
import dayjs from 'dayjs'
import { useSeo } from '@/composables/useSeo'

useSeo({ title: 'Rezerwacja wizyty', description: 'Zarezerwuj termin wizyty online.', noindex: true })

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const store = useBookingStore()
const toast = useToast()
const { price, formatTime, dayjs: d } = useFormat()

const loading = ref(true)
const error = ref('')
const submitting = ref(false)
const submitError = ref('')
const confirmed = ref(false)
const dates = ref<{ value: string; label: string; weekday: string; day: string }[]>([])

const salonId = computed(() => route.params.id as string)
const draft = computed(() => store.draft)

const employeeFilter = computed(() => draft.value.employeeId)

function buildDates() {
  const list = []
  for (let i = 0; i < 21; i++) {
    const date = dayjs().add(i, 'day')
    list.push({
      value: date.format('YYYY-MM-DD'),
      label: date.format('D MMM'),
      weekday: date.format('dd'),
      day: date.format('D'),
    })
  }
  dates.value = list
}

async function loadSalon() {
  loading.value = true
  error.value = ''
  try {
    await store.loadSalon(salonId.value)
    const serviceQuery = route.query.service as string | undefined
    if (serviceQuery && store.salon?.services.some((s) => s.id === serviceQuery)) {
      draft.value.serviceId = serviceQuery
    }
    if (auth.user) {
      draft.value.clientName = auth.user.full_name
      draft.value.clientEmail = auth.user.email
      draft.value.clientPhone = auth.user.phone || ''
    }
    buildDates()
    if (!draft.value.date) {
      draft.value.date = dates.value[0].value
    }
    if (draft.value.serviceId && draft.value.date) {
      await store.loadSlots()
    }
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    loading.value = false
  }
}

watch(
  () => draft.value.date,
  async (val) => {
    if (val && draft.value.serviceId) await store.loadSlots()
  },
)

watch(
  () => draft.value.serviceId,
  async (val) => {
    if (val && draft.value.date) {
      draft.value.startAt = null
      await store.loadSlots()
    }
  },
)

watch(
  () => draft.value.employeeId,
  async () => {
    if (draft.value.serviceId && draft.value.date) await store.loadSlots()
  },
)

async function submit() {
  submitError.value = ''
  if (!draft.value.clientName || draft.value.clientName.trim().length < 2) {
    submitError.value = 'Podaj imię i nazwisko.'
    return
  }
  if (!draft.value.clientPhone || draft.value.clientPhone.trim().length < 6) {
    submitError.value = 'Podaj numer telefonu.'
    return
  }
  submitting.value = true
  try {
    const booking = await store.createBooking()
    confirmed.value = true
    toast.success('Rezerwacja złożona pomyślnie!')
    if (booking.payment_method === 'online' && booking.price > 0) {
      try {
        const { paymentApi } = await import('@/services/api')
        const payment = await paymentApi.init(booking.id, 'stripe')
        if (payment.checkout_url) window.location.href = payment.checkout_url
      } catch {
        /* płatność można dokończyć później w panelu */
      }
    }
  } catch (e) {
    const code = apiErrorCode(e)
    submitError.value = code === 'slot_unavailable' ? 'Ten termin został właśnie zarezerwowany. Wybierz inny.' : apiErrorMessage(e)
    if (code === 'slot_unavailable') await store.loadSlots()
  } finally {
    submitting.value = false
  }
}

const slotsByEmployee = computed(() => {
  const map = new Map<string, { name: string; slots: typeof store.slots }>()
  store.slots.forEach((s) => {
    if (!map.has(s.employee_id)) map.set(s.employee_id, { name: s.employee_name, slots: [] })
    map.get(s.employee_id)!.slots.push(s)
  })
  return [...map.entries()]
})

onMounted(loadSalon)
</script>

<template>
  <div class="container-page py-8">
    <button class="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900" @click="router.back()">
      <ArrowLeft :size="16" /> Wróć
    </button>

    <LoadingSpinner v-if="loading" />
    <div v-else-if="error" class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">{{ error }}</div>

    <div v-else-if="confirmed && store.lastBooking" class="mx-auto max-w-lg text-center">
      <div class="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check :size="30" /></div>
      <h1 class="mt-5 font-display text-3xl font-bold">
        {{ store.lastBooking.status === 'pending' ? 'Rezerwacja wysłana' : 'Rezerwacja potwierdzona' }}
      </h1>
      <p class="mt-2 text-sm text-ink-500">
        <template v-if="store.lastBooking.status === 'pending'">Salon potwierdzi wizytę wkrótce. Otrzymasz powiadomienie.</template>
        <template v-else>Twoja wizyta jest zarezerwowana. Szczegóły znajdziesz w panelu klienta.</template>
      </p>
      <div class="card mt-6 space-y-2 p-6 text-left text-sm">
        <div class="flex justify-between"><span class="text-ink-500">Salon</span><span class="font-semibold">{{ store.salon?.name }}</span></div>
        <div class="flex justify-between"><span class="text-ink-500">Usługa</span><span class="font-semibold">{{ store.selectedService?.name }}</span></div>
        <div class="flex justify-between"><span class="text-ink-500">Termin</span><span class="font-semibold">{{ d(store.lastBooking.start_at).format('D MMMM YYYY, HH:mm') }}</span></div>
        <div class="flex justify-between"><span class="text-ink-500">Cena</span><span class="font-semibold">{{ price(store.lastBooking.price) }}</span></div>
      </div>
      <div class="mt-6 flex justify-center gap-3">
        <BaseButton variant="gold" @click="router.push('/klient')">Moje rezerwacje</BaseButton>
        <BaseButton variant="outline" @click="router.push('/')">Strona główna</BaseButton>
      </div>
    </div>

    <template v-else-if="store.salon">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div class="min-w-0">
          <h1 class="font-display text-2xl font-bold sm:text-3xl">Rezerwacja wizyty</h1>
          <p class="mt-1 text-sm text-ink-500">{{ store.salon.name }} · {{ store.salon.street }}, {{ store.salon.city }}</p>
        </div>
        <RouterLink :to="`/salon/${store.salon.id}`" class="shrink-0 text-sm font-semibold text-gold-700 hover:underline">Zobacz profil salonu</RouterLink>
      </div>

      <div class="mt-6 grid grid-cols-1 gap-6 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div class="space-y-6">
          <!-- KROK 1: USŁUGA -->
          <section class="card p-4 sm:p-5 lg:p-6">
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white">1</span>
              <h2 class="font-display text-lg font-bold">Wybierz usługę</h2>
            </div>
            <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                v-for="s in store.salon.services"
                :key="s.id"
                class="flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all"
                :class="draft.serviceId === s.id ? 'border-gold-400 bg-gold-50 ring-2 ring-gold-200' : 'border-ink-200 hover:border-ink-400'"
                @click="draft.serviceId = s.id"
              >
                <div class="min-w-0">
                  <p class="truncate font-semibold text-ink-900">{{ s.name }}</p>
                  <p class="text-xs text-ink-500">{{ SERVICE_CATEGORIES[s.category] || s.category }} · {{ s.duration_minutes }} min</p>
                </div>
                <span class="shrink-0 font-display font-bold text-gold-700">{{ price(s.price) }}</span>
              </button>
            </div>
          </section>

          <!-- KROK 2: PRACOWNIK -->
          <section class="card p-4 sm:p-5 lg:p-6">
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white">2</span>
              <h2 class="font-display text-lg font-bold">Wybierz fryzjera</h2>
            </div>
            <div class="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
              <button
                class="flex w-full items-center gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all sm:w-auto sm:text-left"
                :class="draft.employeeId === null ? 'border-gold-400 bg-gold-50 ring-2 ring-gold-200' : 'border-ink-200 hover:border-ink-400'"
                @click="draft.employeeId = null"
              >
                <Users :size="16" /> Dowolny dostępny
              </button>
              <button
                v-for="e in store.salon.employees"
                :key="e.id"
                class="flex w-full items-center gap-2 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition-all sm:w-auto"
                :class="draft.employeeId === e.id ? 'border-gold-400 bg-gold-50 ring-2 ring-gold-200' : 'border-ink-200 hover:border-ink-400'"
                @click="draft.employeeId = e.id"
              >
                <User :size="16" /> {{ e.full_name }}
              </button>
            </div>
          </section>

          <!-- KROK 3: TERMIN -->
          <section class="card p-4 sm:p-5 lg:p-6">
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white">3</span>
              <h2 class="font-display text-lg font-bold">Wybierz datę i godzinę</h2>
            </div>

            <div class="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-2 no-scrollbar sm:mx-0 sm:px-0">
              <button
                v-for="dt in dates"
                :key="dt.value"
                class="flex min-w-[62px] shrink-0 flex-col items-center rounded-2xl border px-2.5 py-2.5 transition-all sm:min-w-[68px] sm:px-3"
                :class="draft.date === dt.value ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 hover:border-ink-400'"
                @click="draft.date = dt.value"
              >
                <span class="text-[11px] uppercase opacity-70">{{ dt.weekday }}</span>
                <span class="font-display text-lg font-bold">{{ dt.day }}</span>
                <span class="text-[11px] opacity-70">{{ dt.label.split(' ')[1] }}</span>
              </button>
            </div>

            <div v-if="!draft.serviceId" class="mt-6 rounded-2xl bg-ink-50 p-5 text-sm text-ink-500">Najpierw wybierz usługę.</div>
            <div v-else-if="store.slotsLoading" class="mt-6 flex items-center gap-2 text-sm text-ink-500">
              <span class="h-4 w-4 animate-spin rounded-full border-2 border-ink-200 border-t-gold-500" /> Sprawdzamy dostępne godziny…
            </div>
            <template v-else>
              <div v-if="store.slots.length" class="mt-6 space-y-5">
                <div v-for="[empId, group] in slotsByEmployee" :key="empId">
                  <p class="text-xs font-semibold uppercase tracking-wide text-ink-400">{{ group.name }}</p>
                  <div class="mt-2 flex flex-wrap gap-2">
                    <button
                      v-for="s in group.slots"
                      :key="s.start_at"
                      class="rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all"
                      :class="draft.startAt === s.start_at ? 'border-gold-400 bg-gold-400 text-ink-900' : 'border-ink-200 hover:border-ink-900'"
                      @click="draft.startAt = s.start_at"
                    >
                      {{ formatTime(s.start_at) }}
                    </button>
                  </div>
                </div>
              </div>
              <div v-else class="mt-6 rounded-2xl bg-ink-50 p-5 text-sm text-ink-500">
                Brak wolnych terminów w tym dniu.
                <button v-if="store.nextAvailable" class="link ml-1" @click="draft.date = store.nextAvailable.date || draft.date">
                  Najbliższy wolny: {{ d(store.nextAvailable.start_at).format('D MMM, HH:mm') }}
                </button>
              </div>
            </template>
          </section>

          <!-- KROK 4: DANE -->
          <section class="card p-4 sm:p-5 lg:p-6">
            <div class="flex items-center gap-2.5">
              <span class="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-sm font-bold text-white">4</span>
              <h2 class="font-display text-lg font-bold">Twoje dane</h2>
            </div>
            <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label class="label">Imię i nazwisko *</label>
                <input v-model="draft.clientName" class="input" placeholder="Anna Kowalska" />
              </div>
              <div>
                <label class="label">Telefon *</label>
                <input v-model="draft.clientPhone" class="input" placeholder="+48 600 000 000" />
              </div>
              <div class="sm:col-span-2">
                <label class="label">E-mail</label>
                <input v-model="draft.clientEmail" type="email" class="input" placeholder="anna@example.com" />
              </div>
              <div class="sm:col-span-2">
                <label class="label">Uwagi (opcjonalnie)</label>
                <textarea v-model="draft.notes" rows="2" class="input" placeholder="np. proszę o krótsze boki" />
              </div>
            </div>

            <div class="mt-5">
              <label class="label">Płatność</label>
              <div class="flex flex-wrap gap-3">
                <button
                  v-for="opt in [
                    { v: 'on_site', l: 'W salonie' },
                    { v: 'online', l: 'Online' },
                  ]"
                  :key="opt.v"
                  class="flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-medium"
                  :class="draft.paymentMethod === opt.v ? 'border-gold-400 bg-gold-50 ring-2 ring-gold-200' : 'border-ink-200'"
                  @click="draft.paymentMethod = opt.v as 'on_site' | 'online'"
                >
                  <CreditCard v-if="opt.v === 'online'" :size="15" />
                  <Clock v-else :size="15" />
                  {{ opt.l }}
                </button>
              </div>
            </div>
          </section>
        </div>

        <!-- PODSUMOWANIE -->
        <aside>
          <div class="card p-4 sm:p-5 lg:sticky lg:top-24 lg:p-6">
            <h3 class="font-display text-lg font-bold">Podsumowanie</h3>
            <div class="mt-4 space-y-3 text-sm">
              <div class="flex justify-between gap-3"><span class="text-ink-500">Salon</span><span class="text-right font-semibold">{{ store.salon.name }}</span></div>
              <div class="flex justify-between gap-3"><span class="text-ink-500">Usługa</span><span class="text-right font-semibold">{{ store.selectedService?.name || '—' }}</span></div>
              <div class="flex justify-between gap-3"><span class="text-ink-500">Fryzjer</span><span class="text-right font-semibold">{{ store.selectedEmployee?.full_name || 'Dowolny' }}</span></div>
              <div class="flex justify-between gap-3"><span class="text-ink-500">Termin</span><span class="text-right font-semibold">{{ draft.startAt ? d(draft.startAt).format('D MMM, HH:mm') : '—' }}</span></div>
            </div>
            <div class="mt-4 flex items-center justify-between border-t border-ink-100 pt-4">
              <span class="text-sm text-ink-500">Razem</span>
              <span class="font-display text-2xl font-bold text-gold-700">{{ price(store.selectedService?.price) }}</span>
            </div>

            <p v-if="store.salon.requires_approval" class="mt-3 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
              Ten salon potwierdza rezerwacje ręcznie – status wizyty zmieni się po akceptacji.
            </p>
            <p v-if="submitError" class="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700">{{ submitError }}</p>

            <BaseButton variant="gold" block class="mt-5" :loading="submitting" :disabled="!draft.startAt" @click="submit">
              <CalendarDays :size="16" /> Zarezerwuj wizytę
            </BaseButton>
            <p class="mt-3 text-center text-[11px] text-ink-400">Rezerwując, akceptujesz regulamin serwisu.</p>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>
