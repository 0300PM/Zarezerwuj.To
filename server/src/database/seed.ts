import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { CountryEntity } from '../entities/country.entity';
import { CurrencyEntity } from '../entities/currency.entity';
import { LanguageEntity } from '../entities/language.entity';
import { TimezoneEntity } from '../entities/timezone.entity';
import { UserEntity } from '../entities/user.entity';
import { randomBytes } from 'crypto';

const LANGUAGES = [
  { language_tag: 'pl-PL', iso_alpha3: 'pol', name: 'Polish', local_name: 'Polski', flag_emoji: '🇵🇱', date_format: 'd.m.Y', time_format: 'H:i', datetime_format: 'd.m.Y H:i', hour_cycle: '24', decimal_separator: ',', thousands_separator: ' ' },
  { language_tag: 'en-US', iso_alpha3: 'eng', name: 'English', local_name: 'English', flag_emoji: '🇺🇸', date_format: 'm/d/Y', time_format: 'g:i A', datetime_format: 'm/d/Y g:i A', hour_cycle: '12', decimal_separator: '.', thousands_separator: ',' },
];

const CURRENCIES = [
  { currency_code: 'PLN', name: 'Polish Zloty', local_name: 'Złoty polski', flag_emoji: '🇵🇱', minor_unit: 2, symbol_prefix: null, symbol_suffix: 'zł' },
  { currency_code: 'EUR', name: 'Euro', local_name: 'Euro', flag_emoji: '🇪🇺', minor_unit: 2, symbol_prefix: '€', symbol_suffix: null },
  { currency_code: 'USD', name: 'US Dollar', local_name: 'US Dollar', flag_emoji: '🇺🇸', minor_unit: 2, symbol_prefix: '$', symbol_suffix: null },
];

const COUNTRIES = [
  { iso_numeric: '616', iso_alpha2: 'PL', iso_alpha3: 'POL', name: 'Poland', official_name: 'Republic of Poland', local_name: 'Polska', flag_emoji: '🇵🇱', default_language_code: 'pl', default_currency_code: 'PLN', phone_code: '+48' },
  { iso_numeric: '840', iso_alpha2: 'US', iso_alpha3: 'USA', name: 'United States', official_name: 'United States of America', local_name: 'United States', flag_emoji: '🇺🇸', default_language_code: 'en', default_currency_code: 'USD', phone_code: '+1' },
  { iso_numeric: '276', iso_alpha2: 'DE', iso_alpha3: 'DEU', name: 'Germany', official_name: 'Federal Republic of Germany', local_name: 'Deutschland', flag_emoji: '🇩🇪', default_language_code: 'de', default_currency_code: 'EUR', phone_code: '+49' },
];

const TIMEZONES = [
  { name: 'Europe/Warsaw', display_name: 'Warsaw', region: 'Europe', city: 'Warsaw' },
  { name: 'Europe/Berlin', display_name: 'Berlin', region: 'Europe', city: 'Berlin' },
  { name: 'America/New_York', display_name: 'New York', region: 'America', city: 'New York' },
];

async function run(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });

  const languages = app.get<Repository<LanguageEntity>>(getRepositoryToken(LanguageEntity));
  const currencies = app.get<Repository<CurrencyEntity>>(getRepositoryToken(CurrencyEntity));
  const countries = app.get<Repository<CountryEntity>>(getRepositoryToken(CountryEntity));
  const timezones = app.get<Repository<TimezoneEntity>>(getRepositoryToken(TimezoneEntity));
  const users = app.get<Repository<UserEntity>>(getRepositoryToken(UserEntity));

  for (const language of LANGUAGES) {
    if (!(await languages.findOne({ where: { language_tag: language.language_tag } }))) {
      await languages.save(languages.create({ ...language, is_active: true }));
    }
  }

  for (const currency of CURRENCIES) {
    if (!(await currencies.findOne({ where: { currency_code: currency.currency_code } }))) {
      await currencies.save(currencies.create({ ...currency, is_active: true }));
    }
  }

  for (const timezone of TIMEZONES) {
    if (!(await timezones.findOne({ where: { name: timezone.name } }))) {
      await timezones.save(timezones.create({ ...timezone, sort_order: 0 }));
    }
  }

  for (const country of COUNTRIES) {
    if (!(await countries.findOne({ where: { iso_alpha2: country.iso_alpha2 } }))) {
      const timezoneName =
        country.iso_alpha2 === 'PL' ? 'Europe/Warsaw' : country.iso_alpha2 === 'DE' ? 'Europe/Berlin' : 'America/New_York';
      const timezone = await timezones.findOne({ where: { name: timezoneName } });

      await countries.save(
        countries.create({ ...country, is_active: true, timezones: timezone ? [timezone] : [] }),
      );
    }
  }

  if (!(await users.findOne({ where: { email: 'test@example.com' } }))) {
    await users.save(
      users.create({
        name: 'Test User',
        email: 'test@example.com',
        password: randomBytes(16).toString('hex'),
      }),
    );
  }

  await app.close();
}

void run();
