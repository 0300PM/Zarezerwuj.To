<script setup lang="ts">
import { Inbox } from 'lucide-vue-next'
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-ink-200 bg-ink-50/60 px-6 py-14 text-center">
    <div class="grid h-12 w-12 place-items-center rounded-2xl bg-white text-ink-400 shadow-card">
      <Inbox :size="22" />
    </div>
    <h3 class="font-display text-lg font-bold text-ink-900">{{ title }}</h3>
    <p v-if="description" class="max-w-sm text-sm text-ink-500">{{ description }}</p>
    <div class="mt-2"><slot /></div>
  </div>
</template>
