<script setup lang="ts">
import { Star } from 'lucide-vue-next'

withDefaults(defineProps<{ value: number; size?: number; showValue?: boolean; count?: number }>(), {
  size: 16,
  showValue: false,
  count: 0,
})
</script>

<template>
  <span class="inline-flex items-center gap-1 align-middle" :aria-label="`Ocena ${value} na 5`">
    <span class="flex items-center gap-0.5">
      <Star
        v-for="i in 5"
        :key="i"
        :size="size"
        :class="i <= Math.round(value) ? 'fill-gold-400 text-gold-400' : 'text-ink-200'"
        :stroke-width="1.5"
      />
    </span>
    <span v-if="showValue" class="text-sm font-semibold text-ink-800">{{ value.toFixed(1) }}</span>
    <span v-if="count" class="text-xs text-ink-400">({{ count }})</span>
  </span>
</template>
