<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Nieruchomości — Zarezerwuj.To', description: 'Zarządzaj nieruchomościami i cenami najmu.', robots: 'noindex, nofollow' });

interface PropertyRow {
  public_id: string;
  name: string;
  rental_type: string;
  city: string | null;
  price_per_night: string | null;
  price_per_month: string | null;
}

const api = useApi();
const { showFlash } = useFlash();

const items = ref<PropertyRow[]>([]);
const meta = ref({ current_page: 1, last_page: 1, total: 0 });

const form = reactive({
  name: '',
  rental_type: 'short_term',
  property_type: 'apartment',
  timezone: 'Europe/Warsaw',
  price_per_night: '',
  min_nights: 1,
  min_months: 1,
  utilities_included: false,
  is_active: true,
});

const load = async (page = 1) => {
  const response = await api.get<{ data: PropertyRow[]; meta: typeof meta.value }>('/api/properties', { page });

  items.value = response.data;
  meta.value = response.meta;
};

const submit = async () => {
  try {
    await api.post('/api/properties', { ...form });
    showFlash('Nieruchomość dodana.');
    form.name = '';
    await load(meta.value.current_page);
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }
};

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">Nieruchomości</h1>

    <BaseCard title="Nowa nieruchomość">
      <form class="grid gap-4 sm:grid-cols-3 sm:items-end" @submit.prevent="submit">
        <FormField label="Nazwa" for-id="property-name">
          <BaseInput id="property-name" v-model="form.name" placeholder="np. Apartament Mokotów" />
        </FormField>
        <FormField label="Typ najmu" for-id="property-rental">
          <BaseSelect
            id="property-rental"
            v-model="form.rental_type"
            :options="[
              { value: 'short_term', label: 'Krótkoterminowy' },
              { value: 'long_term', label: 'Długoterminowy' },
            ]"
          />
        </FormField>
        <FormField label="Cena za noc" for-id="property-price">
          <BaseInput id="property-price" v-model="form.price_per_night" placeholder="0.00" />
        </FormField>
        <BaseButton type="submit">Dodaj</BaseButton>
      </form>
    </BaseCard>

    <BaseCard title="Lista nieruchomości">
      <EmptyState v-if="items.length === 0" title="Brak nieruchomości" description="Dodaj pierwszą nieruchomość, aby przyjmować rezerwacje." />
      <ul v-else class="divide-y divide-ink-100 dark:divide-ink-800">
        <li v-for="item in items" :key="item.public_id" class="flex flex-wrap items-center justify-between gap-3 py-3">
          <div>
            <p class="text-sm font-semibold">{{ item.name }}</p>
            <p class="text-xs text-ink-500 dark:text-ink-300">
              {{ item.rental_type === 'short_term' ? 'krótkoterminowy' : 'długoterminowy' }}
              <span v-if="item.price_per_night"> · {{ item.price_per_night }} / noc</span>
              <span v-if="item.price_per_month"> · {{ item.price_per_month }} / mies.</span>
            </p>
          </div>
        </li>
      </ul>
      <Pagination :current-page="meta.current_page" :last-page="meta.last_page" :total="meta.total" @change="load" />
    </BaseCard>
  </div>
</template>
