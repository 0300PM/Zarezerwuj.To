<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Kalendarz — Zarezerwuj.To', description: 'Połącz kalendarz Google i wybierz kalendarz na rezerwacje.', robots: 'noindex, nofollow' });

interface CalendarPage {
  integration: { id: number; email: string | null; is_active: boolean } | null;
  calendars: { id: string; summary: string; primary?: boolean }[];
  connection_error: string | null;
}

const api = useApi();
const config = useRuntimeConfig();
const { showFlash } = useFlash();

const page = ref<CalendarPage | null>(null);

const load = async () => {
  page.value = await api.get<CalendarPage>('/api/integrations/calendar');
};

const connect = () => {
  window.location.href = `${config.public.apiBase as string}/api/integrations/calendar/google`;
};

const select = async (integrationId: number, calendarId: string) => {
  try {
    await api.post(`/api/integrations/calendar/${integrationId}/select`, { calendar_id: calendarId });
    showFlash('Kalendarz wybrany.');
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }
};

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">Kalendarz</h1>

    <BaseCard title="Google Calendar">
      <div v-if="page?.integration" class="space-y-4">
        <p class="text-sm text-ink-600 dark:text-ink-300">
          Połączone konto: <span class="font-semibold">{{ page.integration.email ?? '—' }}</span>
        </p>
        <p v-if="page.connection_error" class="text-sm text-clay-600 dark:text-clay-300">
          Połączenie wymaga ponownej autoryzacji.
        </p>
        <ul class="divide-y divide-ink-100 dark:divide-ink-800">
          <li v-for="calendar in page.calendars" :key="calendar.id" class="flex items-center justify-between gap-3 py-3">
            <span class="text-sm">{{ calendar.summary }}</span>
            <BaseButton variant="outline" @click="select(page.integration.id, calendar.id)">Wybierz</BaseButton>
          </li>
        </ul>
      </div>
      <EmptyState v-else title="Brak połączonego kalendarza" description="Połącz Google Calendar, aby rezerwacje trafiały do kalendarza.">
        <BaseButton @click="connect">Połącz kalendarz</BaseButton>
      </EmptyState>
    </BaseCard>
  </div>
</template>
