// Generuje banery OG / social (PNG) na podstawie wektorowych szablonów SVG.
// Użycie: node scripts/generate-social.mjs
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(here, '../public/social')
await mkdir(out, { recursive: true })

const GOLD = '#D2A94A'
const GOLD_LIGHT = '#E8C877'
const INK = '#0B0C0E'
const INK_2 = '#1A1C20'
const MUTED = '#9AA0A6'

const FONT_SERIF = "Georgia, 'Times New Roman', serif"
const FONT_SANS = "Inter, Arial, Helvetica, sans-serif"

/** Znak firmowy: nożyczki w złocie na czerni */
const mark = (x, y, size, bg = INK_2, stroke = '#2E3238') => {
  const s = size / 96
  return `
  <g transform="translate(${x} ${y}) scale(${s})">
    <rect width="96" height="96" rx="24" fill="${bg}" stroke="${stroke}"/>
    <g fill="none" stroke="${GOLD}" stroke-width="6" stroke-linecap="round">
      <path d="M32 20 L58 68"/>
      <path d="M64 20 L38 68"/>
    </g>
    <circle cx="34" cy="78" r="7.5" fill="none" stroke="${GOLD}" stroke-width="5"/>
    <circle cx="62" cy="78" r="7.5" fill="none" stroke="${GOLD}" stroke-width="5"/>
  </g>`
}

const gradient = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0B0C0E"/>
      <stop offset=".55" stop-color="#141519"/>
      <stop offset="1" stop-color="#1F2126"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${GOLD_LIGHT}"/>
      <stop offset="1" stop-color="#96723D"/>
    </linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${GOLD}" stop-opacity=".28"/>
      <stop offset="1" stop-color="${GOLD}" stop-opacity="0"/>
    </radialGradient>
  </defs>`

/* ------------------------------------------------------------------ 1) OG 1200x630 */
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  ${gradient}
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="980" cy="120" r="300" fill="url(#glow)"/>
  <circle cx="120" cy="600" r="260" fill="url(#glow)" opacity=".6"/>
  <g stroke="${GOLD}" stroke-opacity=".16" fill="none">
    <circle cx="1010" cy="330" r="250"/>
    <circle cx="1010" cy="330" r="190"/>
    <circle cx="1010" cy="330" r="130"/>
  </g>

  ${mark(72, 62, 84, INK_2, '#2E3238')}
  <text x="176" y="122" font-family="${FONT_SERIF}" font-size="40" font-weight="700" fill="#FFFFFF">Zarezerwuj<tspan fill="${GOLD}">.To</tspan></text>

  <text x="72" y="248" font-family="${FONT_SERIF}" font-size="72" font-weight="700" fill="#FFFFFF">Twój fryzjer wolny</text>
  <text x="72" y="330" font-family="${FONT_SERIF}" font-size="72" font-weight="700" fill="url(#gold)">już dziś.</text>

  <text x="72" y="392" font-family="${FONT_SANS}" font-size="26" fill="${MUTED}">Znajdź salon lub barbera, wybierz termin i zarezerwuj</text>
  <text x="72" y="428" font-family="${FONT_SANS}" font-size="26" fill="${MUTED}">wizytę online w kilka sekund.</text>

  <g>
    <rect x="72" y="474" width="300" height="66" rx="33" fill="url(#gold)"/>
    <text x="222" y="516" text-anchor="middle" font-family="${FONT_SANS}" font-size="24" font-weight="700" fill="${INK}">Znajdź fryzjera</text>
    <rect x="392" y="474" width="280" height="66" rx="33" fill="none" stroke="#3A3E45"/>
    <text x="532" y="516" text-anchor="middle" font-family="${FONT_SANS}" font-size="24" font-weight="600" fill="#FFFFFF">Rezerwacje 24/7</text>
  </g>

  <g font-family="${FONT_SANS}" font-size="20" fill="${MUTED}">
    <text x="72" y="592">zarezerwuj.to</text>
    <text x="1128" y="592" text-anchor="end">fryzjer · barber · beauty</text>
  </g>
</svg>`

/* ------------------------------------------------- 2) Baner profilu FB (820x312) */
const fbCover = `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="312" viewBox="0 0 820 312">
  ${gradient}
  <rect width="820" height="312" fill="url(#bg)"/>
  <circle cx="700" cy="40" r="220" fill="url(#glow)"/>
  <g stroke="${GOLD}" stroke-opacity=".14" fill="none">
    <circle cx="700" cy="160" r="180"/><circle cx="700" cy="160" r="120"/>
  </g>
  ${mark(48, 42, 68, INK_2, '#2E3238')}
  <text x="132" y="90" font-family="${FONT_SERIF}" font-size="32" font-weight="700" fill="#FFFFFF">Zarezerwuj<tspan fill="${GOLD}">.To</tspan></text>
  <text x="48" y="186" font-family="${FONT_SERIF}" font-size="46" font-weight="700" fill="#FFFFFF">Rezerwuj wizyty online</text>
  <text x="48" y="232" font-family="${FONT_SANS}" font-size="22" fill="${MUTED}">Fryzjerzy i barberzy w Twojej okolicy – 24/7</text>
  <text x="48" y="272" font-family="${FONT_SANS}" font-size="19" font-weight="600" fill="${GOLD}">zarezerwuj.to</text>
</svg>`

/* ---------------------------------------------- 3) Baner X / Twitter (1200x675) */
const xBanner = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  ${gradient}
  <rect width="1200" height="675" fill="url(#bg)"/>
  <circle cx="1020" cy="90" r="280" fill="url(#glow)"/>
  <g stroke="${GOLD}" stroke-opacity=".14" fill="none">
    <circle cx="1000" cy="380" r="230"/><circle cx="1000" cy="380" r="160"/>
  </g>
  ${mark(72, 66, 88, INK_2, '#2E3238')}
  <text x="184" y="130" font-family="${FONT_SERIF}" font-size="42" font-weight="700" fill="#FFFFFF">Zarezerwuj<tspan fill="${GOLD}">.To</tspan></text>
  <text x="72" y="290" font-family="${FONT_SERIF}" font-size="76" font-weight="700" fill="#FFFFFF">Twój fryzjer</text>
  <text x="72" y="380" font-family="${FONT_SERIF}" font-size="76" font-weight="700" fill="url(#gold)">wolny już dziś.</text>
  <text x="72" y="448" font-family="${FONT_SANS}" font-size="26" fill="${MUTED}">Rezerwacje online u fryzjerów i barberów.</text>
  <rect x="72" y="500" width="250" height="64" rx="32" fill="url(#gold)"/>
  <text x="197" y="541" text-anchor="middle" font-family="${FONT_SANS}" font-size="23" font-weight="700" fill="${INK}">zarezerwuj.to</text>
</svg>`

/* --------------------------------- 4) Discord: baner + avatar (kwadrat 1024) */
const discordBanner = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540" viewBox="0 0 960 540">
  ${gradient}
  <rect width="960" height="540" fill="url(#bg)"/>
  <circle cx="820" cy="60" r="240" fill="url(#glow)"/>
  <g stroke="${GOLD}" stroke-opacity=".15" fill="none">
    <circle cx="790" cy="300" r="200"/><circle cx="790" cy="300" r="140"/><circle cx="790" cy="300" r="80"/>
  </g>
  ${mark(64, 58, 78, INK_2, '#2E3238')}
  <text x="162" y="116" font-family="${FONT_SERIF}" font-size="36" font-weight="700" fill="#FFFFFF">Zarezerwuj<tspan fill="${GOLD}">.To</tspan></text>
  <text x="64" y="256" font-family="${FONT_SERIF}" font-size="62" font-weight="700" fill="#FFFFFF">Zarezerwuj wizytę</text>
  <text x="64" y="330" font-family="${FONT_SERIF}" font-size="62" font-weight="700" fill="url(#gold)">bez telefonu.</text>
  <text x="64" y="392" font-family="${FONT_SANS}" font-size="23" fill="${MUTED}">Salony, barber shopy i wolne terminy w jednym miejscu.</text>
  <text x="64" y="464" font-family="${FONT_SANS}" font-size="21" font-weight="600" fill="${GOLD}">zarezerwuj.to</text>
</svg>`

const avatar = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${gradient}
  <rect width="1024" height="1024" fill="#0B0C0E"/>
  <circle cx="512" cy="512" r="430" fill="url(#glow)"/>
  <g transform="translate(512 512) scale(4.6) translate(-48 -48)">
    <g fill="none" stroke="${GOLD}" stroke-width="6" stroke-linecap="round">
      <path d="M32 20 L58 68"/><path d="M64 20 L38 68"/>
    </g>
    <circle cx="34" cy="78" r="7.5" fill="none" stroke="${GOLD}" stroke-width="5"/>
    <circle cx="62" cy="78" r="7.5" fill="none" stroke="${GOLD}" stroke-width="5"/>
  </g>
</svg>`

/* ------------------------------------------- 5) Ikony PWA (PNG) + favicon PNG */
const iconSvg = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96">
  <rect width="96" height="96" rx="24" fill="#0B0C0E"/>
  <g fill="none" stroke="${GOLD}" stroke-width="6" stroke-linecap="round">
    <path d="M32 20 L58 68"/><path d="M64 20 L38 68"/>
  </g>
  <circle cx="34" cy="78" r="7.5" fill="none" stroke="${GOLD}" stroke-width="5"/>
  <circle cx="62" cy="78" r="7.5" fill="none" stroke="${GOLD}" stroke-width="5"/>
</svg>`

const jobs = [
  { file: 'og-image.png', svg: og, w: 1200, h: 630 },
  { file: 'facebook-cover.png', svg: fbCover, w: 820, h: 312 },
  { file: 'x-banner.png', svg: xBanner, w: 1200, h: 675 },
  { file: 'discord-banner.png', svg: discordBanner, w: 960, h: 540 },
  { file: 'avatar-1024.png', svg: avatar, w: 1024, h: 1024 },
]

for (const job of jobs) {
  await sharp(Buffer.from(job.svg)).resize(job.w, job.h).png({ quality: 92 }).toFile(resolve(out, job.file))
  console.log('✓', job.file)
}

const iconsDir = resolve(here, '../public/icons')
await mkdir(iconsDir, { recursive: true })
for (const size of [192, 512, 32, 180]) {
  await sharp(Buffer.from(iconSvg(size))).resize(size, size).png().toFile(resolve(iconsDir, `icon-${size}.png`))
  console.log('✓', `icons/icon-${size}.png`)
}
