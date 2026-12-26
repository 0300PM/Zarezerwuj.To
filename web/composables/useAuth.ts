export interface AuthUser {
  id: number;
  name: string;
  email: string;
  identity: {
    mode: 'services' | 'properties';
    brand_name: string;
    slug: string;
    default_language_code: string | null;
    default_currency_code: string | null;
    default_country_code: string | null;
    is_public: boolean;
  } | null;
}

export function useAuth() {
  const api = useApi();
  const user = useState<AuthUser | null>('auth-user', () => null);
  const loaded = useState<boolean>('auth-loaded', () => false);

  const load = async () => {
    if (loaded.value) {
      return user.value;
    }

    try {
      const response = await api.get<{ data: AuthUser | null }>('/api/auth/me');

      user.value = response.data;
    } catch {
      user.value = null;
    }

    loaded.value = true;

    return user.value;
  };

  const logout = async () => {
    await api.post('/api/auth/logout');
    user.value = null;
    await navigateTo('/');
  };

  const bookingMode = computed(() => user.value?.identity?.mode ?? 'services');
  const isAuthenticated = computed(() => Boolean(user.value));

  return { user, load, logout, bookingMode, isAuthenticated };
}
