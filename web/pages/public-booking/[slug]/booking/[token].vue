<script setup lang="ts">
definePageMeta({ layout: 'public-layout' });

const route = useRoute();
const api = useApi();
const slug = route.params.slug as string;
const token = route.params.token as string;

interface BookingDetail {
  public_token: string;
  starts_at: string;
  ends_at: string;
  status: string;
  branch: { name: string } | null;
  activity: { name: string } | null;
}

const booking = ref<BookingDetail | null>(null);

useHead({ title: 'Potwierdzenie rezerwacji' });

onMounted(async () => {
  booking.value = await api.get<BookingDetail>(`/api/public-booking/${slug}/booking/${token}`);
});
</script>

<template>
  <section class="mx-auto max-w-2xl px-5 py-12">
    <h1 class="text-2xl font-bold tracking-tight">Rezerwacja potwierdzona</h1>

    <BaseCard v-if="booking" class="mt-6" title="Szczegóły">
      <dl class="grid gap-3 text-sm">
        <div class="flex justify-between gap-4">
          <dt class="text-ink-500 dark:text-ink-300">Termin</dt>
          <dd class="font-medium">{{ booking.starts_at }} – {{ booking.ends_at }}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-ink-500 dark:text-ink-300">Aktywność</dt>
          <dd class="font-medium">{{ booking.activity?.name ?? '—' }}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-ink-500 dark:text-ink-300">Oddział</dt>
          <dd class="font-medium">{{ booking.branch?.name ?? '—' }}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-ink-500 dark:text-ink-300">Status</dt>
          <dd class="font-medium">{{ booking.status }}</dd>
        </div>
      </dl>
    </BaseCard>
  </section>
</template>
