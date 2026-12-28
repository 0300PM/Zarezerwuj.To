<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { MapPin, Scissors, CalendarDays, Search } from 'lucide-vue-next'
import { SERVICE_CATEGORIES } from '@/composables/useFormat'

const router = useRouter()
const city = ref('')
const category = ref('')
const date = ref('')

function submit() {
  const query: Record<string, string> = {}
  if (city.value.trim()) query.city = city.value.trim()
  if (category.value) query.service_category = category.value
  if (date.value) query.available_on = date.value
  router.push({ path: '/szukaj', query })
}
</script>

<template>
  <form class="rounded-3xl border border-ink-100 bg-white p-2 shadow-lift sm:p-3" @submit.prevent="submit">
    <div class="grid gap-2 sm:grid-cols-3 lg:grid-cols-[1.2fr_1fr_1fr_auto]">
      <label class="flex items-center gap-3 rounded-2xl bg-ink-50 px-4 py-3">
        <MapPin :size="18" class="shrink-0 text-gold-500" />
        <span class="min-w-0 flex-1">
          <span class="block text-[11px] font-semibold uppercase tracking-wide text-ink-400">Miasto lub kod pocztowy</span>
          <input v-model="city" type="text" placeholder="np. Warszawa" class="w-full bg-transparent text-sm font-medium text-ink-900 placeholder:text-ink-400 focus:outline-none" />
        </span>
      </label>

      <label class="flex items-center gap-3 rounded-2xl bg-ink-50 px-4 py-3">
        <Scissors :size="18" class="shrink-0 text-gold-500" />
        <span class="min-w-0 flex-1">
          <span class="block text-[11px] font-semibold uppercase tracking-wide text-ink-400">Rodzaj usługi</span>
          <select v-model="category" class="w-full bg-transparent text-sm font-medium text-ink-900 focus:outline-none">
            <option value="">Dowolna usługa</option>
            <option v-for="(label, key) in SERVICE_CATEGORIES" :key="key" :value="key">{{ label }}</option>
          </select>
        </span>
      </label>

      <label class="flex items-center gap-3 rounded-2xl bg-ink-50 px-4 py-3">
        <CalendarDays :size="18" class="shrink-0 text-gold-500" />
        <span class="min-w-0 flex-1">
          <span class="block text-[11px] font-semibold uppercase tracking-wide text-ink-400">Data wizyty</span>
          <input v-model="date" type="date" class="w-full bg-transparent text-sm font-medium text-ink-900 focus:outline-none" />
        </span>
      </label>

      <button type="submit" class="btn-gold h-full min-h-[52px] w-full lg:w-auto">
        <Search :size="18" /> Znajdź termin
      </button>
    </div>
  </form>
</template>
