import { accountHandlers } from './demo/account-handlers';
import { catalogHandlers } from './demo/catalog-handlers';
import { createSeed, writeState } from './demo/store';
import type { DemoHandler } from './demo/types';

const handlers: Record<string, DemoHandler> = {
  ...catalogHandlers,
  ...accountHandlers,
};

const resolve = (method: string, path: string): DemoHandler | null => {
  const direct = `${method} ${path}`;

  if (handlers[direct]) {
    return handlers[direct];
  }

  const prefix = Object.keys(handlers)
    .filter((key) => key.startsWith(`${method} `))
    .find((key) => path.startsWith(key.slice(method.length + 1)));

  return prefix ? handlers[prefix] ?? null : null;
};

export function useDemoApi() {
  const request = async <T>(
    path: string,
    method: string,
    query: Record<string, unknown> = {},
    body: Record<string, unknown> = {},
  ): Promise<T> => {
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 180));

    const handler = resolve(method, path);

    if (!handler) {
      throw new Error(`Brak mocka dla ${method} ${path}`);
    }

    return handler(path, query, body) as T;
  };

  const reset = () => {
    writeState(createSeed());
  };

  return {
    request,
    get: <T>(path: string, query?: Record<string, unknown>) => request<T>(path, 'GET', query ?? {}),
    post: <T>(path: string, body?: unknown) => request<T>(path, 'POST', {}, (body ?? {}) as Record<string, unknown>),
    patch: <T>(path: string, body?: unknown) => request<T>(path, 'PATCH', {}, (body ?? {}) as Record<string, unknown>),
    put: <T>(path: string, body?: unknown) => request<T>(path, 'PUT', {}, (body ?? {}) as Record<string, unknown>),
    remove: <T>(path: string) => request<T>(path, 'DELETE'),
    reset,
  };
}
