<script setup lang="ts">
definePageMeta({ layout: 'app-layout' });

useSeo({ title: 'Tożsamość — Zarezerwuj.To', description: 'Ustaw markę, adres publicznej strony i domyślny język.', robots: 'noindex, nofollow' });

interface IdentityPage {
  identity: {
    mode: 'services' | 'properties';
    brand_name: string;
    slug: string;
    default_language_code: string | null;
    default_currency_code: string | null;
    default_country_code: string | null;
    is_public: boolean;
  };
  languages: { language_tag: string; name: string }[];
  currencies: { currency_code: string; name: string }[];
  countries: { iso_alpha2: string; official_name: string }[];
}

const api = useApi();
const { showFlash } = useFlash();

const page = ref<IdentityPage | null>(null);
const form = reactive<IdentityPage['identity']>({
  mode: 'services',
  brand_name: '',
  slug: '',
  default_language_code: null,
  default_currency_code: null,
  default_country_code: null,
  is_public: false,
});

const load = async () => {
  page.value = await api.get<IdentityPage>('/api/identity');
  Object.assign(form, page.value.identity);
};

const submit = async () => {
  try {
    await api.patch('/api/identity', { ...form });
    showFlash('Zapisano tożsamość.');
    await load();
  } catch (error: unknown) {
    showFlash((error as Error).message, 'error');
  }
};

onMounted(() => void load());
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold tracking-tight">Tożsamość</h1>

    <BaseCard v-if="page" title="Podstawowe dane" subtitle="Tryb decyduje, które sekcje są dostępne w panelu.">
      <form class="grid gap-4 sm:grid-cols-2" @submit.prevent="submit">
        <FormField label="Tryb" for-id="identity-mode">
          <BaseSelect
            id="identity-mode"
            v-model="form.mode"
            :options="[
              { value: 'services', label: 'Usługi' },
              { value: 'properties', label: 'Nieruchomości' },
            ]"
          />
        </FormField>
        <FormField label="Nazwa marki" for-id="identity-brand">
          <BaseInput id="identity-brand" v-model="form.brand_name" />
        </FormField>
        <FormField label="Slug" for-id="identity-slug" hint="Adres publicznej strony rezerwacji.">
          <BaseInput id="identity-slug" v-model="form.slug" placeholder="moja-marka" />
        </FormField>
        <FormField label="Język domyślny" for-id="identity-language">
          <BaseSelect
            id="identity-language"
            v-model="form.default_language_code"
            :options="page.languages.map((item) => ({ value: item.language_tag, label: item.name }))"
          />
        </FormField>
        <FormField label="Waluta domyślna" for-id="identity-currency">
          <BaseSelect
            id="identity-currency"
            v-model="form.default_currency_code"
            :options="page.currencies.map((item) => ({ value: item.currency_code, label: item.name }))"
          />
        </FormField>
        <FormField label="Kraj domyślny" for-id="identity-country">
          <BaseSelect
            id="identity-country"
            v-model="form.default_country_code"
            :options="page.countries.map((item) => ({ value: item.iso_alpha2, label: item.official_name }))"
          />
        </FormField>
        <div class="flex items-center gap-3 sm:col-span-2">
          <input id="identity-public" v-model="form.is_public" type="checkbox" class="h-4 w-4 rounded border-ink-300 text-moss-600" />
          <label for="identity-public" class="text-sm text-ink-600 dark:text-ink-200">Publiczna strona rezerwacji</label>
        </div>
        <div class="sm:col-span-2">
          <BaseButton type="submit">Zapisz</BaseButton>
        </div>
      </form>
    </BaseCard>
  </div>
</template>
