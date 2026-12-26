<script setup lang="ts">
const model = defineModel<string | number | null>();

defineProps<{ id?: string; options: { value: string | number; label: string }[]; placeholder?: string; disabled?: boolean }>();
</script>

<template>
  <select
    :id="id"
    v-model="model"
    :disabled="disabled"
    class="w-full appearance-none rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 transition focus:border-moss-400 focus:outline-none focus:ring-2 focus:ring-moss-100 disabled:opacity-60 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-50 dark:focus:ring-moss-900"
  >
    <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
    <option v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</option>
  </select>
</template>
