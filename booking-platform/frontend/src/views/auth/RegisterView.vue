<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Scissors, UserPlus, Store } from 'lucide-vue-next'
import BaseButton from '@/components/ui/BaseButton.vue'
import { useAuthStore } from '@/stores/auth'
import { apiErrorMessage } from '@/services/http'
import { useToast } from '@/composables/useToast'
import { useSeo } from '@/composables/useSeo'

useSeo({ title: 'Rejestracja – załóż konto', description: 'Załóż darmowe konto klienta lub salonu w Zarezerwuj.To.', path: '/rejestracja', noindex: true })

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const role = ref<'client' | 'barber'>('client')
const fullName = ref('')
const email = ref('')
const phone = ref('')
const password = ref('')
const password2 = ref('')
const salonName = ref('')
const city = ref('')
const acceptTerms = ref(false)
const error = ref('')
const loading = ref(false)

onMounted(() => {
  if (route.query.role === 'barber') role.value = 'barber'
})

async function submit() {
  error.value = ''
  if (fullName.value.trim().length < 3) return (error.value = 'Podaj imię i nazwisko.')
  if (!/^\S+@\S+\.\S+$/.test(email.value)) return (error.value = 'Podaj poprawny adres e-mail.')
  if (password.value.length < 8) return (error.value = 'Hasło musi mieć minimum 8 znaków.')
  if (password.value !== password2.value) return (error.value = 'Hasła nie są identyczne.')
  if (!acceptTerms.value) return (error.value = 'Zaakceptuj regulamin i politykę prywatności.')
  if (role.value === 'barber' && salonName.value.trim().length < 3) return (error.value = 'Podaj nazwę salonu.')

  loading.value = true
  try {
    const payload: Record<string, unknown> = {
      full_name: fullName.value.trim(),
      email: email.value.trim(),
      phone: phone.value.trim() || null,
      password: password.value,
      role: role.value,
      accept_terms: true,
    }
    if (role.value === 'barber') {
      payload.salon_name = salonName.value.trim()
      payload.city = city.value.trim() || null
    }
    const user = await auth.register(payload)
    toast.success('Konto zostało utworzone. Witamy!')
    router.push(user.role === 'barber' ? '/panel' : '/klient')
  } catch (e) {
    error.value = apiErrorMessage(e, 'Nie udało się utworzyć konta.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="container-page grid min-h-[calc(100vh-4rem)] place-items-center py-12">
    <div class="w-full max-w-lg">
      <div class="text-center">
        <span class="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-ink-900 text-gold-400"><Scissors :size="22" /></span>
        <h1 class="mt-4 font-display text-3xl font-bold">Utwórz konto</h1>
        <p class="mt-1 text-sm text-ink-500">Dołącz do Zarezerwuj.To – to zajmie mniej niż minutę.</p>
      </div>

      <div class="mt-6 grid grid-cols-2 gap-3">
        <button
          class="flex flex-col items-center gap-1.5 rounded-2xl border px-4 py-4 text-sm font-semibold transition-all"
          :class="role === 'client' ? 'border-gold-400 bg-gold-50 ring-2 ring-gold-200' : 'border-ink-200 hover:border-ink-400'"
          @click="role = 'client'"
        >
          <UserPlus :size="20" /> Jestem klientem
        </button>
        <button
          class="flex flex-col items-center gap-1.5 rounded-2xl border px-4 py-4 text-sm font-semibold transition-all"
          :class="role === 'barber' ? 'border-gold-400 bg-gold-50 ring-2 ring-gold-200' : 'border-ink-200 hover:border-ink-400'"
          @click="role = 'barber'"
        >
          <Store :size="20" /> Prowadzę salon
        </button>
      </div>

      <form class="card mt-5 space-y-4 p-6" @submit.prevent="submit">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="sm:col-span-2">
            <label class="label">Imię i nazwisko *</label>
            <input v-model="fullName" class="input" placeholder="Anna Kowalska" />
          </div>
          <div>
            <label class="label">E-mail *</label>
            <input v-model="email" type="email" class="input" placeholder="anna@example.com" />
          </div>
          <div>
            <label class="label">Telefon</label>
            <input v-model="phone" class="input" placeholder="+48 600 000 000" />
          </div>
          <div>
            <label class="label">Hasło *</label>
            <input v-model="password" type="password" class="input" placeholder="min. 8 znaków" />
          </div>
          <div>
            <label class="label">Powtórz hasło *</label>
            <input v-model="password2" type="password" class="input" placeholder="powtórz hasło" />
          </div>

          <template v-if="role === 'barber'">
            <div>
              <label class="label">Nazwa salonu *</label>
              <input v-model="salonName" class="input" placeholder="Studio Fryzur Anna" />
            </div>
            <div>
              <label class="label">Miasto</label>
              <input v-model="city" class="input" placeholder="Warszawa" />
            </div>
          </template>
        </div>

        <label class="flex items-start gap-2.5 text-sm text-ink-600">
          <input v-model="acceptTerms" type="checkbox" class="mt-0.5 h-4 w-4 rounded border-ink-300 text-gold-500" />
          <span>Akceptuję <a href="#" class="link">regulamin</a> oraz <a href="#" class="link">politykę prywatności</a> (RODO).</span>
        </label>

        <p v-if="error" class="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{{ error }}</p>
        <BaseButton variant="gold" type="submit" block :loading="loading">Utwórz konto</BaseButton>
        <p class="text-center text-sm text-ink-500">Masz już konto? <RouterLink to="/login" class="link">Zaloguj się</RouterLink></p>
      </form>
    </div>
  </div>
</template>
