<script setup lang="ts">
import { computed } from 'vue'
import { MapPin, Star, Clock, ArrowRight } from 'lucide-vue-next'
import type { SalonCard } from '@/types'
import { useFormat, SALON_TYPES } from '@/composables/useFormat'

const props = defineProps<{ salon: SalonCard }>()
const { formatDateTime, price } = useFormat()

const priceRange = computed(() => {
  if (props.salon.price_min === null) return '—'
  if (props.salon.price_max === null || props.salon.price_max === props.salon.price_min) return price(props.salon.price_min)
  return `${price(props.salon.price_min)} – ${price(props.salon.price_max)}`
})

const cover = computed(
  () =>
    props.salon.cover_image_url ||
    'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80',
)
</script>

<template>
  <RouterLink
    :to="`/salon/${salon.id}`"
    class="group card overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift"
  >
    <div class="relative aspect-[16/10] overflow-hidden bg-ink-100">
      <img :src="cover" :alt="salon.name" loading="lazy" class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      <div class="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-ink-950/70 to-transparent" />
      <div class="absolute left-3 top-3 flex flex-wrap gap-1.5">
        <span v-if="salon.is_promoted" class="badge bg-gold-400 text-ink-900">★ Wyróżniony</span>
        <span v-if="salon.is_verified" class="badge bg-white/90 text-ink-800">Zweryfikowany</span>
      </div>
      <div class="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink-900">
        <Star :size="13" class="fill-gold-400 text-gold-400" /> {{ salon.rating_avg.toFixed(1) }}
        <span class="font-normal text-ink-400">({{ salon.rating_count }})</span>
      </div>
    </div>

    <div class="p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h3 class="truncate font-display text-lg font-bold text-ink-900">{{ salon.name }}</h3>
          <p class="mt-0.5 text-sm text-ink-500">{{ salon.barber_name || SALON_TYPES[salon.type] }}</p>
        </div>
        <span class="badge-muted shrink-0">{{ SALON_TYPES[salon.type] }}</span>
      </div>

      <div class="mt-3 flex items-center gap-1.5 text-sm text-ink-500">
        <MapPin :size="15" class="shrink-0 text-gold-500" />
        <span class="truncate">{{ salon.street }}, {{ salon.city }}</span>
      </div>

      <div class="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-ink-50 p-3 text-xs">
        <div>
          <p class="text-ink-400">Ceny</p>
          <p class="mt-0.5 font-semibold text-ink-900">{{ priceRange }}</p>
        </div>
        <div>
          <p class="text-ink-400">Najbliższy termin</p>
          <p class="mt-0.5 flex items-center gap-1 font-semibold text-ink-900">
            <Clock :size="12" class="text-emerald-600" />
            {{ salon.next_available_at ? formatDateTime(salon.next_available_at) : 'Brak' }}
          </p>
        </div>
      </div>

      <div class="mt-4 flex items-center justify-between">
        <span class="text-xs text-ink-400">{{ salon.services_count }} usług · {{ salon.employees_count }} pracowników</span>
        <span class="inline-flex items-center gap-1 text-sm font-semibold text-gold-700 group-hover:gap-2 transition-all">
          Zobacz profil <ArrowRight :size="15" />
        </span>
      </div>
    </div>
  </RouterLink>
</template>
