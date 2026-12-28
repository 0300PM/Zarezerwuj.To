<script setup lang="ts">
import BaseButton from './BaseButton.vue'

withDefaults(defineProps<{ open: boolean; title: string; message?: string; confirmLabel?: string; danger?: boolean; loading?: boolean }>(), {
  confirmLabel: 'Potwierdź',
  danger: false,
  loading: false,
})
const emit = defineEmits<{ confirm: []; cancel: [] }>()
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-[90] grid place-items-center bg-ink-950/50 p-4 backdrop-blur-sm" @click.self="emit('cancel')">
      <div class="w-full max-w-md rounded-3xl bg-white p-6 shadow-lift">
        <h3 class="font-display text-xl font-bold">{{ title }}</h3>
        <p v-if="message" class="mt-2 text-sm text-ink-500">{{ message }}</p>
        <div class="mt-6 flex justify-end gap-2">
          <BaseButton variant="outline" size="sm" @click="emit('cancel')">Anuluj</BaseButton>
          <BaseButton :variant="danger ? 'primary' : 'gold'" size="sm" :loading="loading" @click="emit('confirm')">{{ confirmLabel }}</BaseButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>
