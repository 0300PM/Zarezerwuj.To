import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CountryEntity } from '../../entities/country.entity';
import { CurrencyEntity } from '../../entities/currency.entity';
import { LanguageEntity } from '../../entities/language.entity';
import { UserRegionSettingEntity } from '../../entities/user-region-setting.entity';
import { UserEntity } from '../../entities/user.entity';

export type RegionScope = 'single' | 'selected' | 'all';

@Injectable()
export class RegionService {
  constructor(
    @InjectRepository(CountryEntity) private readonly countries: Repository<CountryEntity>,
    @InjectRepository(LanguageEntity) private readonly languages: Repository<LanguageEntity>,
    @InjectRepository(CurrencyEntity) private readonly currencies: Repository<CurrencyEntity>,
    @InjectRepository(UserRegionSettingEntity) private readonly settings: Repository<UserRegionSettingEntity>,
  ) {}

  async countryPage(user: UserEntity, page = 1, perPage = 15) {
    const activeCodes = this.activeCountryCodes(user);
    const currentPage = Math.max(1, page);

    const [rows, total] = await this.countries.findAndCount({
      order: { official_name: 'ASC' },
      skip: (currentPage - 1) * perPage,
      take: perPage,
    });

    return {
      data: rows.map((country) => ({
        id: country.id,
        iso_alpha2: country.iso_alpha2,
        name: country.name,
        official_name: country.official_name,
        local_name: country.local_name,
        flag_emoji: country.flag_emoji,
        default_language_code: country.default_language_code,
        default_currency_code: country.default_currency_code,
        phone_code: country.phone_code,
        is_active_for_user: activeCodes.includes(country.iso_alpha2.toUpperCase()),
      })),
      meta: { current_page: currentPage, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)) },
    };
  }

  async languagePage(user: UserEntity, page = 1, perPage = 15) {
    const activeCodes = this.activeLanguageCodes(user);
    const currentPage = Math.max(1, page);

    const [rows, total] = await this.languages.findAndCount({
      order: { name: 'ASC' },
      skip: (currentPage - 1) * perPage,
      take: perPage,
    });

    return {
      data: rows.map((language) => ({
        id: language.id,
        language_tag: language.language_tag,
        iso_alpha3: language.iso_alpha3,
        name: language.name,
        local_name: language.local_name,
        flag_emoji: language.flag_emoji,
        flag_icon: language.flag_icon,
        is_active_for_user: activeCodes.includes(language.language_tag),
      })),
      meta: { current_page: currentPage, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)) },
    };
  }

  async currencyPage(user: UserEntity, page = 1, perPage = 15) {
    const activeCodes = this.activeCurrencyCodes(user);
    const currentPage = Math.max(1, page);

    const [rows, total] = await this.currencies.findAndCount({
      order: { name: 'ASC' },
      skip: (currentPage - 1) * perPage,
      take: perPage,
    });

    return {
      data: rows.map((currency) => ({
        id: currency.id,
        currency_code: currency.currency_code,
        name: currency.name,
        local_name: currency.local_name,
        flag_emoji: currency.flag_emoji,
        symbol_prefix: currency.symbol_prefix,
        symbol_suffix: currency.symbol_suffix,
        is_active_for_user: activeCodes.includes(currency.currency_code),
      })),
      meta: { current_page: currentPage, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)) },
    };
  }

  async updateCountryStatus(user: UserEntity, scope: RegionScope, isActive: boolean, ids: number[]) {
    const targetCodes = await this.resolveCodes(this.countries, 'iso_alpha2', scope, ids);

    return this.mergeSettings(user, 'active_country_codes', targetCodes, isActive);
  }

  async updateLanguageStatus(user: UserEntity, scope: RegionScope, isActive: boolean, ids: number[]) {
    const targetCodes = await this.resolveCodes(this.languages, 'language_tag', scope, ids);

    return this.mergeSettings(user, 'active_language_codes', targetCodes, isActive);
  }

  async updateCurrencyStatus(user: UserEntity, scope: RegionScope, isActive: boolean, ids: number[]) {
    const targetCodes = await this.resolveCodes(this.currencies, 'currency_code', scope, ids);

    return this.mergeSettings(user, 'active_currency_codes', targetCodes, isActive);
  }

  activeCountryCodes(user: UserEntity): string[] {
    return this.normalize(user.regionSettings?.active_country_codes);
  }

  activeLanguageCodes(user: UserEntity): string[] {
    return this.normalize(user.regionSettings?.active_language_codes);
  }

  activeCurrencyCodes(user: UserEntity): string[] {
    return this.normalize(user.regionSettings?.active_currency_codes);
  }

  private normalize(codes: string[] | null | undefined): string[] {
    return Array.from(new Set((codes ?? []).filter((code) => Boolean(code)))).sort();
  }

  private async resolveCodes<T extends { id: number }>(
    repository: Repository<T>,
    column: keyof T & string,
    scope: RegionScope,
    ids: number[],
  ): Promise<string[]> {
    const query = repository.createQueryBuilder('entity').select([`entity.id AS id`, `entity.${column} AS code`]);

    if (scope === 'single' || scope === 'selected') {
      query.where('entity.id IN (:...ids)', { ids: ids.length > 0 ? ids : [0] });
    }

    const rows = await query.getRawMany();

    return Array.from(new Set(rows.map((row) => String(row.code).toUpperCase()).filter((code) => Boolean(code)))).sort();
  }

  private async mergeSettings(
    user: UserEntity,
    field: 'active_country_codes' | 'active_language_codes' | 'active_currency_codes',
    targetCodes: string[],
    isActive: boolean,
  ): Promise<number> {
    const settings =
      (await this.settings.findOne({ where: { user_id: user.id } })) ??
      this.settings.create({ user_id: user.id, active_country_codes: [] });

    const current = this.normalize(settings[field]);

    settings[field] = isActive
      ? Array.from(new Set([...current, ...targetCodes])).sort()
      : current.filter((code) => !targetCodes.includes(code));

    await this.settings.save(settings);

    return targetCodes.length;
  }
}
