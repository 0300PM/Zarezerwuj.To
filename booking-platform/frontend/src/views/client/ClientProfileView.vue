<script setup lang="ts">
import { ref } from 'vue'
import DashboardLayout from '@/layouts/DashboardLayout.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { authApi } from '@/services/api'
import { apiErrorMessage } from '@/services/http'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'

const auth = useAuthStore()
const toast = useToast()

const fullName = ref(auth.user?.full_name || '')
const phone = ref(auth.user?.phone || '')
const saving = ref(false)
const error = ref('')

const curPass = ref('')
const newPass = ref('')
const passError = ref('')
const savingPass = ref(false)

async function save() {
  saving.value = true
  error.value = ''
  try {
    const user = await authApi.updateMe({ full_name: fullName.value, phone: phone.value || null } as never)
    auth.setUser(user)
    toast.success('Dane zostały zapisane.')
  } catch (e) {
    error.value = apiErrorMessage(e)
  } finally {
    saving.value = false
  }
}

async function changePassword() {
  savingPass.value = true
  passError.value = ''
  try {
    await authApi.changePassword(curPass.value, newPass.value)
    toast.success('Hasło zostało zmienione.')
    curPass.value = ''
    newPass.value = ''
  } catch (e) {
    passError.value = apiErrorMessage(e)
  } finally {
    savingPass.value = false
  }
}
</script>

<template>
  <DashboardLayout title="Mój profil" subtitle="Zarządzaj swoimi danymi i bezpieczeństwem konta.">
    <div class="grid gap-6 lg:grid-cols-2">
      <form class="card space-y-4 p-6" @submit.prevent="save">
        <h2 class="font-display text-lg font-bold">Dane osobowe</h2>
        <div>
          <label class="label">Imię i nazwisko</label>
          <input v-model="fullName" class="input" />
        </div>
        <div>
          <label class="label">Telefon</label>
          <input v-model="phone" class="input" placeholder="+48 600 000 000" />
        </div>
        <div>
          <label class="label">E-mail</label>
          <input :value="auth.user?.email" class="input bg-ink-50" disabled />
        </div>
        <p v-if="error" class="text-xs font-medium text-rose-600">{{ error }}</p>
        <BaseButton variant="gold" type="submit" :loading="saving">Zapisz zmiany</BaseButton>
      </form>

      <form class="card space-y-4 p-6" @submit.prevent="changePassword">
        <h2 class="font-display text-lg font-bold">Zmiana hasła</h2>
        <div>
          <label class="label">Obecne hasło</label>
          <input v-model="curPass" type="password" class="input" />
        </div>
        <div>
          <label class="label">Nowe hasło</label>
          <input v-model="newPass" type="password" class="input" placeholder="min. 8 znaków" />
        </div>
        <p v-if="passError" class="text-xs font-medium text-rose-600">{{ passError }}</p>
        <BaseButton variant="outline" type="submit" :loading="savingPass">Zmień hasło</BaseButton>
      </form>
    </div>
  </DashboardLayout>
</template>
