<script setup lang="ts">
import { onMounted, ref } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { salonApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { SALON_TYPES } from '@/composables/useFormat'
import type { SalonDetail } from '@/types'

const toast = useToast()
const salon = ref<SalonDetail | null>(null)
const loading = ref(true)
const saving = ref(false)
const error = ref('')

const form = ref({
  name: '',
  type: 'barber',
  description: '',
  phone: '',
  email: '',
  website: '',
  street: '',
  postal_code: '',
  city: '',
  latitude: null as number | null,
  longitude: null as number | null,
  cover_image_url: '',
  requires_approval: false,
  online_payment_enabled: false,
  is_active: true,
  slot_step_minutes: 15,
  booking_horizon_days: 30,
  min_lead_minutes: 60,
})

async function load() {
  loading.value = true
  try {
    const salons = await salonApi.mine()
    salon.value = salons[0] ?? null
    if (salon.value) {
      const s = salon.value
      form.value = {
        name: s.name,
        type: s.type,
        description: s.description || '',
        phone: s.phone || '',
        email: s.email || '',
        website: s.website || '',
        street: s.street,
        postal_code: s.postal_code,
        city: s.city,
        latitude: s.latitude ?? null,
        longitude: s.longitude ?? null,
        cover_image_url: s.cover_image_url || '',
        requires_approval: s.requires_approval,
        online_payment_enabled: s.online_payment_enabled,
        is_active: s.is_active,
        slot_step_minutes: s.slot_step_minutes,
        booking_horizon_days: s.booking_horizon_days,
        min_lead_minutes: s.min_lead_minutes,
      }
    }
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  error.value = ''
  try {
    if (salon.value) {
      const updated = await salonApi.update(salon.value.id, { ...form.value } as never)
      salon.value = updated
      toast.success('Ustawienia salonu zapisane.')
    } else {
      const created = await salonApi.create({ ...form.value } as never)
      salon.value = created
      toast.success('Salon utworzony.')
    }
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Ustawienia salonu" subtitle="Profil, lokalizacja i zasady rezerwacji.">
    <LoadingSpinner v-if="loading" />
    <form v-else class="space-y-6" @submit.prevent="save">
      <div class="card space-y-4 p-6">
        <h2 class="font-display text-lg font-bold">Podstawowe informacje</h2>
        <div class="grid gap-4 sm:grid-cols-2">
          <div><label class="label">Nazwa salonu *</label><input v-model="form.name" class="input" /></div>
          <div>
            <label class="label">Typ</label>
            <select v-model="form.type" class="input">
              <option v-for="(label, key) in SALON_TYPES" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          <div class="sm:col-span-2"><label class="label">Opis</label><textarea v-model="form.description" rows="3" class="input" /></div>
          <div><label class="label">Telefon</label><input v-model="form.phone" class="input" /></div>
          <div><label class="label">E-mail</label><input v-model="form.email" class="input" /></div>
          <div><label class="label">Strona www</label><input v-model="form.website" class="input" /></div>
          <div><label class="label">Zdjęcie w tle (URL)</label><input v-model="form.cover_image_url" class="input" /></div>
        </div>
      </div>

      <div class="card space-y-4 p-6">
        <h2 class="font-display text-lg font-bold">Lokalizacja</h2>
        <div class="grid gap-4 sm:grid-cols-3">
          <div class="sm:col-span-3"><label class="label">Adres *</label><input v-model="form.street" class="input" /></div>
          <div><label class="label">Kod pocztowy *</label><input v-model="form.postal_code" class="input" /></div>
          <div><label class="label">Miasto *</label><input v-model="form.city" class="input" /></div>
          <div class="grid grid-cols-2 gap-2">
            <div><label class="label">Szerokość</label><input v-model.number="form.latitude" type="number" step="0.0001" class="input" /></div>
            <div><label class="label">Długość</label><input v-model.number="form.longitude" type="number" step="0.0001" class="input" /></div>
          </div>
        </div>
      </div>

      <div class="card space-y-4 p-6">
        <h2 class="font-display text-lg font-bold">Zasady rezerwacji</h2>
        <div class="grid gap-4 sm:grid-cols-3">
          <div><label class="label">Krok slotu (min)</label><input v-model.number="form.slot_step_minutes" type="number" min="5" step="5" class="input" /></div>
          <div><label class="label">Horyzont (dni)</label><input v-model.number="form.booking_horizon_days" type="number" min="1" class="input" /></div>
          <div><label class="label">Min. wyprzedzenie (min)</label><input v-model.number="form.min_lead_minutes" type="number" min="0" step="15" class="input" /></div>
        </div>
        <div class="flex flex-wrap gap-6 pt-2">
          <label class="flex items-center gap-2 text-sm"><input v-model="form.requires_approval" type="checkbox" class="h-4 w-4 rounded" /> Rezerwacje wymagają akceptacji</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="form.online_payment_enabled" type="checkbox" class="h-4 w-4 rounded" /> Płatność online</label>
          <label class="flex items-center gap-2 text-sm"><input v-model="form.is_active" type="checkbox" class="h-4 w-4 rounded" /> Salon aktywny</label>
        </div>
      </div>

      <p v-if="error" class="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">{{ error }}</p>
      <div class="flex justify-end">
        <BaseButton variant="gold" type="submit" :loading="saving">Zapisz ustawienia</BaseButton>
      </div>
    </form>
  </DashboardLayout>
</template>
