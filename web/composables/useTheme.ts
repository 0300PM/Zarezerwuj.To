export function useTheme() {
  const isDark = useState<boolean>('theme-dark', () => false);

  const applyTheme = (value: boolean) => {
    if (!import.meta.client) {
      return;
    }

    document.documentElement.classList.toggle('dark', value);
    localStorage.setItem('zarezerwujto.theme', value ? 'dark' : 'light');
  };

  const toggleTheme = () => {
    isDark.value = !isDark.value;
    applyTheme(isDark.value);
  };

  const initTheme = () => {
    if (!import.meta.client) {
      return;
    }

    const stored = localStorage.getItem('zarezerwujto.theme');

    isDark.value = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(isDark.value);
  };

  return { isDark, toggleTheme, initTheme };
}
