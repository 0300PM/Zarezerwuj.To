import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { translations } from '../../i18n';

export type TranslationDictionary = Record<string, string>;

@Injectable()
export class LocaleService {
  private readonly fallback: string;

  constructor(private readonly config: ConfigService) {
    this.fallback = this.config.get<string>('fallbackLocale') ?? 'en-US';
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
