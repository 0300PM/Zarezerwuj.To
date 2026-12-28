<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ShieldOff, ShieldCheck } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { adminApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { useFormat } from '@/composables/useFormat'
import type { AdminUser } from '@/types'

const toast = useToast()
const { formatDate } = useFormat()
const users = ref<AdminUser[]>([])
const loading = ref(true)
const query = ref('')

async function load() {
  loading.value = true
  try {
    const data = await adminApi.users({ size: 100 })
    users.value = data.items
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

async function toggleBlock(u: AdminUser) {
  try {
    if (u.is_blocked) await adminApi.unblockUser(u.id)
    else await adminApi.blockUser(u.id, 'Decyzja administratora')
    toast.success(u.is_blocked ? 'Konto odblokowane.' : 'Konto zablokowane.')
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Użytkownicy" subtitle="Zarządzaj kontami na platformie.">
    <input v-model="query" class="input mb-4 max-w-sm" placeholder="Szukaj po e-mailu lub nazwisku…" />
    <LoadingSpinner v-if="loading" />
    <div v-else class="card overflow-x-auto">
      <table class="w-full min-w-[680px] text-sm">
        <thead class="bg-ink-50 text-left text-xs uppercase tracking-wide text-ink-500">
          <tr><th class="px-5 py-3">Użytkownik</th><th class="px-5 py-3">Rola</th><th class="px-5 py-3">Rejestracja</th><th class="px-5 py-3">Status</th><th class="px-5 py-3"></th></tr>
        </thead>
        <tbody class="divide-y divide-ink-100">
          <tr v-for="u in users.filter((x) => (x.full_name + x.email).toLowerCase().includes(query.toLowerCase()))" :key="u.id">
            <td class="px-5 py-3"><p class="font-medium">{{ u.full_name }}</p><p class="text-xs text-ink-500">{{ u.email }}</p></td>
            <td class="px-5 py-3"><span class="badge-muted">{{ u.role }}</span></td>
            <td class="px-5 py-3 text-ink-600">{{ formatDate(u.created_at) }}</td>
            <td class="px-5 py-3"><span class="badge" :class="u.is_blocked ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-800'">{{ u.is_blocked ? 'Zablokowany' : 'Aktywny' }}</span></td>
            <td class="px-5 py-3 text-right">
              <BaseButton variant="outline" size="sm" @click="toggleBlock(u)">
                <component :is="u.is_blocked ? ShieldCheck : ShieldOff" :size="14" /> {{ u.is_blocked ? 'Odblokuj' : 'Zablokuj' }}
              </BaseButton>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </DashboardLayout>
</template>
