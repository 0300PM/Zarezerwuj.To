<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Plus, Trash2, Clock } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { barberApi, salonApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { WEEKDAYS } from '@/composables/useFormat'
import type { Employee, SalonDetail, WorkingHour } from '@/types'

const toast = useToast()

const salon = ref<SalonDetail | null>(null)
const employees = ref<Employee[]>([])
const loading = ref(true)
const showForm = ref(false)
const saving = ref(false)
const form = ref({ full_name: '', title: 'Barber', phone: '', bio: '' })
const hoursFor = ref<Employee | null>(null)
const hours = ref<WorkingHour[]>([])
const savingHours = ref(false)

async function load() {
  loading.value = true
  try {
    const salons = await salonApi.mine()
    salon.value = salons[0] ?? null
    if (salon.value) employees.value = await barberApi.list(salon.value.id)
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

async function create() {
  if (!salon.value) return
  if (form.value.full_name.trim().length < 3) return toast.error('Podaj imię i nazwisko.')
  saving.value = true
  try {
    await barberApi.create({ ...form.value }, salon.value.id)
    toast.success('Pracownik dodany.')
    showForm.value = false
    form.value = { full_name: '', title: 'Barber', phone: '', bio: '' }
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    saving.value = false
  }
}

async function remove(e: Employee) {
  try {
    await barberApi.remove(e.id)
    toast.success('Pracownik usunięty.')
    await load()
  } catch (err) {
    toast.error(apiErrorMessage(err))
  }
}

async function openHours(e: Employee) {
  hoursFor.value = e
  const existing = await barberApi.get(e.id)
  const map = new Map((existing.working_hours || []).map((h) => [h.weekday, h]))
  hours.value = Array.from({ length: 7 }, (_, i) => map.get(i) || { weekday: i, start_time: '10:00', end_time: '18:00', break_start: null, break_end: null, is_day_off: i === 6 })
}

async function saveHours() {
  if (!hoursFor.value) return
  savingHours.value = true
  try {
    await barberApi.setHours(hoursFor.value.id, hours.value)
    toast.success('Godziny pracy zapisane.')
    hoursFor.value = null
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    savingHours.value = false
  }
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Pracownicy" subtitle="Zarządzaj zespołem i godzinami pracy.">
    <div class="mb-5 flex justify-end">
      <BaseButton variant="gold" size="sm" @click="showForm = true"><Plus :size="15" /> Dodaj pracownika</BaseButton>
    </div>

    <LoadingSpinner v-if="loading" />
    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="e in employees" :key="e.id" class="card p-5">
        <div class="flex items-center gap-3">
          <div class="grid h-12 w-12 place-items-center rounded-2xl bg-gold-100 font-display font-bold text-gold-700">{{ e.full_name.split(' ').map((x) => x[0]).slice(0, 2).join('') }}</div>
          <div class="min-w-0">
            <p class="truncate font-semibold">{{ e.full_name }}</p>
            <p class="truncate text-xs text-ink-500">{{ e.title || 'Fryzjer' }}</p>
          </div>
        </div>
        <div class="mt-4 flex gap-2">
          <BaseButton variant="outline" size="sm" @click="openHours(e)"><Clock :size="14" /> Godziny</BaseButton>
          <BaseButton variant="ghost" size="sm" @click="remove(e)"><Trash2 :size="14" /></BaseButton>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showForm" class="fixed inset-0 z-[90] grid place-items-center bg-ink-950/50 p-4 backdrop-blur-sm" @click.self="showForm = false">
        <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-lift">
          <h3 class="font-display text-xl font-bold">Nowy pracownik</h3>
          <div class="mt-4 space-y-3">
            <div><label class="label">Imię i nazwisko *</label><input v-model="form.full_name" class="input" /></div>
            <div><label class="label">Stanowisko</label><input v-model="form.title" class="input" /></div>
            <div><label class="label">Telefon</label><input v-model="form.phone" class="input" /></div>
            <div><label class="label">Opis</label><textarea v-model="form.bio" rows="2" class="input" /></div>
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <BaseButton variant="outline" size="sm" @click="showForm = false">Anuluj</BaseButton>
            <BaseButton variant="gold" size="sm" :loading="saving" @click="create">Dodaj</BaseButton>
          </div>
        </div>
      </div>
    </Teleport>

    <Teleport to="body">
      <div v-if="hoursFor" class="fixed inset-0 z-[90] grid place-items-center bg-ink-950/50 p-4 backdrop-blur-sm" @click.self="hoursFor = null">
        <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-lift sm:p-6">
          <h3 class="font-display text-lg font-bold sm:text-xl">Godziny pracy – {{ hoursFor.full_name }}</h3>
          <div class="mt-4 max-h-[60vh] space-y-2 overflow-y-auto pr-1">
            <div v-for="h in hours" :key="h.weekday" class="grid grid-cols-2 items-center gap-2 rounded-2xl bg-ink-50 p-3 text-sm sm:grid-cols-[110px_1fr_1fr_1fr_1fr] sm:bg-transparent sm:p-0">
              <span class="col-span-2 font-medium sm:col-span-1">{{ WEEKDAYS[h.weekday] }}</span>
              <input v-model="h.start_time" type="time" class="input py-1.5 text-xs" :disabled="h.is_day_off" />
              <input v-model="h.end_time" type="time" class="input py-1.5 text-xs" :disabled="h.is_day_off" />
              <input v-model="h.break_start" type="time" class="input py-1.5 text-xs" placeholder="przerwa" :disabled="h.is_day_off" />
              <label class="col-span-2 flex items-center gap-1.5 text-xs sm:col-span-1"><input v-model="h.is_day_off" type="checkbox" class="h-4 w-4" /> Wolne</label>
            </div>
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <BaseButton variant="outline" size="sm" @click="hoursFor = null">Anuluj</BaseButton>
            <BaseButton variant="gold" size="sm" :loading="savingHours" @click="saveHours">Zapisz</BaseButton>
          </div>
        </div>
      </div>
    </Teleport>
  </DashboardLayout>
</template>
