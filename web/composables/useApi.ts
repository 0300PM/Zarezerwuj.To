interface ApiError {
  message?: string;
}

export function useApi() {
  const config = useRuntimeConfig();
  const demo = useState<boolean>('demo-mode', () => false);
  const demoApi = useDemoApi();

  const request = async <T>(path: string, options: Record<string, unknown> = {}): Promise<T> => {
    const method = String(options.method ?? 'GET').toUpperCase();

    if (demo.value) {
      return demoApi.request<T>(
        path,
        method,
        (options.query ?? {}) as Record<string, unknown>,
        (options.body ?? {}) as Record<string, unknown>,
      );
    }

    const base = config.public.apiBase as string;

    try {
      return await $fetch<T>(`${base}${path}`, {
        credentials: 'include',
        ...options,
      });
    } catch (error: unknown) {
      const payload = (error as { data?: ApiError })?.data;

      throw new Error(payload?.message ?? 'Request failed.');
    }
  };

  return {
    get: <T>(path: string, query?: Record<string, unknown>) => request<T>(path, { method: 'GET', query }),
    post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
    patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
    put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
    remove: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  };
}
