import { translations } from '../../i18n';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AsyncLocalStorage } from 'async_hooks';

export type TranslationDictionary = Record<string, string>;

export const LOCALE_HEADER = 'x-locale';
export const LOCALE_COOKIE = 'zarezerwujto_locale';

@Injectable()
export class LocaleService {
  private readonly fallback: string;
  private readonly storage = new AsyncLocalStorage<string>();

  constructor(private readonly config: ConfigService) {
    this.fallback = this.config.get<string>('fallbackLocale') ?? 'en-US';
  }

  runWithLocale<T>(locale: string | null | undefined, callback: () => T): T {
    return this.storage.run(this.normalize(locale), callback);
  }

  currentLocale(): string {
    return this.storage.getStore() ?? this.fallback;
  }

  normalize(locale: string | null | undefined): string {
    if (!locale) {
      return this.fallback;
    }

    const exact = locale.replace('_', '-');

    if (this.isSupported(exact)) {
      return exact;
    }

    const base = exact.split('-')[0]?.toLowerCase();
    const match = this.supportedLocales().find((item) => item.split('-')[0]?.toLowerCase() === base);

    return match ?? this.fallback;
  }

  supportedLocales(): string[] {
    return Object.keys(translations);
  }

  isSupported(locale: string | null | undefined): boolean {
    return Boolean(locale && translations[locale as keyof typeof translations]);
  }

  dictionary(locale: string | null | undefined): TranslationDictionary {
    const resolved = this.isSupported(locale) ? (locale as string) : this.fallback;

    return translations[resolved as keyof typeof translations] as unknown as TranslationDictionary;
  }

  translate(locale: string | null | undefined, key: string, replacements: Record<string, string> = {}): string {
    const dictionary = this.dictionary(locale);
    const fallbackDictionary = this.dictionary(this.fallback);
    const value = dictionary[key] ?? fallbackDictionary[key] ?? key;

    return Object.entries(replacements).reduce(
      (carry, [name, replacement]) => carry.replace(new RegExp(`:${name}`, 'g'), replacement),
      value,
    );
  }

  pick(locale: string | null | undefined, keys: string[]): TranslationDictionary {
    return keys.reduce<TranslationDictionary>((accumulator, key) => {
      accumulator[key] = this.translate(locale, key);

      return accumulator;
    }, {});
  }
}
