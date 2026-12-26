<script setup lang="ts">
defineProps<{ title: string; description?: string }>();
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-ink-200 px-6 py-12 text-center dark:border-ink-700">
    <p class="text-sm font-semibold text-ink-700 dark:text-ink-100">{{ title }}</p>
    <p v-if="description" class="max-w-sm text-sm text-ink-500 dark:text-ink-300">{{ description }}</p>
    <div class="pt-2">
      <slot />
    </div>
  </div>
</template>
