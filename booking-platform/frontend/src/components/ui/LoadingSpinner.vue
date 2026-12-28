<script setup lang="ts">
withDefaults(defineProps<{ label?: string }>(), { label: 'Ładowanie…' })
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-3 py-16 text-ink-400">
    <span class="h-8 w-8 animate-spin rounded-full border-2 border-ink-200 border-t-gold-500" />
    <span class="text-sm">{{ label }}</span>
  </div>
</template>
