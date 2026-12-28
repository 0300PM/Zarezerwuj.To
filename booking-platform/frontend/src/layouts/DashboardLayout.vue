<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'

const route = useRoute()
const props = defineProps<{ title: string; subtitle?: string }>()

const nav = computed(() => {
  if (route.path.startsWith('/admin')) {
    return [
      { to: '/admin', label: 'Przegląd' },
      { to: '/admin/uzytkownicy', label: 'Użytkownicy' },
      { to: '/admin/salony', label: 'Salony' },
      { to: '/admin/opinie', label: 'Opinie' },
    ]
  }
  if (route.path.startsWith('/panel')) {
    return [
      { to: '/panel', label: 'Pulpit' },
      { to: '/panel/kalendarz', label: 'Kalendarz' },
      { to: '/panel/uslugi', label: 'Usługi' },
      { to: '/panel/pracownicy', label: 'Pracownicy' },
      { to: '/panel/klienci', label: 'Klienci' },
      { to: '/panel/opinie', label: 'Opinie' },
      { to: '/panel/ustawienia', label: 'Ustawienia' },
    ]
  }
  return [
    { to: '/klient', label: 'Moje rezerwacje' },
    { to: '/klient/historia', label: 'Historia' },
    { to: '/klient/ulubione', label: 'Ulubione' },
    { to: '/klient/lojalnosc', label: 'Lojalność' },
    { to: '/klient/profil', label: 'Profil' },
  ]
})
</script>

<template>
  <div class="flex min-h-screen flex-col bg-ink-50">
    <SiteHeader />
    <div class="container-page flex-1 py-8">
      <div class="mb-6">
        <h1 class="font-display text-3xl font-bold">{{ props.title }}</h1>
        <p v-if="props.subtitle" class="mt-1 text-sm text-ink-500">{{ props.subtitle }}</p>
      </div>

      <nav class="mb-8 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
        <RouterLink
          v-for="l in nav"
          :key="l.to"
          :to="l.to"
          class="whitespace-nowrap rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-medium text-ink-600 transition-colors hover:border-ink-900 hover:text-ink-900"
          exact-active-class="border-ink-900 bg-ink-900 text-white"
        >
          {{ l.label }}
        </RouterLink>
      </nav>

      <slot />
    </div>
    <SiteFooter />
  </div>
</template>
