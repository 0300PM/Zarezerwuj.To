import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { availabilityApi, bookingApi, salonApi } from '@/services/api'
import type { Booking, SalonDetail, Slot } from '@/types'

export interface BookingDraft {
  salonId: string | null
  serviceId: string | null
  employeeId: string | null
  date: string | null
  startAt: string | null
  clientName: string
  clientEmail: string
  clientPhone: string
  notes: string
  paymentMethod: 'on_site' | 'online' | 'deposit'
  promoCode: string
  acceptTerms: boolean
}

const EMPTY_DRAFT: BookingDraft = {
  salonId: null,
  serviceId: null,
  employeeId: null,
  date: null,
  startAt: null,
  clientName: '',
  clientEmail: '',
  clientPhone: '',
  notes: '',
  paymentMethod: 'on_site',
  promoCode: '',
  acceptTerms: true,
}

export const useBookingStore = defineStore('booking', () => {
  const draft = ref<BookingDraft>({ ...EMPTY_DRAFT })
  const salon = ref<SalonDetail | null>(null)
  const slots = ref<Slot[]>([])
  const slotsLoading = ref(false)
  const nextAvailable = ref<Slot | null>(null)
  const lastBooking = ref<Booking | null>(null)

  const selectedService = computed(() => salon.value?.services.find((s) => s.id === draft.value.serviceId) ?? null)
  const selectedEmployee = computed(() => salon.value?.employees.find((e) => e.id === draft.value.employeeId) ?? null)
  const step = computed(() => {
    if (!draft.value.salonId) return 1
    if (!draft.value.serviceId) return 2
    if (!draft.value.date || !draft.value.startAt) return 4
    return 5
  })

  function reset() {
    draft.value = { ...EMPTY_DRAFT }
    salon.value = null
    slots.value = []
    nextAvailable.value = null
  }

  async function loadSalon(id: string) {
    salon.value = await salonApi.detail(id)
    draft.value.salonId = id
    if (!salon.value.services.some((s) => s.id === draft.value.serviceId)) draft.value.serviceId = null
    if (!salon.value.employees.some((e) => e.id === draft.value.employeeId)) draft.value.employeeId = null
    return salon.value
  }

  async function loadSlots() {
    if (!draft.value.salonId || !draft.value.serviceId || !draft.value.date) return
    slotsLoading.value = true
    try {
      const data = await availabilityApi.slots(
        draft.value.salonId,
        draft.value.serviceId,
        draft.value.date,
        draft.value.employeeId ?? undefined,
      )
      slots.value = data.slots
      nextAvailable.value = data.next_available ?? null
      if (draft.value.startAt && !slots.value.some((s) => s.start_at === draft.value.startAt)) {
        draft.value.startAt = null
      }
    } finally {
      slotsLoading.value = false
    }
  }

  async function createBooking() {
    if (!draft.value.salonId || !draft.value.serviceId || !draft.value.startAt) {
      throw new Error('Brakuje wybranego terminu.')
    }
    const slot = slots.value.find((s) => s.start_at === draft.value.startAt)
    const booking = await bookingApi.create({
      salon_id: draft.value.salonId,
      service_id: draft.value.serviceId,
      employee_id: slot?.employee_id ?? draft.value.employeeId ?? null,
      start_at: draft.value.startAt,
      client_name: draft.value.clientName,
      client_email: draft.value.clientEmail || null,
      client_phone: draft.value.clientPhone || null,
      notes: draft.value.notes || null,
      payment_method: draft.value.paymentMethod,
      promo_code: draft.value.promoCode || null,
      accept_terms: draft.value.acceptTerms,
    })
    lastBooking.value = booking
    return booking
  }

  return {
    draft,
    salon,
    slots,
    slotsLoading,
    nextAvailable,
    lastBooking,
    selectedService,
    selectedEmployee,
    step,
    reset,
    loadSalon,
    loadSlots,
    createBooking,
  }
})
