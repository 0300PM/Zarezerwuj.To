<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'gold' | 'outline' | 'ghost'
    size?: 'sm' | 'md'
    loading?: boolean
    type?: 'button' | 'submit'
    disabled?: boolean
    block?: boolean
  }>(),
  { variant: 'primary', size: 'md', loading: false, type: 'button', disabled: false, block: false },
)
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :class="[
      variant === 'primary' ? 'btn-primary' : variant === 'gold' ? 'btn-gold' : variant === 'outline' ? 'btn-outline' : 'btn-ghost',
      size === 'sm' ? 'btn-sm' : '',
      block ? 'w-full' : '',
    ]"
  >
    <span v-if="loading" class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
    <slot />
  </button>
</template>
