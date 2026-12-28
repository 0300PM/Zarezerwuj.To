import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'

export const API_BASE = (import.meta.env.VITE_API_BASE as string) || '/api/v1'

/** Tryb demonstracyjny: VITE_USE_MOCKS=true podmienia warstwę HTTP na lokalne dane. */
export const USE_MOCKS = String(import.meta.env.VITE_USE_MOCKS || '') === 'true'

const ACCESS_KEY = 'zt_access_token'
const REFRESH_KEY = 'zt_refresh_token'

export const tokenStore = {
  get access() {
    return localStorage.getItem(ACCESS_KEY)
  },
  get refresh() {
    return localStorage.getItem(REFRESH_KEY)
  },
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access)
    localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

export const http: AxiosInstance = axios.create({
  baseURL: API_BASE,
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
})

if (USE_MOCKS) {
  // W trybie demo adapter podmienia transport od razu – pierwszy request nie zdąży uciec do sieci.
  http.defaults.adapter = (config) => mockAdapterPromise.then((m) => m.mockAdapter(config))
}

const mockAdapterPromise = USE_MOCKS ? import('./mockAdapter') : Promise.resolve({ mockAdapter: undefined as never })

http.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.access
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let refreshing: Promise<string | null> | null = null

async function refreshToken(): Promise<string | null> {
  const refresh = tokenStore.refresh
  if (!refresh) return null
  try {
    const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refresh_token: refresh })
    tokenStore.set(data.access_token, data.refresh_token)
    return data.access_token as string
  } catch {
    tokenStore.clear()
    return null
  }
}

http.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean }
    if (error.response?.status === 401 && original && !original._retry && !original.url?.includes('/auth/')) {
      original._retry = true
      refreshing = refreshing ?? refreshToken()
      const newToken = await refreshing
      refreshing = null
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`
        return http(original)
      }
      tokenStore.clear()
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.dispatchEvent(new CustomEvent('zt:unauthorized'))
      }
    }
    return Promise.reject(error)
  },
)

export interface ApiErrorShape {
  detail?: string
  code?: string
  errors?: { field: string; message: string }[]
}

export function apiErrorMessage(error: unknown, fallback = 'Wystąpił nieoczekiwany błąd.'): string {
  const e = error as AxiosError<ApiErrorShape>
  if (e?.response?.data?.detail) {
    if (e.response.data.errors?.length) {
      return e.response.data.errors.map((x) => x.message).join(' • ')
    }
    return e.response.data.detail
  }
  if (e?.code === 'ECONNABORTED') return 'Serwer nie odpowiedział na czas. Spróbuj ponownie.'
  if (e?.message === 'Network Error') return 'Brak połączenia z serwerem.'
  return fallback
}

export function apiErrorCode(error: unknown): string | undefined {
  const e = error as AxiosError<ApiErrorShape>
  return e?.response?.data?.code
}
