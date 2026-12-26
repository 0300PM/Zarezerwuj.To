<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'ghost' | 'danger' | 'outline';
    type?: 'button' | 'submit';
    disabled?: boolean;
    block?: boolean;
  }>(),
  { variant: 'primary', type: 'button', disabled: false, block: false },
);
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold tracking-tight transition focus:outline-none focus-visible:ring-2 focus-visible:ring-moss-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 dark:focus-visible:ring-offset-ink-900"
    :class="[
      variant === 'primary'
        ? 'bg-moss-600 text-white shadow-sm hover:bg-moss-700 active:scale-[0.99]'
        : variant === 'danger'
          ? 'bg-clay-600 text-white hover:bg-clay-700'
          : variant === 'outline'
            ? 'border border-ink-300 text-ink-700 hover:border-moss-400 hover:text-moss-700 dark:border-ink-700 dark:text-ink-100 dark:hover:border-moss-500 dark:hover:text-moss-300'
            : 'text-ink-600 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-ink-800',
      block ? 'w-full' : '',
    ]"
  >
    <slot />
  </button>
</template>
