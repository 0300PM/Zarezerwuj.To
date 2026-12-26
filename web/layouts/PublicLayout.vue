<script setup lang="ts">
onMounted(() => {
  useTheme().initTheme();
});
</script>

<template>
  <div class="min-h-screen bg-ink-50 text-ink-900 dark:bg-ink-950 dark:text-ink-50">
    <header class="border-b border-ink-200/70 bg-white/70 backdrop-blur dark:border-ink-800 dark:bg-ink-950/70">
      <div class="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <NuxtLink to="/" class="flex items-center gap-2">
          <span class="grid h-8 w-8 place-items-center rounded-xl bg-clay-500 text-sm font-bold text-white">ZT</span>
          <span class="text-sm font-bold tracking-tight">Zarezerwuj.To</span>
        </NuxtLink>
        <div class="flex items-center gap-2">
          <LocaleSwitcher />
          <NuxtLink
            to="/login"
            class="rounded-full bg-ink-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-ink-800 dark:bg-moss-600 dark:hover:bg-moss-500"
          >
            Zaloguj się
          </NuxtLink>
        </div>
      </div>
    </header>

    <main>
      <slot />
    </main>

    <ToastHost />
  </div>
</template>
