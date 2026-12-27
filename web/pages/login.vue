<script setup lang="ts">
definePageMeta({ layout: 'auth-layout' });

const config = useRuntimeConfig();
const { showFlash } = useFlash();

useSeo({ title: 'Zaloguj się — Zarezerwuj.To', description: 'Zaloguj się kontem Google, aby zarządzać rezerwacjami w Zarezerwuj.To.' });

const startGoogleLogin = () => {
  const base = config.public.apiBase as string;

  window.location.href = `${base}/api/auth/google/redirect`;
};

onMounted(() => {
  const query = new URLSearchParams(window.location.search);

  if (query.get('error')) {
    showFlash('Logowanie nie powiodło się.', 'error');
  }
});
</script>

<template>
  <BaseCard :padded="true">
    <div class="space-y-5">
      <div>
        <h2 class="text-lg font-bold tracking-tight">Witaj ponownie</h2>
        <p class="mt-1 text-sm text-ink-500 dark:text-ink-300">Zaloguj się kontem Google, aby zarządzać rezerwacjami.</p>
      </div>

      <BaseButton block @click="startGoogleLogin">Kontynuuj z Google</BaseButton>

      <p class="text-center text-xs text-ink-400">
        Logując się, akceptujesz regulamin i politykę prywatności.
      </p>
    </div>
  </BaseCard>
</template>
