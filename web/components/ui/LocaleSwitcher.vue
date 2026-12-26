<script setup lang="ts">
const api = useApi();
const locale = useState<string>('locale', () => 'pl-PL');

const options = [
  { value: 'pl-PL', label: 'Polski' },
  { value: 'en-US', label: 'English' },
  { value: 'de-DE', label: 'Deutsch' },
  { value: 'cs-CZ', label: 'Čeština' },
  { value: 'sk-SK', label: 'Slovenčina' },
  { value: 'uk-UA', label: 'Українська' },
  { value: 'ru-RU', label: 'Русский' },
  { value: 'es-ES', label: 'Español' },
  { value: 'fr-FR', label: 'Français' },
  { value: 'it-IT', label: 'Italiano' },
  { value: 'nl-NL', label: 'Nederlands' },
  { value: 'pt-PT', label: 'Português' },
  { value: 'pt-BR', label: 'Português (BR)' },
];

const change = async (value: string) => {
  locale.value = value;
  await api.post('/api/locale', { locale: value });
};
</script>

<template>
  <select
    :value="locale"
    class="rounded-full border border-ink-200 bg-transparent px-3 py-1.5 text-xs font-semibold text-ink-600 transition hover:border-moss-400 focus:outline-none dark:border-ink-700 dark:text-ink-200"
    @change="change(($event.target as HTMLSelectElement).value)"
  >
    <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
  </select>
</template>
