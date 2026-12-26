<script setup lang="ts">
withDefaults(defineProps<{ title?: string; subtitle?: string; padded?: boolean }>(), {
  padded: true,
});
</script>

<template>
  <section class="surface-card">
    <header v-if="title" class="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-6 py-5 dark:border-ink-800">
      <div>
        <h2 class="text-base font-semibold tracking-tight text-ink-900 dark:text-ink-50">{{ title }}</h2>
        <p v-if="subtitle" class="mt-1 text-sm text-ink-500 dark:text-ink-300">{{ subtitle }}</p>
      </div>
      <slot name="actions" />
    </header>
    <div :class="padded ? 'px-6 py-5' : ''">
      <slot />
    </div>
  </section>
</template>
