import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { tokenStore } from '@/services/http'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/PublicLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
      { path: 'szukaj', name: 'search', component: () => import('@/views/SearchView.vue') },
      { path: 'salony', name: 'salons', component: () => import('@/views/SalonsView.vue') },
      { path: 'jak-to-dziala', name: 'how', component: () => import('@/views/HowItWorksView.vue') },
      { path: 'salon/:id', name: 'salon', component: () => import('@/views/SalonDetailView.vue') },
      { path: 'salon/:id/rezerwuj', name: 'booking', component: () => import('@/views/BookingView.vue') },
      { path: 'login', name: 'login', component: () => import('@/views/auth/LoginView.vue'), meta: { guest: true } },
      { path: 'rejestracja', name: 'register', component: () => import('@/views/auth/RegisterView.vue'), meta: { guest: true } },
      { path: ':pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
    ],
  },
  {
    path: '/klient',
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'client-bookings', component: () => import('@/views/client/ClientBookingsView.vue') },
      { path: 'historia', name: 'client-history', component: () => import('@/views/client/ClientHistoryView.vue') },
      { path: 'ulubione', name: 'client-favorites', component: () => import('@/views/client/ClientFavoritesView.vue') },
      { path: 'lojalnosc', name: 'client-loyalty', component: () => import('@/views/client/ClientLoyaltyView.vue') },
      { path: 'profil', name: 'client-profile', component: () => import('@/views/client/ClientProfileView.vue') },
    ],
  },
  {
    path: '/panel',
    meta: { requiresAuth: true, roles: ['barber', 'admin'] },
    children: [
      { path: '', name: 'barber-dashboard', component: () => import('@/views/barber/BarberDashboardView.vue') },
      { path: 'kalendarz', name: 'barber-calendar', component: () => import('@/views/barber/BarberCalendarView.vue') },
      { path: 'uslugi', name: 'barber-services', component: () => import('@/views/barber/BarberServicesView.vue') },
      { path: 'pracownicy', name: 'barber-employees', component: () => import('@/views/barber/BarberEmployeesView.vue') },
      { path: 'klienci', name: 'barber-clients', component: () => import('@/views/barber/BarberClientsView.vue') },
      { path: 'opinie', name: 'barber-reviews', component: () => import('@/views/barber/BarberReviewsView.vue') },
      { path: 'ustawienia', name: 'barber-settings', component: () => import('@/views/barber/BarberSettingsView.vue') },
    ],
  },
  {
    path: '/admin',
    meta: { requiresAuth: true, roles: ['admin'] },
    children: [
      { path: '', name: 'admin-dashboard', component: () => import('@/views/admin/AdminDashboardView.vue') },
      { path: 'uzytkownicy', name: 'admin-users', component: () => import('@/views/admin/AdminUsersView.vue') },
      { path: 'salony', name: 'admin-salons', component: () => import('@/views/admin/AdminSalonsView.vue') },
      { path: 'opinie', name: 'admin-reviews', component: () => import('@/views/admin/AdminReviewsView.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/404' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, saved) {
    if (saved) return saved
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()

  if (!auth.initialized && tokenStore.access) {
    await auth.fetchMe()
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  const roles = to.meta.roles as string[] | undefined
  if (roles && auth.role && !roles.includes(auth.role)) {
    if (auth.role === 'admin') return '/admin'
    if (auth.role === 'barber') return '/panel'
    return '/klient'
  }

  if (to.meta.guest && auth.isAuthenticated) {
    return auth.isAdmin ? '/admin' : auth.isBarber ? '/panel' : '/klient'
  }

  return true
})

export default router
