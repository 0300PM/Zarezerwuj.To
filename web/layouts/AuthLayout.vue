<script setup lang="ts">
onMounted(() => {
  useTheme().initTheme();
});
</script>

<template>
  <div class="grid min-h-screen place-items-center bg-gradient-to-br from-ink-50 via-moss-50 to-clay-50 px-5 py-12 dark:from-ink-950 dark:via-ink-900 dark:to-ink-950">
    <div class="w-full max-w-md space-y-6">
      <div class="text-center">
        <span class="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-moss-600 text-base font-bold text-white">ZT</span>
        <h1 class="mt-4 text-xl font-bold tracking-tight text-ink-900 dark:text-ink-50">Zarezerwuj.To</h1>
        <p class="mt-1 text-sm text-ink-500 dark:text-ink-300">Rezerwacje bez zbędnych kroków</p>
      </div>
      <slot />
    </div>
    <ToastHost />
  </div>
</template>
