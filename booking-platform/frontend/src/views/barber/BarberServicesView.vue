<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Plus, Pencil, Trash2 } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { salonApi, serviceApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { SERVICE_CATEGORIES, useFormat } from '@/composables/useFormat'
import type { SalonDetail, Service } from '@/types'

const toast = useToast()
const { price } = useFormat()

const salon = ref<SalonDetail | null>(null)
const services = ref<Service[]>([])
const loading = ref(true)
const showForm = ref(false)
const editing = ref<Service | null>(null)
const saving = ref(false)
const deleteTarget = ref<Service | null>(null)

const form = ref({ name: '', category: 'strzyzenie', price: 100, duration_minutes: 45, buffer_minutes: 0, description: '', is_active: true, employee_ids: [] as string[] })

async function load() {
  loading.value = true
  try {
    const salons = await salonApi.mine()
    salon.value = salons[0] ?? null
    if (salon.value) services.value = await serviceApi.list(salon.value.id, true)
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  form.value = { name: '', category: 'strzyzenie', price: 100, duration_minutes: 45, buffer_minutes: 0, description: '', is_active: true, employee_ids: [] }
  showForm.value = true
}

function openEdit(s: Service) {
  editing.value = s
  form.value = { name: s.name, category: s.category, price: s.price, duration_minutes: s.duration_minutes, buffer_minutes: s.buffer_minutes, description: s.description || '', is_active: s.is_active, employee_ids: [...(s.employee_ids || [])] }
  showForm.value = true
}

async function save() {
  if (!salon.value) return
  saving.value = true
  try {
    const payload = { ...form.value, salon_id: salon.value.id }
    if (editing.value) await serviceApi.update(editing.value.id, payload)
    else await serviceApi.create(payload, salon.value.id)
    toast.success('Zapisano usługę.')
    showForm.value = false
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (!deleteTarget.value) return
  saving.value = true
  try {
    await serviceApi.remove(deleteTarget.value.id)
    toast.success('Usługa usunięta.')
    deleteTarget.value = null
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Usługi i cennik" subtitle="Zarządzaj ofertą swojego salonu.">
    <div class="mb-5 flex justify-end">
      <BaseButton variant="gold" size="sm" @click="openCreate"><Plus :size="15" /> Dodaj usługę</BaseButton>
    </div>

    <LoadingSpinner v-if="loading" />
    <div v-else class="card overflow-x-auto">
      <table class="w-full min-w-[680px] text-sm">
        <thead class="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
          <tr><th class="px-5 py-3">Usługa</th><th class="px-5 py-3">Kategoria</th><th class="px-5 py-3">Czas</th><th class="px-5 py-3">Cena</th><th class="px-5 py-3">Status</th><th class="px-5 py-3"></th></tr>
        </thead>
        <tbody class="divide-y divide-ink-100">
          <tr v-for="s in services" :key="s.id">
            <td class="px-5 py-3 font-medium">{{ s.name }}</td>
            <td class="px-5 py-3 text-ink-600">{{ SERVICE_CATEGORIES[s.category] || s.category }}</td>
            <td class="px-5 py-3 text-ink-600">{{ s.duration_minutes }} min</td>
            <td class="px-5 py-3 font-semibold">{{ price(s.price) }}</td>
            <td class="px-5 py-3"><span class="badge" :class="s.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-ink-100 text-ink-600'">{{ s.is_active ? 'Aktywna' : 'Ukryta' }}</span></td>
            <td class="px-5 py-3 text-right">
              <button class="mr-2 text-ink-500 hover:text-ink-900" @click="openEdit(s)"><Pencil :size="15" /></button>
              <button class="text-rose-500 hover:text-rose-700" @click="deleteTarget = s"><Trash2 :size="15" /></button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <Teleport to="body">
      <div v-if="showForm" class="fixed inset-0 z-[90] grid place-items-center bg-ink-950/50 p-4 backdrop-blur-sm" @click.self="showForm = false">
        <div class="w-full max-w-lg rounded-3xl bg-white p-6 shadow-lift">
          <h3 class="font-display text-xl font-bold">{{ editing ? 'Edytuj usługę' : 'Nowa usługa' }}</h3>
          <div class="mt-4 grid gap-3 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="label">Nazwa *</label>
              <input v-model="form.name" class="input" placeholder="Strzyżenie męskie" />
            </div>
            <div>
              <label class="label">Kategoria</label>
              <select v-model="form.category" class="input">
                <option v-for="(label, key) in SERVICE_CATEGORIES" :key="key" :value="key">{{ label }}</option>
              </select>
            </div>
            <div>
              <label class="label">Cena (zł)</label>
              <input v-model.number="form.price" type="number" min="0" class="input" />
            </div>
            <div>
              <label class="label">Czas trwania (min)</label>
              <input v-model.number="form.duration_minutes" type="number" min="5" step="5" class="input" />
            </div>
            <div>
              <label class="label">Bufor (min)</label>
              <input v-model.number="form.buffer_minutes" type="number" min="0" step="5" class="input" />
            </div>
            <div class="sm:col-span-2">
              <label class="label">Opis</label>
              <textarea v-model="form.description" rows="2" class="input" />
            </div>
            <label class="flex items-center gap-2 text-sm">
              <input v-model="form.is_active" type="checkbox" class="h-4 w-4 rounded" /> Aktywna w rezerwacjach
            </label>
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <BaseButton variant="outline" size="sm" @click="showForm = false">Anuluj</BaseButton>
            <BaseButton variant="gold" size="sm" :loading="saving" @click="save">Zapisz</BaseButton>
          </div>
        </div>
      </div>
    </Teleport>

    <ConfirmDialog :open="!!deleteTarget" title="Usunąć usługę?" :message="deleteTarget?.name" confirm-label="Usuń" danger :loading="saving" @confirm="remove" @cancel="deleteTarget = null" />
  </DashboardLayout>
</template>
