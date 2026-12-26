export interface FlashMessage {
  message: string;
  type: 'success' | 'error';
  expiresAt: number;
}

const STORAGE_KEY = 'zarezerwujto.flash';
const EVENT_NAME = 'zarezerwujto:flash';

export function useFlash() {
  const flash = useState<FlashMessage | null>('flash-message', () => null);

  const showFlash = (message: string, type: 'success' | 'error' = 'success', duration = 2000) => {
    flash.value = { message, type, expiresAt: Date.now() + duration };

    if (import.meta.client) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(flash.value));
    }
  };

  const hideFlash = () => {
    flash.value = null;

    if (import.meta.client) {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  };

  const restoreFlash = () => {
    if (!import.meta.client) {
      return;
    }

    const raw = sessionStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as FlashMessage;

      if (parsed.expiresAt > Date.now()) {
        flash.value = parsed;
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  };

  const registerListener = () => {
    if (!import.meta.client) {
      return;
    }

    window.addEventListener(EVENT_NAME, ((event: CustomEvent) => {
      const detail = event.detail ?? {};

      if (detail.message) {
        showFlash(detail.message, detail.type ?? 'success', detail.duration ?? 2000);
      }
    }) as EventListener);
  };

  return { flash, showFlash, hideFlash, restoreFlash, registerListener };
}
