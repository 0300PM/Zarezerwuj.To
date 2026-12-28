<script setup lang="ts">
import { onMounted, ref } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import EmptyState from '@/components/ui/EmptyState.vue'
import SalonCard from '@/components/booking/SalonCard.vue'
import { clientApi } from '@/services/api'

const items = ref<any[]>([])
const loading = ref(true)

onMounted(async () => {
  try {
    items.value = await clientApi.favorites()
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <DashboardLayout title="Ulubione salony" subtitle="Twoje zapisane miejsca.">
    <LoadingSpinner v-if="loading" />
    <div v-else-if="items.length" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <SalonCard v-for="s in items" :key="s.id" :salon="s" />
    </div>
    <EmptyState v-else title="Brak ulubionych" description="Dodaj salony do ulubionych, aby szybko do nich wrócić.">
      <RouterLink to="/szukaj" class="btn-gold btn-sm">Przeglądaj salony</RouterLink>
    </EmptyState>
  </DashboardLayout>
</template>
