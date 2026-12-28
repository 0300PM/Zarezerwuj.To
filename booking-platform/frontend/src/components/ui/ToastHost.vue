<script setup lang="ts">
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-vue-next'
import { useToast } from '@/composables/useToast'

const { toasts, remove } = useToast()
</script>

<template>
  <div class="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4">
    <TransitionGroup name="toast">
      <div
        v-for="t in toasts"
        :key="t.id"
        class="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border px-4 py-3 text-sm shadow-lift backdrop-blur"
        :class="t.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : t.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-900' : 'border-ink-200 bg-white text-ink-800'"
      >
        <CheckCircle2 v-if="t.type === 'success'" :size="18" class="mt-0.5 shrink-0 text-emerald-600" />
        <AlertTriangle v-else-if="t.type === 'error'" :size="18" class="mt-0.5 shrink-0 text-rose-600" />
        <Info v-else :size="18" class="mt-0.5 shrink-0 text-ink-500" />
        <p class="flex-1 leading-snug">{{ t.message }}</p>
        <button class="text-current opacity-60 hover:opacity-100" aria-label="Zamknij" @click="remove(t.id)"><X :size="16" /></button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: all 0.25s ease;
}
.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
