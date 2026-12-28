<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Clock, Heart, MapPin, Phone, Star, CheckCircle2, Scissors, Globe } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import StarRating from '@/components/ui/StarRating.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import { reviewApi, salonApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { SALON_TYPES, SERVICE_CATEGORIES, useFormat } from '@/composables/useFormat'
import { useSeo } from '@/composables/useSeo'
import type { Review, SalonDetail } from '@/types'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const { price, formatDate, formatTime } = useFormat()

const salon = ref<SalonDetail | null>(null)
const reviews = ref<Review[]>([])
const loading = ref(true)
const error = ref('')
const favoriteBusy = ref(false)
const activeImage = ref<string | null>(null)

const cover = computed(() => salon.value?.cover_image_url || 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1400&q=80')

const servicesByCategory = computed(() => {
  const map = new Map<string, SalonDetail['services']>()
  salon.value?.services.forEach((s) => {
    const key = s.category || 'inne'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(s)
  })
  return [...map.entries()]
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const id = route.params.id as string
    salon.value = await salonApi.detail(id)
    reviews.value = await reviewApi.list({ salon_id: id, limit: 20 })
    applySeo()
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    loading.value = false
  }
}

async function toggleFavorite() {
  if (!salon.value) return
  if (!auth.isAuthenticated) {
    toast.info('Zaloguj się, aby dodawać salony do ulubionych.')
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  favoriteBusy.value = true
  try {
    const res = await salonApi.toggleFavorite(salon.value.id)
    salon.value.is_favorite = res.detail.toLowerCase().includes('dodano') || !salon.value.is_favorite
    toast.success(salon.value.is_favorite ? 'Dodano do ulubionych.' : 'Usunięto z ulubionych.')
  } catch (e) {
    toast.error(apiErrorMessage(e))
  } finally {
    favoriteBusy.value = false
  }
}

function applySeo() {
  const s = salon.value
  if (!s) return
  useSeo({
    title: `${s.name} – ${s.city} | rezerwacja online`,
    description: s.description?.slice(0, 155) || `Zarezerwuj wizytę w ${s.name}, ${s.street}, ${s.city}. Cennik, opinie i wolne terminy.`,
    image: s.cover_image_url || undefined,
    path: `/salon/${s.id}`,
    jsonLd: [
      {
        '@type': 'HairSalon',
        name: s.name,
        description: s.description,
        image: s.cover_image_url,
        telephone: s.phone,
        address: {
          '@type': 'PostalAddress',
          streetAddress: s.street,
          postalCode: s.postal_code,
          addressLocality: s.city,
          addressCountry: 'PL',
        },
        geo: s.latitude && s.longitude ? { '@type': 'GeoCoordinates', latitude: s.latitude, longitude: s.longitude } : undefined,
        aggregateRating: { '@type': 'AggregateRating', ratingValue: s.rating_avg, reviewCount: s.rating_count },
        priceRange: '$$',
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Strona główna', item: 'https://zarezerwuj.to/' },
          { '@type': 'ListItem', position: 2, name: 'Salony', item: 'https://zarezerwuj.to/salony' },
          { '@type': 'ListItem', position: 3, name: s.name, item: `https://zarezerwuj.to/salon/${s.id}` },
        ],
      },
    ],
  })
}

function startBooking(serviceId?: string) {
  router.push({ path: `/salon/${salon.value?.id}/rezerwuj`, query: serviceId ? { service: serviceId } : {} })
}

onMounted(load)
</script>

<template>
  <div class="container-page py-8">
    <button class="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink-900" @click="router.back()">
      <ArrowLeft :size="16" /> Wróć
    </button>

    <LoadingSpinner v-if="loading" />
    <div v-else-if="error" class="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">{{ error }}</div>

    <template v-else-if="salon">
      <!-- HERO -->
      <div class="relative overflow-hidden rounded-4xl">
        <img :src="cover" :alt="salon.name" class="h-64 w-full object-cover sm:h-80" />
        <div class="absolute inset-0 bg-gradient-to-t from-ink-950/85 via-ink-950/30 to-transparent" />
        <div class="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
          <div class="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="badge bg-white/15 text-white">{{ SALON_TYPES[salon.type] }}</span>
                <span v-if="salon.is_verified" class="badge bg-emerald-500/90 text-white"><CheckCircle2 :size="12" /> Zweryfikowany</span>
                <span v-if="salon.requires_approval" class="badge bg-amber-400/90 text-ink-900">Rezerwacja z akceptacją</span>
              </div>
              <h1 class="mt-3 font-display text-3xl font-bold sm:text-5xl">{{ salon.name }}</h1>
              <div class="mt-2 flex flex-wrap items-center gap-4 text-sm text-ink-200">
                <span class="flex items-center gap-1.5"><MapPin :size="15" /> {{ salon.street }}, {{ salon.postal_code }} {{ salon.city }}</span>
                <span class="flex items-center gap-1.5"><Star :size="15" class="fill-gold-400 text-gold-400" /> {{ salon.rating_avg.toFixed(1) }} ({{ salon.rating_count }})</span>
              </div>
            </div>
            <div class="flex gap-2">
              <BaseButton variant="outline" class="border-white/30 bg-transparent text-white hover:bg-white/10" :loading="favoriteBusy" @click="toggleFavorite">
                <Heart :size="16" :class="salon.is_favorite ? 'fill-rose-500 text-rose-500' : ''" />
                {{ salon.is_favorite ? 'Ulubione' : 'Dodaj do ulubionych' }}
              </BaseButton>
              <BaseButton variant="gold" @click="startBooking()"><Scissors :size="16" /> Zarezerwuj wizytę</BaseButton>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-6 grid grid-cols-1 gap-6 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div class="space-y-8">
          <!-- OPIS -->
          <section class="card p-4 sm:p-5 lg:p-6">
            <h2 class="font-display text-xl font-bold">O salonie</h2>
            <p class="mt-3 text-sm leading-relaxed text-ink-600">{{ salon.description || 'Salon nie dodał jeszcze opisu.' }}</p>
            <div class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div class="rounded-2xl bg-ink-50 p-3">
                <p class="text-xs text-ink-400">Rezerwacje</p>
                <p class="mt-0.5 font-semibold">{{ salon.bookings_count }}</p>
              </div>
              <div class="rounded-2xl bg-ink-50 p-3">
                <p class="text-xs text-ink-400">Pracownicy</p>
                <p class="mt-0.5 font-semibold">{{ salon.employees.length }}</p>
              </div>
              <div class="rounded-2xl bg-ink-50 p-3">
                <p class="text-xs text-ink-400">Usługi</p>
                <p class="mt-0.5 font-semibold">{{ salon.services.length }}</p>
              </div>
            </div>
          </section>

          <!-- USŁUGI -->
          <section class="card p-4 sm:p-5 lg:p-6">
            <h2 class="font-display text-xl font-bold">Usługi i cennik</h2>
            <div v-for="[cat, list] in servicesByCategory" :key="cat" class="mt-5">
              <p class="text-xs font-semibold uppercase tracking-wide text-gold-600">{{ SERVICE_CATEGORIES[cat] || cat }}</p>
              <div class="mt-2 divide-y divide-ink-100">
                <div v-for="s in list" :key="s.id" class="flex items-center justify-between gap-4 py-3">
                  <div class="min-w-0">
                    <p class="font-semibold text-ink-900">{{ s.name }}</p>
                    <p class="flex items-center gap-1 text-xs text-ink-500"><Clock :size="12" /> {{ s.duration_minutes }} min</p>
                  </div>
                  <div class="flex shrink-0 items-center gap-3">
                    <span class="font-display text-lg font-bold text-gold-700">{{ price(s.price) }}</span>
                    <BaseButton size="sm" variant="outline" @click="startBooking(s.id)">Rezerwuj</BaseButton>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- PRACOWNICY -->
          <section class="card p-4 sm:p-5 lg:p-6">
            <h2 class="font-display text-xl font-bold">Zespół</h2>
            <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div v-for="e in salon.employees" :key="e.id" class="flex items-center gap-4 rounded-2xl border border-ink-100 p-4">
                <div class="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gold-100 font-display text-lg font-bold text-gold-700">
                  {{ e.full_name.split(' ').map((x) => x[0]).slice(0, 2).join('') }}
                </div>
                <div class="min-w-0">
                  <p class="truncate font-semibold text-ink-900">{{ e.full_name }}</p>
                  <p class="truncate text-xs text-ink-500">{{ e.title || 'Fryzjer / Barber' }}</p>
                  <StarRating :value="e.rating_avg" :count="e.rating_count" :size="12" />
                </div>
              </div>
            </div>
          </section>

          <!-- GALERIA -->
          <section v-if="salon.gallery.length" class="card p-6">
            <h2 class="font-display text-xl font-bold">Galeria realizacji</h2>
            <div class="mt-4 grid grid-cols-2 gap-3 xs:grid-cols-2 sm:grid-cols-3">
              <button v-for="g in salon.gallery" :key="g.id" class="group overflow-hidden rounded-2xl" @click="activeImage = g.url">
                <img :src="g.url" :alt="g.caption || 'Realizacja'" class="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              </button>
            </div>
          </section>

          <!-- OPINIE -->
          <section class="card p-4 sm:p-5 lg:p-6">
            <h2 class="font-display text-xl font-bold">Opinie klientów ({{ reviews.length }})</h2>
            <p v-if="!reviews.length" class="mt-3 text-sm text-ink-500">Ten salon nie ma jeszcze opinii.</p>
            <div v-else class="mt-4 space-y-4">
              <div v-for="r in reviews" :key="r.id" class="rounded-2xl border border-ink-100 p-4">
                <div class="flex items-center justify-between gap-3">
                  <p class="font-semibold text-ink-900">{{ r.client_name || 'Klient' }}</p>
                  <StarRating :value="r.rating" :size="13" />
                </div>
                <p class="mt-2 text-sm text-ink-600">{{ r.comment }}</p>
                <p class="mt-2 text-xs text-ink-400">{{ r.service_name }} · {{ formatDate(r.created_at) }}</p>
              </div>
            </div>
          </section>
        </div>

        <!-- SIDEBAR -->
        <aside class="space-y-6">
          <div class="card p-4 sm:p-5 lg:sticky lg:top-24 lg:p-6">
            <h3 class="font-display text-lg font-bold">Kontakt</h3>
            <ul class="mt-4 space-y-3 text-sm">
              <li class="flex items-start gap-2.5"><MapPin :size="16" class="mt-0.5 shrink-0 text-gold-500" /> <span>{{ salon.street }}<br />{{ salon.postal_code }} {{ salon.city }}</span></li>
              <li v-if="salon.phone" class="flex items-center gap-2.5"><Phone :size="16" class="text-gold-500" /> {{ salon.phone }}</li>
              <li v-if="salon.website" class="flex items-center gap-2.5"><Globe :size="16" class="text-gold-500" /> {{ salon.website }}</li>
            </ul>
            <div v-if="salon.latitude && salon.longitude" class="mt-4 overflow-hidden rounded-2xl border border-ink-100">
              <iframe
                :src="`https://www.openstreetmap.org/export/embed.html?bbox=${salon.longitude - 0.01}%2C${salon.latitude - 0.008}%2C${salon.longitude + 0.01}%2C${salon.latitude + 0.008}&layer=mapnik&marker=${salon.latitude}%2C${salon.longitude}`"
                class="h-44 w-full"
                loading="lazy"
                title="Lokalizacja salonu"
              />
            </div>
            <BaseButton variant="gold" block class="mt-5" @click="startBooking()">Zarezerwuj termin</BaseButton>
          </div>
        </aside>
      </div>
    </template>

    <!-- LIGHTBOX -->
    <Teleport to="body">
      <div v-if="activeImage" class="fixed inset-0 z-[95] grid place-items-center bg-ink-950/90 p-4" @click="activeImage = null">
        <img :src="activeImage" class="max-h-[88vh] max-w-full rounded-2xl object-contain" alt="Realizacja" />
      </div>
    </Teleport>
  </div>
</template>
