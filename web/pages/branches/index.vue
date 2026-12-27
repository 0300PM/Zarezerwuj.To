<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Oddziały — Zarezerwuj.To', description: 'Zarządzaj oddziałami i godzinami pracy.', robots: 'noindex, nofollow' });

const api = useApi();
const { showFlash } = useFlash();

const items = ref<{ public_id: string; name: string; city: string | null; is_active: boolean }[]>([]);
const meta = ref({ current_page: 1, last_page: 1, total: 0 });
const form = reactive({ name: '', city: '', is_active: true });

const load = async (page = 1) => {
  const response = await api.get<{ data: typeof items.value; meta: typeof meta.value }>('/api/branches', { page });

  items.value = response.data;
  meta.value = response.meta;
};

const submit = async () => {
  try {
    await api.post('/api/branches', { ...form });
    showFlash('Oddział dodany.');
    form.name = '';
    form.city = '';
    await load(meta.value.current_page);
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }
};

const remove = async (publicId: string) => {
  try {
    await api.remove(`/api/branches/${publicId}`);
    showFlash('Oddział usunięty.');
    await load(meta.value.current_page);
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }
};

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">Oddziały</h1>

    <BaseCard title="Nowy oddział">
      <form class="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" @submit.prevent="submit">
        <FormField label="Nazwa" for-id="branch-name">
          <BaseInput id="branch-name" v-model="form.name" placeholder="np. Centrum" />
        </FormField>
        <FormField label="Miasto" for-id="branch-city">
          <BaseInput id="branch-city" v-model="form.city" placeholder="np. Warszawa" />
        </FormField>
        <BaseButton type="submit">Dodaj</BaseButton>
      </form>
    </BaseCard>

    <BaseCard title="Lista oddziałów">
      <EmptyState v-if="items.length === 0" title="Brak oddziałów" description="Dodaj oddział, aby przypisywać do niego jednostki." />
      <ul v-else class="divide-y divide-ink-100 dark:divide-ink-800">
        <li v-for="item in items" :key="item.public_id" class="flex items-center justify-between gap-3 py-3">
          <div>
            <p class="text-sm font-semibold">{{ item.name }}</p>
            <p class="text-xs text-ink-500 dark:text-ink-300">{{ item.city ?? '—' }}</p>
          </div>
          <BaseButton variant="ghost" @click="remove(item.public_id)">Usuń</BaseButton>
        </li>
      </ul>
      <Pagination :current-page="meta.current_page" :last-page="meta.last_page" :total="meta.total" @change="load" />
    </BaseCard>
  </div>
</template>
