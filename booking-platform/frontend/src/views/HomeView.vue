<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ArrowRight, CalendarCheck, Scissors, ShieldCheck, Sparkles, Star, Users, Clock3 } from 'lucide-vue-next'
import SearchBar from '@/components/booking/SearchBar.vue'
import SalonCard from '@/components/booking/SalonCard.vue'
import StarRating from '@/components/ui/StarRating.vue'
import { barberApi, reviewApi, salonApi, serviceApi } from '@/services/api'
import type { Employee, Review, SalonCard as SalonCardType, Service } from '@/types'
import { SERVICE_CATEGORIES, useFormat } from '@/composables/useFormat'
import { useSeo } from '@/composables/useSeo'

const { price, formatDate } = useFormat()

useSeo({
  title: 'Twój fryzjer wolny już dziś – rezerwacje online',
  description:
    'Zarezerwuj wizytę u fryzjera lub barbera online. Znajdź salon w swojej okolicy, wybierz usługę i termin – bez telefonów, 24/7.',
  path: '/',
  jsonLd: {
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'Jak zarezerwować wizytę u fryzjera?',
        acceptedAnswer: { '@type': 'Answer', text: 'Wybierz salon, usługę i wolny termin w kalendarzu, a następnie potwierdź rezerwację. Zajmuje to kilka sekund.' },
      },
      {
        '@type': 'Question',
        name: 'Czy rezerwacja jest darmowa?',
        acceptedAnswer: { '@type': 'Answer', text: 'Tak. Rezerwacja wizyt w Zarezerwuj.To jest bezpłatna dla klientów.' },
      },
    ],
  },
})

const salons = ref<SalonCardType[]>([])
const barbers = ref<Employee[]>([])
const services = ref<Service[]>([])
const reviews = ref<Review[]>([])
const loading = ref(true)

const steps = [
  { icon: Scissors, title: 'Wybierz usługę', desc: 'Przejrzyj cennik, czasy trwania i opinie klientów.' },
  { icon: CalendarCheck, title: 'Wybierz termin', desc: 'Dostępne godziny widzisz w czasie rzeczywistym.' },
  { icon: ShieldCheck, title: 'Potwierdź rezerwację', desc: 'Otrzymasz powiadomienie i przypomnienie o wizycie.' },
]

const testimonials = [
  { name: 'Anna K.', text: 'Rezerwacja zajęła mi 30 sekund. Wreszcie nie muszę dzwonić do salonu w godzinach pracy.', rating: 5 },
  { name: 'Michał P.', text: 'Kalendarz pokazuje realną dostępność – ani razu nie zdarzyło mi się czekać.', rating: 5 },
  { name: 'Kasia W.', text: 'Uwielbiam przypomnienia i możliwość przełożenia wizyty jednym kliknięciem.', rating: 5 },
]

onMounted(async () => {
  try {
    const [s, b, sv, r] = await Promise.all([
      salonApi.search({ sort: 'rating', size: 6, page: 1 }),
      barberApi.top(6),
      serviceApi.popular(6),
      reviewApi.list({ limit: 6 }),
    ])
    salons.value = s.items
    barbers.value = b
    services.value = sv
    reviews.value = r
  } catch {
    /* strona pozostaje funkcjonalna – sekcje pokażą pusty stan */
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div>
    <!-- HERO -->
    <section class="relative overflow-hidden bg-ink-950 text-white">
      <div class="absolute inset-0 opacity-40">
        <img src="https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1600&q=80" alt="" class="h-full w-full object-cover" />
      </div>
      <div class="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/40" />
      <div class="container-page relative py-14 sm:py-24 lg:py-28">
        <div class="max-w-2xl animate-fade-up">
          <span class="badge bg-white/10 text-gold-300"><Sparkles :size="13" /> Rezerwacje online 24/7</span>
          <h1 class="mt-5 font-display text-[2rem] font-extrabold leading-[1.1] text-balance sm:text-5xl lg:text-6xl">
            Twój fryzjer wolny <span class="text-gold-400">już dziś</span>.
          </h1>
          <p class="mt-5 max-w-xl text-base leading-relaxed text-ink-300 sm:text-lg">
            Znajdź salon lub barbera w swojej okolicy, wybierz usługę i zarezerwuj termin w kilka sekund. Bez telefonów, bez czekania.
          </p>
          <div class="mt-8 flex flex-wrap gap-3">
            <RouterLink to="/szukaj" class="btn-gold">Znajdź fryzjera <ArrowRight :size="17" /></RouterLink>
            <RouterLink to="/rejestracja?role=barber" class="btn-outline border-white/25 bg-transparent text-white hover:border-white hover:bg-white/10">Dla salonów</RouterLink>
          </div>
          <div class="mt-8 flex flex-wrap gap-x-8 gap-y-4 text-sm sm:mt-10">
            <div><p class="font-display text-2xl font-bold text-gold-400">120+</p><p class="text-ink-400">salonów w Polsce</p></div>
            <div><p class="font-display text-2xl font-bold text-gold-400">18 tys.</p><p class="text-ink-400">rezerwacji miesięcznie</p></div>
            <div><p class="font-display text-2xl font-bold text-gold-400">4,8/5</p><p class="text-ink-400">średnia ocena</p></div>
          </div>
        </div>
      </div>
    </section>

    <!-- WYSZUKIWARKA -->
    <section class="container-page relative z-10 -mt-10">
      <SearchBar />
    </section>

    <!-- POLECANE SALONY -->
    <section class="container-page mt-20">
      <div class="flex items-end justify-between gap-4">
        <div>
          <p class="text-sm font-semibold uppercase tracking-widest text-gold-600">Polecane</p>
          <h2 class="section-title mt-1">Salony, które warto odwiedzić</h2>
        </div>
        <RouterLink to="/szukaj" class="hidden text-sm font-semibold text-ink-700 hover:text-gold-700 sm:inline-flex sm:items-center sm:gap-1">Wszystkie salony <ArrowRight :size="15" /></RouterLink>
      </div>

      <div v-if="loading" class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="i in 3" :key="i" class="card h-80 animate-pulse bg-ink-50" />
      </div>
      <div v-else-if="salons.length" class="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <SalonCard v-for="s in salons" :key="s.id" :salon="s" />
      </div>
      <p v-else class="mt-8 text-sm text-ink-500">Nie znaleźliśmy jeszcze salonów do wyświetlenia.</p>
    </section>

    <!-- NAJLEPIEJ OCENIANI FRYZJERZY -->
    <section class="container-page mt-20">
      <p class="text-sm font-semibold uppercase tracking-widest text-gold-600">Top eksperci</p>
      <h2 class="section-title mt-1">Najlepiej oceniani fryzjerzy</h2>
      <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="b in barbers" :key="b.id" class="card flex items-center gap-4 p-5">
          <div class="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gold-100 font-display text-lg font-bold text-gold-700">
            {{ b.full_name.split(' ').map((x) => x[0]).slice(0, 2).join('') }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold text-ink-900">{{ b.full_name }}</p>
            <p class="truncate text-xs text-ink-500">{{ b.title || 'Fryzjer / Barber' }}</p>
            <StarRating :value="b.rating_avg" :count="b.rating_count" :size="13" />
          </div>
        </div>
        <p v-if="!loading && !barbers.length" class="text-sm text-ink-500">Brak danych o fryzjerach.</p>
      </div>
    </section>

    <!-- NAJPOPULARNIEJSZE USŁUGI -->
    <section class="container-page mt-20">
      <p class="text-sm font-semibold uppercase tracking-widest text-gold-600">Cennik</p>
      <h2 class="section-title mt-1">Najpopularniejsze usługi</h2>
      <div class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <RouterLink to="/szukaj" v-for="s in services" :key="s.id" class="card flex items-center justify-between gap-4 p-5 transition-all hover:-translate-y-0.5 hover:shadow-lift">
          <div class="min-w-0">
            <p class="truncate font-semibold text-ink-900">{{ s.name }}</p>
            <p class="text-xs text-ink-500">{{ SERVICE_CATEGORIES[s.category] || s.category }} · {{ s.duration_minutes }} min</p>
          </div>
          <p class="shrink-0 font-display text-lg font-bold text-gold-700">{{ price(s.price) }}</p>
        </RouterLink>
      </div>
    </section>

    <!-- JAK TO DZIAŁA -->
    <section class="container-page mt-20">
      <div class="rounded-4xl bg-ink-50 p-8 sm:p-12">
        <p class="text-sm font-semibold uppercase tracking-widest text-gold-600">Jak to działa?</p>
        <h2 class="section-title mt-1">Trzy kroki do nowej fryzury</h2>
        <div class="mt-10 grid gap-8 md:grid-cols-3">
          <div v-for="(st, i) in steps" :key="st.title">
            <div class="flex items-center gap-3">
              <span class="grid h-11 w-11 place-items-center rounded-2xl bg-white text-gold-600 shadow-card"><component :is="st.icon" :size="20" /></span>
              <span class="font-display text-3xl font-bold text-ink-200">0{{ i + 1 }}</span>
            </div>
            <h3 class="mt-4 text-lg font-bold text-ink-900">{{ st.title }}</h3>
            <p class="mt-1.5 text-sm leading-relaxed text-ink-500">{{ st.desc }}</p>
          </div>
        </div>
        <div class="mt-10 flex flex-wrap gap-3">
          <RouterLink to="/szukaj" class="btn-primary">Zacznij od wyszukiwarki <ArrowRight :size="16" /></RouterLink>
          <RouterLink to="/jak-to-dziala" class="btn-outline">Dowiedz się więcej</RouterLink>
        </div>
      </div>
    </section>

    <!-- OPINIE -->
    <section class="container-page mt-20">
      <p class="text-sm font-semibold uppercase tracking-widest text-gold-600">Opinie</p>
      <h2 class="section-title mt-1">Co mówią klienci</h2>
      <div class="mt-8 grid gap-6 md:grid-cols-3">
        <div v-for="t in testimonials" :key="t.name" class="card p-6">
          <StarRating :value="t.rating" :size="15" />
          <p class="mt-4 text-sm leading-relaxed text-ink-700">„{{ t.text }}”</p>
          <p class="mt-4 text-sm font-semibold text-ink-900">{{ t.name }}</p>
        </div>
      </div>

      <div v-if="reviews.length" class="mt-8 grid gap-4 md:grid-cols-2">
        <div v-for="r in reviews.slice(0, 4)" :key="r.id" class="card p-5">
          <div class="flex items-center justify-between gap-3">
            <p class="font-semibold text-ink-900">{{ r.client_name || 'Klient' }}</p>
            <StarRating :value="r.rating" :size="13" />
          </div>
          <p class="mt-2 text-sm text-ink-600">{{ r.comment }}</p>
          <p class="mt-2 text-xs text-ink-400">{{ r.service_name }} · {{ formatDate(r.created_at) }}</p>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="container-page mt-20">
      <div class="relative overflow-hidden rounded-4xl bg-ink-950 px-8 py-14 text-center text-white sm:px-14">
        <Users :size="40" class="mx-auto text-gold-400" />
        <h2 class="mt-4 font-display text-2xl font-bold sm:text-4xl">Prowadzisz salon lub jesteś barberem?</h2>
        <p class="mx-auto mt-3 max-w-xl text-ink-300">
          Zarządzaj kalendarzem, pracownikami, cennikiem i klientami z jednego miejsca. Zacznij za darmo.
        </p>
        <RouterLink to="/rejestracja?role=barber" class="btn-gold mt-7">Załóż konto profesjonalisty <ArrowRight :size="17" /></RouterLink>
      </div>
    </section>
  </div>
</template>
