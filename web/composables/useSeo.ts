interface SeoInput {
  title: string;
  description: string;
  path?: string;
  image?: string;
  type?: 'website' | 'article';
  robots?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

export const useSeo = (input: SeoInput) => {
  const config = useRuntimeConfig();
  const route = useRoute();
  const siteUrl = (config.public.siteUrl as string) || 'https://zarezerwuj.to';
  const appName = (config.public.appName as string) || 'Zarezerwuj.To';
  const path = input.path ?? route.path;
  const canonical = `${siteUrl.replace(/\/$/, '')}${path === '/' ? '' : path}`;
  const image = input.image ?? `${siteUrl.replace(/\/$/, '')}/og-image.svg`;
  const robots = input.robots ?? 'index, follow, max-image-preview:large';

  useSeoMeta({
    title: input.title,
    description: input.description,
    robots,
    ogType: input.type ?? 'website',
    ogSiteName: appName,
    ogTitle: input.title,
    ogDescription: input.description,
    ogUrl: canonical,
    ogImage: image,
    ogLocale: 'pl_PL',
    twitterCard: 'summary_large_image',
    twitterTitle: input.title,
    twitterDescription: input.description,
    twitterImage: image,
  });

  useHead({
    link: [{ rel: 'canonical', href: canonical }],
  });

  if (input.jsonLd) {
    const payload = Array.isArray(input.jsonLd) ? input.jsonLd : [input.jsonLd];

    useHead({
      script: payload.map((item) => ({
        type: 'application/ld+json',
        innerHTML: JSON.stringify(item),
      })),
    });
  }

  return { canonical, siteUrl, appName };
};
