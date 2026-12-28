<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bell, CalendarCheck, ChevronDown, LogOut, Menu, Scissors, User as UserIcon, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/auth'
import { useNotificationStore } from '@/stores/notifications'

const auth = useAuthStore()
const notifications = useNotificationStore()
const route = useRoute()
const router = useRouter()

const mobileOpen = ref(false)
const userMenu = ref(false)
const bellOpen = ref(false)

const links = [
  { to: '/', label: 'Strona główna' },
  { to: '/szukaj', label: 'Znajdź fryzjera' },
  { to: '/salony', label: 'Salony' },
  { to: '/jak-to-dziala', label: 'Jak to działa' },
]

const dashboardLink = computed(() => {
  if (auth.isAdmin) return '/admin'
  if (auth.isBarber) return '/panel'
  return '/klient'
})

const initials = computed(() => (auth.user?.full_name || 'U').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase())

function closeAll() {
  mobileOpen.value = false
  userMenu.value = false
  bellOpen.value = false
}

async function logout() {
  await auth.logout()
  notifications.reset()
  closeAll()
  router.push('/')
}

async function openBell() {
  bellOpen.value = !bellOpen.value
  userMenu.value = false
  if (bellOpen.value) await notifications.fetch()
}

watch(() => route.fullPath, closeAll)

onMounted(async () => {
  if (auth.isAuthenticated) {
    await notifications.fetch()
  }
})
</script>

<template>
  <header class="sticky top-0 z-50 border-b border-ink-100/80 bg-white/85 backdrop-blur-lg">
    <div class="container-page flex h-16 items-center justify-between gap-4">
      <RouterLink to="/" class="flex items-center gap-2.5" @click="closeAll">
        <span class="grid h-9 w-9 place-items-center rounded-xl bg-ink-900 text-gold-400"><Scissors :size="18" /></span>
        <span class="font-display text-base font-bold tracking-tight sm:text-lg">Zarezerwuj<span class="text-gold-500">.To</span></span>
      </RouterLink>

      <nav class="hidden items-center gap-1 lg:flex">
        <RouterLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="rounded-full px-4 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-ink-900"
          active-class="bg-ink-50 text-ink-900"
        >
          {{ l.label }}
        </RouterLink>
      </nav>

      <div class="flex items-center gap-2">
        <template v-if="auth.isAuthenticated">
          <div class="relative">
            <button class="relative grid h-10 w-10 place-items-center rounded-full text-ink-600 hover:bg-ink-50" aria-label="Powiadomienia" @click="openBell">
              <Bell :size="19" />
              <span v-if="notifications.unread > 0" class="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold-400 px-1 text-[10px] font-bold text-ink-900">{{ notifications.unread }}</span>
            </button>
            <div v-if="bellOpen" class="fixed left-3 right-3 top-16 z-50 mt-1 max-h-[70vh] overflow-y-auto rounded-3xl border border-ink-100 bg-white p-3 shadow-lift sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80 sm:max-h-none">
              <div class="flex items-center justify-between px-2 pb-2">
                <p class="text-sm font-semibold">Powiadomienia</p>
                <button v-if="notifications.unread > 0" class="text-xs font-medium text-gold-700 hover:underline" @click="notifications.markAllRead()">Oznacz wszystkie</button>
              </div>
              <div class="max-h-80 space-y-1 overflow-y-auto">
                <p v-if="!notifications.items.length" class="px-2 py-6 text-center text-sm text-ink-400">Brak powiadomień</p>
                <button
                  v-for="n in notifications.items"
                  :key="n.id"
                  class="block w-full rounded-2xl px-3 py-2 text-left transition-colors hover:bg-ink-50"
                  :class="n.is_read ? 'opacity-60' : ''"
                  @click="notifications.markRead(n.id)"
                >
                  <p class="text-sm font-semibold text-ink-900">{{ n.title }}</p>
                  <p class="text-xs text-ink-500">{{ n.body }}</p>
                </button>
              </div>
            </div>
          </div>

          <div class="relative">
            <button class="flex items-center gap-2 rounded-full border border-ink-200 py-1 pl-1 pr-2.5 hover:border-ink-900" @click="userMenu = !userMenu; bellOpen = false">
              <span class="grid h-8 w-8 place-items-center rounded-full bg-gold-400 text-xs font-bold text-ink-900">{{ initials }}</span>
              <span class="hidden text-sm font-medium sm:block">{{ auth.user?.full_name.split(' ')[0] }}</span>
              <ChevronDown :size="16" class="text-ink-400" />
            </button>
            <div v-if="userMenu" class="absolute right-0 mt-2 w-56 rounded-3xl border border-ink-100 bg-white p-2 shadow-lift max-[380px]:w-52">
              <RouterLink :to="dashboardLink" class="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm hover:bg-ink-50"><CalendarCheck :size="16" /> Mój panel</RouterLink>
              <RouterLink to="/klient" class="flex items-center gap-2 rounded-2xl px-3 py-2 text-sm hover:bg-ink-50"><UserIcon :size="16" /> Moje konto</RouterLink>
              <button class="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-sm text-rose-600 hover:bg-rose-50" @click="logout"><LogOut :size="16" /> Wyloguj się</button>
            </div>
          </div>
        </template>
        <template v-else>
          <RouterLink to="/login" class="hidden rounded-full px-4 py-2 text-sm font-medium text-ink-700 hover:bg-ink-50 sm:block">Zaloguj się</RouterLink>
          <RouterLink to="/rejestracja" class="btn-gold btn-sm hidden sm:inline-flex">Dołącz za darmo</RouterLink>
        </template>
        <button class="grid h-10 w-10 place-items-center rounded-full text-ink-700 hover:bg-ink-50 lg:hidden" aria-label="Menu" @click="mobileOpen = !mobileOpen">
          <X v-if="mobileOpen" :size="20" />
          <Menu v-else :size="20" />
        </button>
      </div>
    </div>

    <div v-if="mobileOpen" class="border-t border-ink-100 bg-white lg:hidden">
      <div class="container-page flex flex-col gap-1 py-3">
        <RouterLink v-for="l in links" :key="l.to" :to="l.to" class="rounded-2xl px-4 py-3 text-sm font-medium text-ink-700 hover:bg-ink-50">{{ l.label }}</RouterLink>
        <template v-if="!auth.isAuthenticated">
          <RouterLink to="/login" class="rounded-2xl px-4 py-3 text-sm font-medium text-ink-700 hover:bg-ink-50">Zaloguj się</RouterLink>
          <RouterLink to="/rejestracja" class="btn-gold mt-1 w-full">Dołącz za darmo</RouterLink>
        </template>
        <RouterLink v-else :to="dashboardLink" class="btn-primary mt-1 w-full">Mój panel</RouterLink>
      </div>
    </div>
  </header>
</template>
