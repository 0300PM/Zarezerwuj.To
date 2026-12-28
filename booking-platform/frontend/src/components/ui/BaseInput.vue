<script setup lang="ts">
defineProps<{ label?: string; error?: string; hint?: string; type?: string; placeholder?: string; required?: boolean; id?: string }>()
const model = defineModel<string | number | undefined>()
</script>

<template>
  <div>
    <label v-if="label" class="label" :for="id">{{ label }}<span v-if="required" class="text-gold-600"> *</span></label>
    <input
      :id="id"
      v-model="model"
      :type="type || 'text'"
      :placeholder="placeholder"
      :class="['input', error ? 'border-rose-400 focus:border-rose-400 focus:ring-rose-100' : '']"
    />
    <p v-if="error" class="mt-1 text-xs font-medium text-rose-600">{{ error }}</p>
    <p v-else-if="hint" class="mt-1 text-xs text-ink-400">{{ hint }}</p>
  </div>
</template>
