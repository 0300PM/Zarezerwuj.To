<script setup lang="ts">
defineProps<{ label?: string; error?: string; rows?: number; placeholder?: string; id?: string }>()
const model = defineModel<string | undefined>()
</script>

<template>
  <div>
    <label v-if="label" class="label" :for="id">{{ label }}</label>
    <textarea
      :id="id"
      v-model="model"
      :rows="rows || 3"
      :placeholder="placeholder"
      :class="['input', error ? 'border-rose-400' : '']"
    />
    <p v-if="error" class="mt-1 text-xs font-medium text-rose-600">{{ error }}</p>
  </div>
</template>
