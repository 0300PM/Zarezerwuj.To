<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Panel — Zarezerwuj.To', description: 'Zarządzaj rezerwacjami, usługami i dostępnością w panelu Zarezerwuj.To.', robots: 'noindex, nofollow' });

const { bookingMode, user } = useAuth();
const bookings = ref<{ data: { public_id: string; starts_at: string; status: string; activity: { name: string } | null }[] }>({
  data: [],
});
const loading = ref(true);
const api = useApi();

const load = async () => {
  loading.value = true;

  try {
    bookings.value = await api.get('/api/bookings');
  } catch {
    bookings.value = { data: [] };
  }

  loading.value = false;
};

onMounted(() => void load());

const cancelBooking = async (publicId: string) => {
  await api.post(`/api/bookings/${publicId}/cancel`);
  await load();
};
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-[0.14em] text-moss-600 dark:text-moss-300">Panel</p>
        <h1 class="mt-1 text-2xl font-bold tracking-tight">Cześć, {{ user?.name ?? 'gościu' }}</h1>
      </div>
      <p class="rounded-full bg-ink-100 px-3 py-1.5 text-xs font-semibold text-ink-600 dark:bg-ink-800 dark:text-ink-200">
        Tryb: {{ bookingMode === 'properties' ? 'nieruchomości' : 'usługi' }}
      </p>
    </header>

    <BaseCard title="Nadchodzące rezerwacje">
      <EmptyState v-if="!loading && bookings.data.length === 0" title="Brak rezerwacji" description="Gdy pojawią się pierwsze rezerwacje, zobaczysz je tutaj." />
      <ul v-else class="divide-y divide-ink-100 dark:divide-ink-800">
        <li v-for="booking in bookings.data" :key="booking.public_id" class="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p class="text-sm font-semibold">{{ booking.activity?.name ?? 'Rezerwacja' }}</p>
            <p class="text-xs text-ink-500 dark:text-ink-300">{{ booking.starts_at }} · {{ booking.status }}</p>
          </div>
          <BaseButton variant="outline" @click="cancelBooking(booking.public_id)">Anuluj</BaseButton>
        </li>
      </ul>
    </BaseCard>
  </div>
</template>
