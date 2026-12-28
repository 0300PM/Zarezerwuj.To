<script setup lang="ts">
defineProps<{ label?: string; error?: string; id?: string; options?: { value: string; label: string }[] }>()
const model = defineModel<string | undefined>()
</script>

<template>
  <div>
    <label v-if="label" class="label" :for="id">{{ label }}</label>
    <select :id="id" v-model="model" :class="['input appearance-none bg-no-repeat pr-10', error ? 'border-rose-400' : '']">
      <slot>
        <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
      </slot>
    </select>
    <p v-if="error" class="mt-1 text-xs font-medium text-rose-600">{{ error }}</p>
  </div>
</template>
