import tailwindcss from '@tailwindcss/vite';

const apiBase = process.env.NUXT_PUBLIC_API_BASE ?? 'http://localhost:3001';
const siteUrl = process.env.NUXT_PUBLIC_SITE_URL ?? 'https://zarezerwuj.to';

export default defineNuxtConfig({
  compatibilityDate: '2025-01-01',
  devtools: { enabled: false },
  css: ['~/assets/css/main.css'],
  hooks: {
    'vite:extend'(ctx) {
      ctx.config.plugins?.unshift(tailwindcss());
    },
  },
  vite: {
    build: {
      cssCodeSplit: true,
      target: 'es2022',
    },
  },
  experimental: {
    payloadExtraction: true,
  },
  nitro: {
    compressPublicAssets: true,
    prerender: {
      routes: ['/', '/legal', '/sitemap.xml', '/robots.txt'],
      crawlLinks: false,
    },
  },
  app: {
    head: {
      htmlAttrs: { lang: 'pl' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#207846' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap',
          media: 'print',
          onload: "this.media='all'",
        },
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
    },
  },
  runtimeConfig: {
    public: {
      apiBase,
      siteUrl,
      appName: process.env.NUXT_PUBLIC_APP_NAME ?? 'Zarezerwuj.To',
    },
  },
});
