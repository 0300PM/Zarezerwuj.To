<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Cennik — Zarezerwuj.To', description: 'Ustaw ceny usług dla jednostek i oddziałów.', robots: 'noindex, nofollow' });

interface PriceRow {
  id: number;
  price: string;
  unit: { public_id: string; name: string } | null;
  activity: { public_id: string; name: string } | null;
}

const api = useApi();
const { showFlash } = useFlash();

const page = ref<{
  default_currency_code: string | null;
  branches: { id: number; name: string }[];
  units: { id: number; branch_id: number; name: string }[];
  activities: { id: number; name: string }[];
  prices: PriceRow[];
}>({ default_currency_code: null, branches: [], units: [], activities: [], prices: [] });

const form = reactive<{ branch_id: number | null; unit_id: number | null; activity_id: number | null; price: string }>({
  branch_id: null,
  unit_id: null,
  activity_id: null,
  price: '',
});

const filteredUnits = computed(() =>
  page.value.units.filter((unit) => (form.branch_id ? unit.branch_id === form.branch_id : true)),
);

const load = async () => {
  page.value = await api.get('/api/prices');
};

const submit = async () => {
  try {
    await api.post('/api/prices', { ...form });
    showFlash('Cena zapisana.');
    form.price = '';
    await load();
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }
};

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">
      Ceny <span class="text-sm font-medium text-ink-400">{{ page.default_currency_code ?? '' }}</span>
    </h1>

    <BaseCard title="Nowa cena">
      <form class="grid gap-4 sm:grid-cols-4 sm:items-end" @submit.prevent="submit">
        <FormField label="Oddział" for-id="price-branch">
          <BaseSelect
            id="price-branch"
            v-model="form.branch_id"
            :options="page.branches.map((branch) => ({ value: branch.id, label: branch.name }))"
            placeholder="Wybierz"
          />
        </FormField>
        <FormField label="Jednostka" for-id="price-unit">
          <BaseSelect
            id="price-unit"
            v-model="form.unit_id"
            :options="filteredUnits.map((unit) => ({ value: unit.id, label: unit.name }))"
            placeholder="Wybierz"
          />
        </FormField>
        <FormField label="Aktywność" for-id="price-activity">
          <BaseSelect
            id="price-activity"
            v-model="form.activity_id"
            :options="page.activities.map((activity) => ({ value: activity.id, label: activity.name }))"
            placeholder="Wybierz"
          />
        </FormField>
        <FormField label="Cena" for-id="price-value">
          <BaseInput id="price-value" v-model="form.price" placeholder="0.00" />
        </FormField>
        <BaseButton type="submit">Zapisz</BaseButton>
      </form>
    </BaseCard>

    <BaseCard title="Cennik">
      <EmptyState v-if="page.prices.length === 0" title="Brak cen" description="Cena łączy jednostkę z aktywnością." />
      <table v-else class="w-full text-sm">
        <thead>
          <tr class="text-left text-xs uppercase tracking-[0.12em] text-ink-400">
            <th class="pb-2">Jednostka</th>
            <th class="pb-2">Aktywność</th>
            <th class="pb-2 text-right">Cena</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-ink-100 dark:divide-ink-800">
          <tr v-for="row in page.prices" :key="row.id">
            <td class="py-3 font-medium">{{ row.unit?.name ?? '—' }}</td>
            <td class="py-3">{{ row.activity?.name ?? '—' }}</td>
            <td class="py-3 text-right font-mono">{{ row.price }}</td>
          </tr>
        </tbody>
      </table>
    </BaseCard>
  </div>
</template>
