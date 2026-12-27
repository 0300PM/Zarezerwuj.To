<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Kraje — Zarezerwuj.To', description: 'Wybierz kraje obsługiwane w panelu.', robots: 'noindex, nofollow' });

interface Row {
  id: number;
  iso_alpha2: string;
  official_name: string;
  flag_emoji: string | null;
  is_active_for_user: boolean;
}

const api = useApi();
const { showFlash } = useFlash();

const rows = ref<Row[]>([]);
const meta = ref({ current_page: 1, last_page: 1, total: 0 });

const load = async (page = 1) => {
  const response = await api.get<{ data: Row[]; meta: typeof meta.value }>('/api/region/countries', { page });

  rows.value = response.data;
  meta.value = response.meta;
};

const toggle = async (row: Row) => {
  await api.patch('/api/region/countries/status', {
    scope: 'single',
    is_active: !row.is_active_for_user,
    country_ids: [row.id],
  });

  showFlash('Zaktualizowano.');
  await load(meta.value.current_page);
};

const setAll = async (isActive: boolean) => {
  await api.patch('/api/region/countries/status', { scope: 'all', is_active: isActive, country_ids: [] });
  showFlash('Zaktualizowano.');
  await load(meta.value.current_page);
};

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-2xl font-bold tracking-tight">Kraje</h1>
      <div class="flex gap-2">
        <BaseButton variant="outline" @click="setAll(true)">Włącz wszystkie</BaseButton>
        <BaseButton variant="ghost" @click="setAll(false)">Wyłącz wszystkie</BaseButton>
      </div>
    </header>

    <BaseCard>
      <ul class="divide-y divide-ink-100 dark:divide-ink-800">
        <li v-for="row in rows" :key="row.id" class="flex items-center justify-between gap-3 py-3">
          <span class="flex items-center gap-2 text-sm font-medium">
            <span>{{ row.flag_emoji }}</span>{{ row.official_name }}
          </span>
          <button
            type="button"
            class="rounded-full px-3 py-1.5 text-xs font-semibold transition"
            :class="
              row.is_active_for_user
                ? 'bg-moss-100 text-moss-700 dark:bg-moss-900/50 dark:text-moss-200'
                : 'bg-ink-100 text-ink-500 dark:bg-ink-800 dark:text-ink-300'
            "
            @click="toggle(row)"
          >
            {{ row.is_active_for_user ? 'Aktywny' : 'Nieaktywny' }}
          </button>
        </li>
      </ul>
      <Pagination :current-page="meta.current_page" :last-page="meta.last_page" :total="meta.total" @change="load" />
    </BaseCard>
  </div>
</template>
