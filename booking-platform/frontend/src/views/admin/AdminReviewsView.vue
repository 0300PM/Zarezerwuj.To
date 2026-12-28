<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Check, Trash2 } from 'lucide-vue-next'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import StarRating from '@/components/ui/StarRating.vue'
import { adminApi, reviewApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { useFormat } from '@/composables/useFormat'
import type { Review } from '@/types'

const toast = useToast()
const { formatDate } = useFormat()
const reviews = ref<Review[]>([])
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    reviews.value = await adminApi.reviews()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    loading.value = false
  }
}

async function approve(r: Review) {
  try {
    await adminApi.setReviewStatus(r.id, 'published')
    toast.success('Opinia zatwierdzona.')
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}

async function remove(r: Review) {
  try {
    await reviewApi.remove(r.id)
    toast.success('Opinia usunięta.')
    await load()
  } catch (e) {
    toast.error(apiErrorMessage(e))
  }
}

onMounted(load)
</script>

<template>
  <DashboardLayout title="Moderacja opinii" subtitle="Zatwierdzaj lub usuwaj zgłoszone opinie.">
    <LoadingSpinner v-if="loading" />
    <div v-else-if="reviews.length" class="space-y-4">
      <div v-for="r in reviews" :key="r.id" class="card p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="font-semibold">{{ r.client_name || 'Klient' }}</p>
            <p class="text-xs text-ink-400">{{ r.service_name }} · {{ formatDate(r.created_at) }}</p>
          </div>
          <StarRating :value="r.rating" :size="14" />
        </div>
        <p class="mt-2 text-sm text-ink-600">{{ r.comment }}</p>
        <div class="mt-3 flex gap-2">
          <span class="badge-muted">{{ r.status }}</span>
          <BaseButton variant="gold" size="sm" @click="approve(r)"><Check :size="14" /> Zatwierdź</BaseButton>
          <BaseButton variant="outline" size="sm" @click="remove(r)"><Trash2 :size="14" /> Usuń</BaseButton>
        </div>
      </div>
    </div>
    <EmptyState v-else title="Brak opinii do moderacji" />
  </DashboardLayout>
</template>
