<script setup lang="ts">
import { CalendarCheck, Scissors, ShieldCheck, BellRing, Star, Users } from 'lucide-vue-next'
import { useSeo } from '@/composables/useSeo'

useSeo({
  title: 'Jak to działa – rezerwacja wizyty w 3 krokach',
  description: 'Dowiedz się, jak w trzech krokach zarezerwować wizytę u fryzjera lub barbera w Zarezerwuj.To.',
  path: '/jak-to-dziala',
})

const clientSteps = [
  { icon: Scissors, title: 'Znajdź salon lub barbera', desc: 'Filtruj po mieście, odległości, cenie, ocenach i dostępności terminu.' },
  { icon: CalendarCheck, title: 'Wybierz usługę i termin', desc: 'Widzisz tylko realnie wolne godziny – sprawdzane na bieżąco w kalendarzu salonu.' },
  { icon: ShieldCheck, title: 'Potwierdź rezerwację', desc: 'Bez rejestracji lub z kontem. Salony z trybem akceptacji potwierdzą wizytę ręcznie.' },
  { icon: BellRing, title: 'Odbierz przypomnienie', desc: 'Powiadomienie e-mail/SMS dzień przed wizytą i możliwość przełożenia terminu.' },
]

const ownerSteps = [
  { icon: Users, title: 'Załóż konto profesjonalisty', desc: 'Profil salonu lub indywidualny profil fryzjera – z opisem, zdjęciami i lokalizacją.' },
  { icon: CalendarCheck, title: 'Ustaw godziny i usługi', desc: 'Dodaj cennik, czasy trwania, przerwy, dni wolne i blokady terminów.' },
  { icon: Star, title: 'Zarządzaj kalendarzem', desc: 'Akceptuj lub odrzucaj rezerwacje, dodawaj wizyty ręcznie, śledź statystyki.' },
]
</script>

<template>
  <div class="container-page py-14">
    <div class="mx-auto max-w-3xl text-center">
      <p class="text-sm font-semibold uppercase tracking-widest text-gold-600">Jak to działa</p>
      <h1 class="section-title mt-2">Rezerwacja wizyty w trzech krokach</h1>
      <p class="mt-4 text-ink-500">Zarezerwuj.To łączy klientów z fryzjerami i barberami – bez telefonów i czekania na wolny termin.</p>
    </div>

    <div class="mt-14 grid gap-6 md:grid-cols-2">
      <div v-for="(s, i) in clientSteps" :key="s.title" class="card p-6">
        <div class="flex items-center gap-3">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-gold-100 text-gold-700"><component :is="s.icon" :size="20" /></span>
          <span class="font-display text-2xl font-bold text-ink-200">0{{ i + 1 }}</span>
        </div>
        <h3 class="mt-4 text-lg font-bold">{{ s.title }}</h3>
        <p class="mt-1.5 text-sm text-ink-500">{{ s.desc }}</p>
      </div>
    </div>

    <div class="mt-16 rounded-4xl bg-ink-950 p-8 text-white sm:p-12">
      <p class="text-sm font-semibold uppercase tracking-widest text-gold-400">Dla salonów</p>
      <h2 class="mt-2 font-display text-3xl font-bold">Zarządzaj salonem z jednego panelu</h2>
      <div class="mt-10 grid gap-8 md:grid-cols-3">
        <div v-for="s in ownerSteps" :key="s.title">
          <span class="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-gold-400"><component :is="s.icon" :size="20" /></span>
          <h3 class="mt-4 text-lg font-bold">{{ s.title }}</h3>
          <p class="mt-1.5 text-sm text-ink-300">{{ s.desc }}</p>
        </div>
      </div>
      <RouterLink to="/rejestracja?role=barber" class="btn-gold mt-9">Załóż konto profesjonalisty</RouterLink>
    </div>
  </div>
</template>
