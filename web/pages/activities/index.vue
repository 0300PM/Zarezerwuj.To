<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Usługi — Zarezerwuj.To', description: 'Zarządzaj usługami i czasem ich trwania.', robots: 'noindex, nofollow' });

const api = useApi();
const { showFlash } = useFlash();

const items = ref<{ public_id: string; name: string; duration_minutes: number; is_active: boolean }[]>([]);
const meta = ref({ current_page: 1, last_page: 1, total: 0 });
const form = reactive({ name: '', duration_minutes: 60, is_active: true });
const saving = ref(false);

const load = async (page = 1) => {
  const response = await api.get<{ data: typeof items.value; meta: typeof meta.value }>('/api/activities', { page });

  items.value = response.data;
  meta.value = response.meta;
};

const submit = async () => {
  saving.value = true;

  try {
    await api.post('/api/activities', { ...form });
    showFlash('Aktywność została dodana.');
    form.name = '';
    await load(meta.value.current_page);
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }

  saving.value = false;
};

const remove = async (publicId: string) => {
  await api.remove(`/api/activities/${publicId}`);
  showFlash('Aktywność usunięta.');
  await load(meta.value.current_page);
};

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">Aktywności</h1>

    <BaseCard title="Nowa aktywność">
      <form class="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end" @submit.prevent="submit">
        <FormField label="Nazwa" for-id="activity-name">
          <BaseInput id="activity-name" v-model="form.name" placeholder="np. Konsultacja" />
        </FormField>
        <FormField label="Czas (min)" for-id="activity-duration">
          <BaseInput id="activity-duration" v-model.number="form.duration_minutes" type="number" />
        </FormField>
        <BaseButton type="submit" :disabled="saving">Dodaj</BaseButton>
      </form>
    </BaseCard>

    <BaseCard title="Lista aktywności">
      <EmptyState v-if="items.length === 0" title="Brak aktywności" description="Dodaj pierwszą aktywność, aby móc tworzyć rezerwacje." />
      <ul v-else class="divide-y divide-ink-100 dark:divide-ink-800">
        <li v-for="item in items" :key="item.public_id" class="flex items-center justify-between gap-3 py-3">
          <div>
            <p class="text-sm font-semibold">{{ item.name }}</p>
            <p class="text-xs text-ink-500 dark:text-ink-300">{{ item.duration_minutes }} min</p>
          </div>
          <BaseButton variant="ghost" @click="remove(item.public_id)">Usuń</BaseButton>
        </li>
      </ul>
      <Pagination :current-page="meta.current_page" :last-page="meta.last_page" :total="meta.total" @change="load" />
    </BaseCard>
  </div>
</template>
