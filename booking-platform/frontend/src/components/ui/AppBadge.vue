<script setup lang="ts">
defineProps<{ tone?: 'gold' | 'ink' | 'muted' | 'green' | 'red' | 'amber'; label?: string }>()
</script>

<template>
  <span
    :class="[
      'badge',
      tone === 'gold' ? 'bg-gold-100 text-gold-700' : tone === 'ink' ? 'bg-ink-900 text-white' : tone === 'muted' ? 'bg-ink-100 text-ink-600' : tone === 'green' ? 'bg-emerald-100 text-emerald-800' : tone === 'red' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800',
    ]"
  >
    <slot>{{ label }}</slot>
  </span>
</template>
