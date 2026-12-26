<script setup lang="ts">
defineProps<{ label: string; error?: string | null; hint?: string | null; forId?: string }>();
</script>

<template>
  <div class="space-y-1.5">
    <label :for="forId" class="block text-xs font-semibold uppercase tracking-[0.12em] text-ink-500 dark:text-ink-300">
      {{ label }}
    </label>
    <slot />
    <p v-if="error" class="text-xs font-medium text-clay-600 dark:text-clay-300">{{ error }}</p>
    <p v-else-if="hint" class="text-xs text-ink-400 dark:text-ink-400">{{ hint }}</p>
  </div>
</template>
