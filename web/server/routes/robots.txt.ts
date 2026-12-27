import { defineEventHandler, setHeader } from 'nitro/h3';

export default defineEventHandler((event) => {
  const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL ?? 'https://zarezerwuj.to').replace(/\/$/, '');

  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /dashboard',
    'Disallow: /identity',
    'Disallow: /activities',
    'Disallow: /branches',
    'Disallow: /units',
    'Disallow: /prices',
    'Disallow: /properties',
    'Disallow: /region',
    'Disallow: /integrations',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
  ].join('\n');

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8');
  setHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=86400');

  return body;
});
