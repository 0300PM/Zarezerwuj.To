<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Scissors, LogIn } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useAuthStore } from '@/stores/auth'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { useSeo } from '@/composables/useSeo'

useSeo({ title: 'Zaloguj się', description: 'Zaloguj się do swojego konta Zarezerwuj.To.', path: '/login', noindex: true })

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

async function submit() {
  error.value = ''
  if (!email.value || !password.value) {
    error.value = 'Podaj adres e-mail i hasło.'
    return
  }
  loading.value = true
  try {
    const user = await auth.login(email.value.trim(), password.value)
    toast.success('Zalogowano pomyślnie.')
    const redirect = route.query.redirect as string | undefined
    if (redirect) router.push(redirect)
    else if (user.role === 'admin') router.push('/admin')
    else if (user.role === 'barber') router.push('/panel')
    else router.push('/klient')
  } catch (e) {
    error.value = apiErrorMessage(e, 'Nieprawidłowy e-mail lub hasło.')
  } finally {
    loading.value = false
  }
}

function fillDemo(role: 'client' | 'barber' | 'admin') {
  const map = {
    client: ['klient@zarezerwuj.to', 'Klient123!'],
    barber: ['salon@zarezerwuj.to', 'Salon123!'],
    admin: ['admin@zarezerwuj.to', 'Admin123!'],
  } as const
  email.value = map[role][0]
  password.value = map[role][1]
}
</script>

<template>
  <div class="container-page grid min-h-[calc(100vh-4rem)] place-items-center py-12">
    <div class="w-full max-w-md">
      <div class="text-center">
        <span class="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-ink-900 text-gold-400"><Scissors :size="22" /></span>
        <h1 class="mt-4 font-display text-3xl font-bold">Zaloguj się</h1>
        <p class="mt-1 text-sm text-ink-500">Zarządzaj swoimi rezerwacjami lub salonem.</p>
      </div>

      <form class="card mt-8 space-y-4 p-6" @submit.prevent="submit">
        <div>
          <label class="label">Adres e-mail</label>
          <input v-model="email" type="email" class="input" placeholder="twoj@email.pl" autocomplete="email" />
        </div>
        <div>
          <label class="label">Hasło</label>
          <input v-model="password" type="password" class="input" placeholder="••••••••" autocomplete="current-password" />
        </div>
        <p v-if="error" class="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{{ error }}</p>
        <BaseButton variant="gold" type="submit" block :loading="loading"><LogIn :size="16" /> Zaloguj się</BaseButton>

        <p class="text-center text-sm text-ink-500">
          Nie masz konta? <RouterLink to="/rejestracja" class="link">Zarejestruj się</RouterLink>
        </p>
      </form>

      <div class="mt-5 rounded-2xl border border-dashed border-ink-200 p-4 text-center">
        <p class="text-xs font-semibold uppercase tracking-wide text-ink-400">Konta demonstracyjne</p>
        <div class="mt-2 flex flex-wrap justify-center gap-2">
          <BaseButton variant="ghost" size="sm" @click="fillDemo('client')">Klient</BaseButton>
          <BaseButton variant="ghost" size="sm" @click="fillDemo('barber')">Fryzjer</BaseButton>
          <BaseButton variant="ghost" size="sm" @click="fillDemo('admin')">Administrator</BaseButton>
        </div>
      </div>
    </div>
  </div>
</template>
