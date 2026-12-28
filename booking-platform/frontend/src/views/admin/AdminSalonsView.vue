<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { BadgeCheck, Star } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { adminApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import type { AdminSalon } from '@/types'

const toast = useToast()
const salons = ref<AdminSalon[]>([])
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    const data = await adminApi.salons({ size: 100 })
    salons.value = data.items
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

async function verify(s: AdminSalon) {
  try {
    await adminApi.verifySalon(s.id, !s.is_verified)
    toast.success(s.is_verified ? 'Weryfikacja cofnięta.' : 'Salon zweryfikowany.')
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}

async function promote(s: AdminSalon) {
  try {
    await adminApi.promoteSalon(s.id, !s.is_promoted)
    toast.success('Zaktualizowano wyróżnienie.')
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Salony" subtitle="Weryfikuj i wyróżniaj salony na platformie.">
    <LoadingSpinner v-if="loading" />
    <div v-else class="card overflow-x-auto">
      <table class="w-full min-w-[680px] text-sm">
        <thead class="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
          <tr><th class="px-5 py-3">Salon</th><th class="px-5 py-3">Miasto</th><th class="px-5 py-3">Ocena</th><th class="px-5 py-3">Status</th><th class="px-5 py-3"></th></tr>
        </thead>
        <tbody class="divide-y divide-ink-100">
          <tr v-for="s in salons" :key="s.id">
            <td class="px-5 py-3 font-medium">{{ s.name }}</td>
            <td class="px-5 py-3 text-ink-600">{{ s.city }}</td>
            <td class="px-5 py-3"><span class="flex items-center gap-1"><Star :size="13" class="fill-gold-400 text-gold-400" /> {{ s.rating_avg.toFixed(1) }}</span></td>
            <td class="px-5 py-3">
              <span class="badge" :class="s.is_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'">{{ s.is_verified ? 'Zweryfikowany' : 'Oczekuje' }}</span>
              <span v-if="s.is_promoted" class="badge-gold ml-1">★</span>
            </td>
            <td class="px-5 py-3 text-right">
              <BaseButton variant="outline" size="sm" class="mr-2" @click="verify(s)"><BadgeCheck :size="14" /> {{ s.is_verified ? 'Cofnij' : 'Weryfikuj' }}</BaseButton>
              <BaseButton variant="ghost" size="sm" @click="promote(s)"><Star :size="14" /></BaseButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </DashboardLayout>
</template>
