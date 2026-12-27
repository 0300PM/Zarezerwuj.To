<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Jednostki — Zarezerwuj.To', description: 'Zarządzaj jednostkami, godzinami pracy i nieobecnościami.', robots: 'noindex, nofollow' });

const api = useApi();
const { showFlash } = useFlash();

const items = ref<{ public_id: string; name: string; branch: string | null }[]>([]);
const branches = ref<{ id: number; name: string }[]>([]);
const meta = ref({ current_page: 1, last_page: 1, total: 0 });
const form = reactive<{ name: string; branch_id: number | null; is_active: boolean }>({
  name: '',
  branch_id: null,
  is_active: true,
});

const branchOptions = computed(() => branches.value.map((branch) => ({ value: branch.id, label: branch.name })));

const load = async (page = 1) => {
  const response = await api.get<{ data: typeof items.value; meta: typeof meta.value }>('/api/units', { page });

  items.value = response.data;
  meta.value = response.meta;
};

const submit = async () => {
  try {
    await api.post('/api/units', { ...form });
    showFlash('Jednostka dodana.');
    form.name = '';
    await load(meta.value.current_page);
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }
};

onMounted(async () => {
  await load();
  branches.value = (await api.get<{ data: { id: number; name: string }[] }>('/api/branches')).data;
});
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">Jednostki</h1>

    <BaseCard title="Nowa jednostka">
      <form class="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" @submit.prevent="submit">
        <FormField label="Nazwa" for-id="unit-name">
          <BaseInput id="unit-name" v-model="form.name" placeholder="np. Gabinet 1" />
        </FormField>
        <FormField label="Oddział" for-id="unit-branch">
          <BaseSelect id="unit-branch" v-model="form.branch_id" :options="branchOptions" placeholder="Wybierz oddział" />
        </FormField>
        <BaseButton type="submit">Dodaj</BaseButton>
      </form>
    </BaseCard>

    <BaseCard title="Lista jednostek">
      <EmptyState v-if="items.length === 0" title="Brak jednostek" description="Jednostki należą do oddziału i mają własne godziny pracy." />
      <ul v-else class="divide-y divide-ink-100 dark:divide-ink-800">
        <li v-for="item in items" :key="item.public_id" class="flex items-center justify-between gap-3 py-3">
          <div>
            <p class="text-sm font-semibold">{{ item.name }}</p>
            <p class="text-xs text-ink-500 dark:text-ink-300">{{ item.branch ?? '—' }}</p>
          </div>
        </li>
      </ul>
      <Pagination :current-page="meta.current_page" :last-page="meta.last_page" :total="meta.total" @change="load" />
    </BaseCard>
  </div>
</template>
