import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '@/services/api'
import { tokenStore } from '@/services/http'
import type { User } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const loading = ref(false)
  const initialized = ref(false)

  const isAuthenticated = computed(() => !!user.value && !!tokenStore.access)
  const role = computed(() => user.value?.role ?? null)
  const isAdmin = computed(() => role.value === 'admin')
  const isBarber = computed(() => role.value === 'barber')
  const isClient = computed(() => role.value === 'client')

  function applySession(data: { user: User; tokens: { access_token: string; refresh_token: string } }) {
    tokenStore.set(data.tokens.access_token, data.tokens.refresh_token)
    user.value = data.user
    initialized.value = true
  }

  async function login(email: string, password: string) {
    loading.value = true
    try {
      const data = await authApi.login(email, password)
      applySession(data)
      return data.user
    } finally {
      loading.value = false
    }
  }

  async function register(payload: Record<string, unknown>) {
    loading.value = true
    try {
      const data = await authApi.register(payload)
      applySession(data)
      return data.user
    } finally {
      loading.value = false
    }
  }

  async function googleLogin(idToken: string) {
    const data = await authApi.google(idToken)
    applySession(data)
    return data.user
  }

  async function fetchMe() {
    if (!tokenStore.access) {
      initialized.value = true
      return null
    }
    try {
      user.value = await authApi.me()
    } catch {
      tokenStore.clear()
      user.value = null
    } finally {
      initialized.value = true
    }
    return user.value
  }

  async function logout() {
    try {
      if (tokenStore.refresh) await authApi.logout(tokenStore.refresh)
    } catch {
      /* ignorujemy – i tak czyścimy sesję */
    }
    tokenStore.clear()
    user.value = null
  }

  function setUser(u: User) {
    user.value = u
  }

  return { user, loading, initialized, isAuthenticated, role, isAdmin, isBarber, isClient, login, register, googleLogin, fetchMe, logout, setUser }
})
