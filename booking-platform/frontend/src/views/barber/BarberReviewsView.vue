<script setup lang="ts">
import { onMounted, ref } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import StarRating from '@/components/ui/StarRating.vue'
import { reviewApi, salonApi } from '@/services/api'
import { useFormat } from '@/composables/useFormat'
import type { Review } from '@/types'

const { formatDate } = useFormat()
const reviews = ref<Review[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    const salons = await salonApi.mine()
    if (salons[0]) reviews.value = await reviewApi.list({ salon_id: salons[0].id, limit: 100 })
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DashboardLayout title="Opinie klientów" subtitle="Przeglądaj oceny i opinie o Twoim salonie.">
    <LoadingSpinner v-if="loading" />
    <div v-else-if="reviews.length" class="space-y-4">
      <div v-for="r in reviews" :key="r.id" class="card p-5">
        <div class="flex items-center justify-between gap-3">
          <p class="font-semibold">{{ r.client_name || 'Klient' }}</p>
          <StarRating :value="r.rating" :size="14" />
        </div>
        <p class="mt-2 text-sm text-ink-600">{{ r.comment }}</p>
        <p class="mt-2 text-xs text-ink-400">{{ r.service_name }} · {{ formatDate(r.created_at) }}</p>
      </div>
    </div>
    <EmptyState v-else title="Brak opinii" description="Opinie pojawią się po zakończonych wizytach." />
  </DashboardLayout>
</template>
