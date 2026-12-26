<script setup lang="ts">
const model = defineModel<string | number | null>();

withDefaults(defineProps<{ type?: string; placeholder?: string; id?: string; disabled?: boolean }>(), {
  type: 'text',
});
</script>

<template>
  <input
    :id="id"
    v-model="model"
    :type="type"
    :placeholder="placeholder"
    :disabled="disabled"
    class="w-full rounded-xl border border-ink-200 bg-white px-3.5 py-2.5 text-sm text-ink-900 placeholder:text-ink-400 transition focus:border-moss-400 focus:outline-none focus:ring-2 focus:ring-moss-100 disabled:opacity-60 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-50 dark:focus:ring-moss-900"
  />
</template>
