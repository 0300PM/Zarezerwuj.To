<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { MapPin, SlidersHorizontal, X, Navigation, Star } from 'lucide-vue-next'
import SalonCard from '@/components/booking/SalonCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { salonApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import type { SalonCard as SalonCardType } from '@/types'
import { SALON_TYPES, SERVICE_CATEGORIES } from '@/composables/useFormat'
import { useSeo } from '@/composables/useSeo'

const route = useRoute()
const router = useRouter()

useSeo({
  title: 'Znajdź fryzjera – wyszukiwarka salonów i barber shopów',
  description: 'Przeszukaj salony fryzjerskie i barber shopy: filtruj po mieście, odległości, cenie, ocenie i dostępności terminu.',
  path: '/szukaj',
})

const items = ref<SalonCardType[]>([])
const total = ref(0)
const page = ref(1)
const pages = ref(1)
const loading = ref(false)
const error = ref('')
const geoStatus = ref('')
const showFilters = ref(false)

const filters = ref({
  city: '',
  query: '',
  service_category: '',
  salon_type: '',
  min_price: '',
  max_price: '',
  min_rating: '',
  available_on: '',
  max_distance_km: '',
  sort: 'rating',
  lat: null as number | null,
  lng: null as number | null,
})

const size = 9

function readQuery() {
  const q = route.query
  filters.value.city = (q.city as string) || ''
  filters.value.query = (q.query as string) || ''
  filters.value.service_category = (q.service_category as string) || ''
  filters.value.salon_type = (q.salon_type as string) || ''
  filters.value.min_price = (q.min_price as string) || ''
  filters.value.max_price = (q.max_price as string) || ''
  filters.value.min_rating = (q.min_rating as string) || ''
  filters.value.available_on = (q.available_on as string) || ''
  filters.value.max_distance_km = (q.max_distance_km as string) || ''
  filters.value.sort = (q.sort as string) || 'rating'
  page.value = Number(q.page) || 1
}

function buildParams() {
  const params: Record<string, unknown> = { page: page.value, size, sort: filters.value.sort }
  Object.entries(filters.value).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined && k !== 'sort') params[k] = v
  })
  return params
}

async function search() {
  loading.value = true
  error.value = ''
  try {
    const data = await salonApi.search(buildParams() as never)
    items.value = data.items
    total.value = data.total
    pages.value = data.pages
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  page.value = 1
  const query: Record<string, string> = {}
  Object.entries(filters.value).forEach(([k, v]) => {
    if (v !== '' && v !== null && v !== undefined) query[k] = String(v)
  })
  router.replace({ path: '/szukaj', query })
}

function resetFilters() {
  filters.value = { city: '', query: '', service_category: '', salon_type: '', min_price: '', max_price: '', min_rating: '', available_on: '', max_distance_km: '', sort: 'rating', lat: null, lng: null }
  applyFilters()
}

function useMyLocation() {
  if (!navigator.geolocation) {
    geoStatus.value = 'Twoja przeglądarka nie udostępnia lokalizacji.'
    return
  }
  geoStatus.value = 'Ustalam lokalizację…'
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      filters.value.lat = Number(pos.coords.latitude.toFixed(5))
      filters.value.lng = Number(pos.coords.longitude.toFixed(5))
      if (!filters.value.max_distance_km) filters.value.max_distance_km = '15'
      geoStatus.value = 'Lokalizacja ustalona – sortujemy po odległości.'
      applyFilters()
    },
    () => {
      geoStatus.value = 'Nie udało się ustalić lokalizacji.'
    },
  )
}

function goPage(p: number) {
  page.value = p
  const query = { ...route.query, page: String(p) }
  router.replace({ path: '/szukaj', query })
  search()
}

const activeFilterCount = computed(() => {
  const f = filters.value
  return [f.city, f.query, f.service_category, f.salon_type, f.min_price, f.max_price, f.min_rating, f.available_on, f.max_distance_km].filter(Boolean).length
})

watch(
  () => route.query,
  () => {
    readQuery()
    search()
  },
  { immediate: false },
)

onMounted(() => {
  readQuery()
  search()
})
</script>

<template>
  <div class="container-page py-10">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="font-display text-2xl font-bold sm:text-4xl">Znajdź fryzjera</h1>
        <p class="mt-1 text-sm text-ink-500">
          <template v-if="!loading">{{ total }} {{ total === 1 ? 'salon' : 'salonów' }} spełnia Twoje kryteria</template>
          <template v-else>Szukamy najlepszych dopasowań…</template>
        </p>
      </div>
      <div class="flex w-full gap-2 sm:w-auto">
        <BaseButton variant="outline" size="sm" class="flex-1 sm:flex-none" @click="showFilters = !showFilters">
          <SlidersHorizontal :size="15" /> Filtry
          <span v-if="activeFilterCount" class="badge-gold">{{ activeFilterCount }}</span>
        </BaseButton>
        <select v-model="filters.sort" class="input w-full max-w-none py-2 text-sm sm:w-auto sm:max-w-[190px]" @change="applyFilters">
          <option value="rating">Najwyżej oceniane</option>
          <option value="price_asc">Cena rosnąco</option>
          <option value="price_desc">Cena malejąco</option>
          <option value="popular">Najpopularniejsze</option>
          <option value="distance">Najbliżej</option>
        </select>
      </div>
    </div>

    <div class="mt-6 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)]">
      <!-- FILTRY -->
      <aside :class="['space-y-5', showFilters ? 'block' : 'hidden lg:block']">
        <div class="card space-y-4 p-5">
          <div>
            <label class="label">Miasto lub kod pocztowy</label>
            <input v-model="filters.city" class="input" placeholder="np. Kraków" @keyup.enter="applyFilters" />
          </div>
          <div>
            <label class="label">Nazwa salonu</label>
            <input v-model="filters.query" class="input" placeholder="np. Złota Brzytwa" @keyup.enter="applyFilters" />
          </div>
          <div>
            <label class="label">Rodzaj usługi</label>
            <select v-model="filters.service_category" class="input">
              <option value="">Wszystkie</option>
              <option v-for="(label, key) in SERVICE_CATEGORIES" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          <div>
            <label class="label">Typ miejsca</label>
            <select v-model="filters.salon_type" class="input">
              <option value="">Wszystkie</option>
              <option v-for="(label, key) in SALON_TYPES" :key="key" :value="key">{{ label }}</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="label">Cena od</label>
              <input v-model="filters.min_price" type="number" min="0" class="input" placeholder="0" />
            </div>
            <div>
              <label class="label">Cena do</label>
              <input v-model="filters.max_price" type="number" min="0" class="input" placeholder="300" />
            </div>
          </div>
          <div>
            <label class="label">Minimalna ocena</label>
            <select v-model="filters.min_rating" class="input">
              <option value="">Dowolna</option>
              <option value="3">3,0 i więcej</option>
              <option value="4">4,0 i więcej</option>
              <option value="4.5">4,5 i więcej</option>
            </select>
          </div>
          <div>
            <label class="label">Dostępność w dniu</label>
            <input v-model="filters.available_on" type="date" class="input" />
          </div>

          <div class="rounded-2xl bg-ink-50 p-3">
            <button class="flex w-full items-center gap-2 text-sm font-semibold text-ink-800" @click="useMyLocation">
              <Navigation :size="15" class="text-gold-600" /> Użyj mojej lokalizacji
            </button>
            <div class="mt-3">
              <label class="label">Maks. odległość (km)</label>
              <input v-model="filters.max_distance_km" type="number" min="1" class="input" placeholder="np. 10" />
            </div>
            <p v-if="geoStatus" class="mt-2 text-xs text-ink-500">{{ geoStatus }}</p>
          </div>

          <div class="flex gap-2">
            <BaseButton variant="gold" size="sm" block @click="applyFilters">Zastosuj</BaseButton>
            <BaseButton variant="outline" size="sm" @click="resetFilters"><X :size="14" /></BaseButton>
          </div>
        </div>
      </aside>

      <!-- WYNIKI -->
      <div>
        <div v-if="error" class="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{{ error }}</div>

        <div v-if="loading" class="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
          <div v-for="i in 6" :key="i" class="card h-80 animate-pulse bg-ink-50" />
        </div>

        <div v-else-if="items.length" class="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
          <SalonCard v-for="s in items" :key="s.id" :salon="s" />
        </div>

        <EmptyState v-else title="Brak wyników" description="Spróbuj zmienić miasto, kategorię lub poszerzyć zakres cenowy.">
          <BaseButton variant="outline" size="sm" @click="resetFilters">Wyczyść filtry</BaseButton>
        </EmptyState>

        <div v-if="pages > 1" class="mt-10 flex items-center justify-center gap-2">
          <BaseButton variant="outline" size="sm" :disabled="page <= 1" @click="goPage(page - 1)">Poprzednia</BaseButton>
          <span class="px-3 text-sm text-ink-500">Strona {{ page }} z {{ pages }}</span>
          <BaseButton variant="outline" size="sm" :disabled="page >= pages" @click="goPage(page + 1)">Następna</BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>
