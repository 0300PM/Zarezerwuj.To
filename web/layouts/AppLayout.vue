<script setup lang="ts">
const { isDark, toggleTheme, initTheme } = useTheme();
const { user, load, logout, bookingMode, demo, restoreDemo } = useAuth();

onMounted(() => {
  initTheme();
  restoreDemo();
  void load();
});

const navigation = computed(() => {
  const items = [
    { label: 'Panel', to: '/dashboard' },
    { label: 'Tożsamość', to: '/identity' },
  ];

  if (bookingMode.value === 'properties') {
    items.push({ label: 'Nieruchomości', to: '/properties' });
  } else {
    items.push(
      { label: 'Oddziały', to: '/branches' },
      { label: 'Jednostki', to: '/units' },
      { label: 'Aktywności', to: '/activities' },
      { label: 'Ceny', to: '/prices' },
    );
  }

  items.push(
    { label: 'Kalendarz', to: '/integrations/calendar' },
    { label: 'Region', to: '/region/countries' },
  );

  return items;
});
</script>

<template>
  <div class="min-h-screen bg-ink-50 text-ink-900 dark:bg-ink-950 dark:text-ink-50">
    <header class="sticky top-0 z-30 border-b border-ink-200/70 bg-white/85 backdrop-blur dark:border-ink-800 dark:bg-ink-950/80">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <NuxtLink to="/dashboard" class="flex items-center gap-2">
          <span class="grid h-8 w-8 place-items-center rounded-xl bg-moss-600 text-sm font-bold text-white">ZT</span>
          <span class="text-sm font-bold tracking-tight">Zarezerwuj.To</span>
        </NuxtLink>

        <nav class="hidden items-center gap-1 md:flex">
          <NuxtLink
            v-for="item in navigation"
            :key="item.to"
            :to="item.to"
            class="rounded-full px-3 py-1.5 text-sm font-medium text-ink-600 transition hover:bg-ink-100 hover:text-ink-900 dark:text-ink-300 dark:hover:bg-ink-800 dark:hover:text-ink-50"
            active-class="bg-moss-50 text-moss-700 dark:bg-moss-900/40 dark:text-moss-200"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>

        <div class="flex items-center gap-2">
          <span
            v-if="demo"
            class="hidden rounded-full bg-clay-100 px-3 py-1.5 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-clay-700 sm:inline-flex dark:bg-clay-900/50 dark:text-clay-200"
          >
            Demo
          </span>
          <LocaleSwitcher />
          <button
            type="button"
            class="grid h-8 w-8 place-items-center rounded-full border border-ink-200 text-sm transition hover:border-moss-400 dark:border-ink-700"
            :aria-label="isDark ? 'Tryb jasny' : 'Tryb ciemny'"
            @click="toggleTheme"
          >
            {{ isDark ? '☀' : '☾' }}
          </button>
          <button
            v-if="user"
            type="button"
            class="hidden rounded-full px-3 py-1.5 text-sm font-medium text-ink-500 transition hover:text-clay-600 sm:block dark:text-ink-300"
            @click="logout"
          >
            {{ demo ? 'Wyjdź z demo' : 'Wyloguj' }}
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-6xl px-5 py-8">
      <slot />
    </main>

    <ToastHost />
  </div>
</template>
