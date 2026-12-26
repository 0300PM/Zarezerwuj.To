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

const DEMO_FLAG = 'zarezerwujto.demo';

export function useAuth() {
  const api = useApi();
  const user = useState<AuthUser | null>('auth-user', () => null);
  const loaded = useState<boolean>('auth-loaded', () => false);
  const demo = useState<boolean>('demo-mode', () => false);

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

  const startDemo = async () => {
    demo.value = true;

    if (import.meta.client) {
      localStorage.setItem(DEMO_FLAG, '1');
    }

    loaded.value = false;
    await load();

    return user.value;
  };

  const stopDemo = async () => {
    demo.value = false;

    if (import.meta.client) {
      localStorage.removeItem(DEMO_FLAG);
    }

    loaded.value = false;
    user.value = null;
    await navigateTo('/');
  };

  const logout = async () => {
    if (demo.value) {
      await stopDemo();
      return;
    }

    await api.post('/api/auth/logout');
    user.value = null;
    await navigateTo('/');
  };

  const restoreDemo = () => {
    if (!import.meta.client) {
      return;
    }

    if (localStorage.getItem(DEMO_FLAG) === '1') {
      demo.value = true;
      loaded.value = false;
    }
  };

  const bookingMode = computed(() => user.value?.identity?.mode ?? 'services');
  const isAuthenticated = computed(() => Boolean(user.value));

  return { user, load, logout, startDemo, stopDemo, restoreDemo, demo, bookingMode, isAuthenticated };
}
