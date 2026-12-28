<script setup lang="ts">
import { Scissors, Instagram, Facebook, Mail, Phone, MapPin } from 'lucide-vue-next'
const year = new Date().getFullYear()
</script>

<template>
  <footer class="mt-24 border-t border-ink-100 bg-ink-950 text-ink-300">
    <div class="container-page grid gap-10 py-14 md:grid-cols-4">
      <div>
        <div class="flex items-center gap-2.5">
          <span class="grid h-9 w-9 place-items-center rounded-xl bg-gold-400 text-ink-900"><Scissors :size="18" /></span>
          <span class="font-display text-lg font-bold text-white">Zarezerwuj<span class="text-gold-400">.To</span></span>
        </div>
        <p class="mt-4 max-w-xs text-sm leading-relaxed text-ink-400">
          Rezerwuj wizyty u najlepszych fryzjerów i barberów w Polsce – online, w kilka sekund, o każdej porze.
        </p>
        <div class="mt-5 flex gap-2">
          <a href="#" aria-label="Instagram" class="grid h-9 w-9 place-items-center rounded-full border border-ink-700 text-ink-300 hover:border-gold-400 hover:text-gold-400"><Instagram :size="16" /></a>
          <a href="#" aria-label="Facebook" class="grid h-9 w-9 place-items-center rounded-full border border-ink-700 text-ink-300 hover:border-gold-400 hover:text-gold-400"><Facebook :size="16" /></a>
        </div>
      </div>

      <div>
        <h4 class="text-sm font-semibold uppercase tracking-wide text-white">Platforma</h4>
        <ul class="mt-4 space-y-2 text-sm">
          <li><RouterLink to="/szukaj" class="hover:text-gold-400">Znajdź fryzjera</RouterLink></li>
          <li><RouterLink to="/salony" class="hover:text-gold-400">Salony</RouterLink></li>
          <li><RouterLink to="/jak-to-dziala" class="hover:text-gold-400">Jak to działa</RouterLink></li>
          <li><RouterLink to="/rejestracja?role=barber" class="hover:text-gold-400">Dla salonów</RouterLink></li>
        </ul>
      </div>

      <div>
        <h4 class="text-sm font-semibold uppercase tracking-wide text-white">Informacje</h4>
        <ul class="mt-4 space-y-2 text-sm">
          <li><a href="#" class="hover:text-gold-400">Regulamin</a></li>
          <li><a href="#" class="hover:text-gold-400">Polityka prywatności</a></li>
          <li><a href="#" class="hover:text-gold-400">RODO</a></li>
          <li><a href="#" class="hover:text-gold-400">Pomoc</a></li>
        </ul>
      </div>

      <div>
        <h4 class="text-sm font-semibold uppercase tracking-wide text-white">Kontakt</h4>
        <ul class="mt-4 space-y-3 text-sm">
          <li class="flex items-center gap-2"><Mail :size="15" class="text-gold-400" /> kontakt@zarezerwuj.to</li>
          <li class="flex items-center gap-2"><Phone :size="15" class="text-gold-400" /> +48 22 000 00 00</li>
          <li class="flex items-center gap-2"><MapPin :size="15" class="text-gold-400" /> ul. Przykładowa 1, Warszawa</li>
        </ul>
      </div>
    </div>
    <div class="border-t border-ink-800">
      <div class="container-page flex flex-col items-center justify-between gap-2 py-5 text-xs text-ink-500 sm:flex-row">
        <p>© {{ year }} Zarezerwuj.To — wszystkie prawa zastrzeżone.</p>
        <p>Zbudowane z myślą o fryzjerach, barberach i ich klientach.</p>
      </div>
    </div>
  </footer>
</template>
