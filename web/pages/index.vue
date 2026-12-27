<script setup lang="ts">
definePageMeta({ layout: 'public-layout' });

const runtimeConfig = useRuntimeConfig();
const siteUrl = String(runtimeConfig.public.siteUrl ?? 'https://zarezerwuj.to').replace(/\/$/, '');

useSeo({
  title: 'Zarezerwuj.To — rezerwacje online dla usług i nieruchomości',
  description:
    'Zarezerwuj.To to darmowy system rezerwacji online: godziny pracy, nieobecności i istniejące rezerwacje w jednym kalendarzu. Dla salonów, gabinetów i najmu nieruchomości.',
  path: '/',
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Zarezerwuj.To',
      url: siteUrl,
      inLanguage: 'pl-PL',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Zarezerwuj.To',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: siteUrl,
      description:
        'System rezerwacji online dla małych firm usługowych i najmu nieruchomości — dostępność liczona z godzin pracy, nieobecności i istniejących rezerwacji.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'PLN',
      },
      featureList: [
        'Rezerwacje online 24/7',
        'Kalendarz dostępności bez kolizji terminów',
        'Oddziały, jednostki i cennik usług',
        'Tryb najmu nieruchomości (za noc lub za miesiąc)',
        'Integracja z Kalendarzem Google',
      ],
    },
  ],
});


const demoOpen = ref(false);

const highlights = [
  { title: 'Terminy w czasie rzeczywistym', text: 'Dostępność liczona z godzin pracy, nieobecności i istniejących rezerwacji.' },
  { title: 'Oddziały, jednostki, ceny', text: 'Jedna struktura dla usług: oddział, jednostka, aktywność i cena.' },
  { title: 'Nieruchomości', text: 'Tryb najmu z ceną za noc lub za miesiąc, kaucją i minimalnym okresem.' },
];

const openDemo = () => {
  demoOpen.value = true;
};

const finishDemo = async () => {
  demoOpen.value = false;
  await navigateTo('/dashboard');
};
</script>

<template>
  <section class="mx-auto max-w-6xl px-5 py-16">
    <div class="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
      <div>
        <p class="inline-flex rounded-full bg-clay-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-clay-700 dark:bg-clay-900/50 dark:text-clay-200">
          Rezerwacje bez tarć
        </p>
        <h1 class="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
          Kalendarz, który sam pilnuje terminów
        </h1>
        <p class="mt-4 max-w-xl text-base text-ink-600 dark:text-ink-300">
          Zarezerwuj.To zbiera godziny pracy, przerwy i rezerwacje w jeden spójny obraz dostępności — dla usług i dla
          nieruchomości.
        </p>
        <div class="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            class="rounded-full bg-clay-500 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-clay-600"
            @click="openDemo"
          >
            Wypróbuj demo
          </button>
          <NuxtLink
            to="/login"
            class="rounded-full bg-moss-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-moss-700"
          >
            Zacznij teraz
          </NuxtLink>
          <NuxtLink
            to="/dashboard"
            class="rounded-full border border-ink-300 px-6 py-3 text-sm font-semibold text-ink-700 transition hover:border-moss-400 dark:border-ink-700 dark:text-ink-100"
          >
            Panel
          </NuxtLink>
        </div>
        <p class="mt-3 text-xs text-ink-400">
          Demo działa na przykładowych danych w przeglądarce — bez zakładania konta.
        </p>
      </div>

      <div class="surface-card p-6">
        <div class="space-y-4">
          <div v-for="(item, index) in highlights" :key="item.title" class="flex gap-4">
            <span class="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-moss-50 text-sm font-bold text-moss-700 dark:bg-moss-900/40 dark:text-moss-200">
              {{ index + 1 }}
            </span>
            <div>
              <h2 class="text-sm font-semibold tracking-tight">{{ item.title }}</h2>
              <p class="mt-1 text-sm text-ink-500 dark:text-ink-300">{{ item.text }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>

    <DemoLoginOverlay :open="demoOpen" @close="demoOpen = false" @done="finishDemo" />
  </section>
</template>
