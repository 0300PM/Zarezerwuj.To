<script setup lang="ts">
definePageMeta({ layout: 'public-layout' });

const route = useRoute();
const api = useApi();
const { showFlash } = useFlash();
const slug = route.params.slug as string;

interface BookingPage {
  brand_name: string;
  branches: { public_id: string; name: string }[];
  units: { public_id: string; name: string; branch_public_id: string }[];
  activities: { public_id: string; name: string; duration_minutes: number }[];
}

const page = ref<BookingPage | null>(null);
const slots = ref<{ starts_at: string; ends_at: string }[]>([]);
const form = reactive({
  branch_public_id: '',
  unit_public_id: '',
  activity_public_id: '',
  date: '',
  starts_at: '',
  first_name: '',
  last_name: '',
  email: '',
  phone_code: '+48',
  phone: '',
  note: '',
});

const seoConfig = useRuntimeConfig();
const siteUrl = String(seoConfig.public.siteUrl ?? 'https://zarezerwuj.to').replace(/\/$/, '');

useSeo({
  title: `${slug} — rezerwacja online`,
  description: `Zarezerwuj termin online u ${slug}. Wybierz usługę, datę i godzinę, a potwierdzenie otrzymasz e-mailem.`,
  path: `/public-booking/${slug}`,
  robots: 'index, follow',
});

watch(
  page,
  (value) => {
    if (!value) {
      return;
    }

    useHead({
      title: `${value.brand_name} — rezerwacja online`,
      script: [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'LocalBusiness',
            name: value.brand_name,
            url: `${siteUrl}/public-booking/${slug}`,
            makesOffer: value.activities.map((activity) => ({
              '@type': 'Offer',
              name: activity.name,
              description: `Czas trwania: ${activity.duration_minutes} min`,
            })),
          }),
        },
      ],
    });
  },
  { immediate: true },
);

const loadSlots = async () => {
  if (!form.unit_public_id || !form.activity_public_id || !form.date) {
    slots.value = [];
    return;
  }

  const response = await api.get<{ data: { starts_at: string; ends_at: string }[] }>('/api/booking-options/slots', {
    unit_id: form.unit_public_id,
    activity_id: form.activity_public_id,
    date: form.date,
  });

  slots.value = response.data;
};

const submit = async () => {
  try {
    const response = await api.post<{ public_token: string }>(`/api/public-booking/${slug}/bookings`, {
      branch_public_id: form.branch_public_id,
      unit_public_id: form.unit_public_id,
      activity_public_id: form.activity_public_id,
      starts_at: form.starts_at,
      note: form.note,
      customer: {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone_code: form.phone_code,
        phone: form.phone,
      },
    });

    await navigateTo(`/public-booking/${slug}/booking/${response.public_token}`);
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }
};

onMounted(async () => {
  page.value = await api.get<BookingPage>(`/api/public-booking/${slug}`);
});
</script>

<template>
  <section class="mx-auto max-w-3xl px-5 py-12">
    <h1 class="text-3xl font-bold tracking-tight">{{ page?.brand_name ?? slug }}</h1>
    <p class="mt-2 text-sm text-ink-500 dark:text-ink-300">Wybierz termin i zostaw kontakt — potwierdzenie dostaniesz e-mailem.</p>

    <BaseCard v-if="page" class="mt-8" title="Nowa rezerwacja">
      <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="submit">
        <FormField label="Oddział" for-id="pb-branch">
          <BaseSelect
            id="pb-branch"
            v-model="form.branch_public_id"
            :options="page.branches.map((item) => ({ value: item.public_id, label: item.name }))"
            placeholder="Wybierz"
          />
        </FormField>
        <FormField label="Jednostka" for-id="pb-unit">
          <BaseSelect
            id="pb-unit"
            v-model="form.unit_public_id"
            :options="
              page.units
                .filter((unit) => (form.branch_public_id ? unit.branch_public_id === form.branch_public_id : true))
                .map((item) => ({ value: item.public_id, label: item.name }))
            "
            placeholder="Wybierz"
          />
        </FormField>
        <FormField label="Aktywność" for-id="pb-activity">
          <BaseSelect
            id="pb-activity"
            v-model="form.activity_public_id"
            :options="page.activities.map((item) => ({ value: item.public_id, label: item.name }))"
            placeholder="Wybierz"
          />
        </FormField>
        <FormField label="Data" for-id="pb-date">
          <BaseInput id="pb-date" v-model="form.date" type="date" @change="loadSlots" />
        </FormField>

        <div class="sm:col-span-2">
          <p class="text-xs font-semibold uppercase tracking-[0.12em] text-ink-500">Wolne terminy</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="slot in slots"
              :key="slot.starts_at"
              type="button"
              class="rounded-full border px-3 py-1.5 text-xs font-semibold transition"
              :class="
                form.starts_at === slot.starts_at
                  ? 'border-moss-500 bg-moss-50 text-moss-700 dark:bg-moss-900/40 dark:text-moss-200'
                  : 'border-ink-200 text-ink-600 hover:border-moss-400 dark:border-ink-700 dark:text-ink-200'
              "
              @click="form.starts_at = slot.starts_at"
            >
              {{ slot.starts_at.slice(11, 16) }}
            </button>
          </div>
        </div>

        <FormField label="Imię" for-id="pb-first">
          <BaseInput id="pb-first" v-model="form.first_name" />
        </FormField>
        <FormField label="Nazwisko" for-id="pb-last">
          <BaseInput id="pb-last" v-model="form.last_name" />
        </FormField>
        <FormField label="E-mail" for-id="pb-email">
          <BaseInput id="pb-email" v-model="form.email" type="email" />
        </FormField>
        <FormField label="Telefon" for-id="pb-phone">
          <BaseInput id="pb-phone" v-model="form.phone" />
        </FormField>

        <div class="sm:col-span-2">
          <BaseButton type="submit" block>Zarezerwuj</BaseButton>
        </div>
      </form>
    </BaseCard>
  </section>
</template>
