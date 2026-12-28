<script setup lang="ts">
import { Compass, Home } from 'lucide-vue-next'
import { useSeo } from '@/composables/useSeo'

useSeo({ title: 'Nie znaleziono strony (404)', description: 'Ta strona nie istnieje.', noindex: true })
</script>

<template>
  <div class="container-page grid min-h-[60vh] place-items-center py-16 text-center">
    <div>
      <span class="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-ink-900 text-gold-400"><Compass :size="26" /></span>
      <h1 class="mt-6 font-display text-5xl font-bold">404</h1>
      <p class="mt-3 text-ink-500">Nie znaleźliśmy tej strony. Może fryzjer już ją ogolił.</p>
      <RouterLink to="/" class="btn-gold mt-7"><Home :size="16" /> Wróć na stronę główną</RouterLink>
    </div>
  </div>
</template>
