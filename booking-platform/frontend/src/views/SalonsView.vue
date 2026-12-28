<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { MapPin } from 'lucide-vue-next'
import SalonCard from '@/components/booking/SalonCard.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import { salonApi } from '@/services/api'
import type { SalonCard as SalonCardType } from '@/types'
import { useSeo } from '@/composables/useSeo'

useSeo({
  title: 'Salony fryzjerskie i barber shopy w Polsce',
  description: 'Katalog salonów fryzjerskich i barber shopów w Polsce – opinie, cenniki, dostępne terminy.',
  path: '/salony',
})

const salons = ref<SalonCardType[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    const data = await salonApi.search({ sort: 'popular', size: 24, page: 1 })
    salons.value = data.items
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="container-page py-12">
    <div class="flex items-end justify-between gap-4">
      <div>
        <p class="text-sm font-semibold uppercase tracking-widest text-gold-600">Katalog</p>
        <h1 class="section-title mt-1">Salony i barber shopy</h1>
        <p class="mt-2 flex items-center gap-1.5 text-sm text-ink-500"><MapPin :size="15" class="text-gold-500" /> Przeglądaj najpopularniejsze miejsca w Polsce</p>
      </div>
      <RouterLink to="/szukaj" class="btn-outline btn-sm">Zaawansowana wyszukiwarka</RouterLink>
    </div>

    <LoadingSpinner v-if="loading" />
    <div v-else-if="salons.length" class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <SalonCard v-for="s in salons" :key="s.id" :salon="s" />
    </div>
    <EmptyState v-else class="mt-10" title="Brak salonów" description="Katalog jest pusty – dodaj pierwszy salon jako profesjonalista." />
  </div>
</template>
