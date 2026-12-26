import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException } from '../../common/errors/domain.exception';
import { ActivityEntity } from '../../entities/activity.entity';
import { BranchEntity } from '../../entities/branch.entity';
import { CountryEntity } from '../../entities/country.entity';
import { CurrencyEntity } from '../../entities/currency.entity';
import { LanguageEntity } from '../../entities/language.entity';
import { PropertyEntity } from '../../entities/property.entity';
import { UserIdentitySettingsEntity } from '../../entities/user-identity-settings.entity';
import { UserEntity } from '../../entities/user.entity';
import { LocaleService } from '../locale/locale.service';

export interface IdentityPayload {
  mode: 'services' | 'properties';
  brand_name: string;
  slug: string;
  default_language_code: string;
  default_currency_code: string;
  default_country_code: string;
  is_public: boolean;
}

@Injectable()
export class IdentityService {
  constructor(
    @InjectRepository(UserIdentitySettingsEntity)
    private readonly identities: Repository<UserIdentitySettingsEntity>,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(LanguageEntity) private readonly languages: Repository<LanguageEntity>,
    @InjectRepository(CurrencyEntity) private readonly currencies: Repository<CurrencyEntity>,
    @InjectRepository(CountryEntity) private readonly countries: Repository<CountryEntity>,
    @InjectRepository(BranchEntity) private readonly branches: Repository<BranchEntity>,
    @InjectRepository(ActivityEntity) private readonly activities: Repository<ActivityEntity>,
    @InjectRepository(PropertyEntity) private readonly properties: Repository<PropertyEntity>,
    private readonly locales: LocaleService,
  ) {}

  async page(user: UserEntity, locale: string) {
    const identity = await this.identities.findOne({ where: { user_id: user.id } });

    const [languages, currencies, countries] = await Promise.all([
      this.languages.find({ order: { name: 'ASC' } }),
      this.currencies.find({ order: { name: 'ASC' } }),
      this.countries.find({ order: { official_name: 'ASC' } }),
    ]);

    return {
      identity: {
        mode: identity?.mode ?? 'services',
        brand_name: identity?.brand_name ?? user.name,
        slug: identity?.slug ?? '',
        default_language_code: identity?.default_language_code ?? null,
        default_currency_code: identity?.default_currency_code ?? null,
        default_country_code: identity?.default_country_code ?? null,
        is_public: identity?.is_public ?? false,
      },
      account_deletion: {
        has_pending_deletion: user.hasPendingDeletion(),
        delete_requested_at: user.delete_requested_at,
        deletion_scheduled_for: user.deletion_scheduled_for,
      },
      languages: languages.map((language) => ({
        language_tag: language.language_tag,
        name: language.name,
        local_name: language.local_name,
        flag_emoji: language.flag_emoji,
      })),
      currencies: currencies.map((currency) => ({
        currency_code: currency.currency_code,
        name: currency.name,
        flag_emoji: currency.flag_emoji,
        symbol_prefix: currency.symbol_prefix,
        symbol_suffix: currency.symbol_suffix,
      })),
      countries: countries.map((country) => ({
        iso_alpha2: country.iso_alpha2,
        name: country.name,
        official_name: country.official_name,
        flag_emoji: country.flag_emoji,
      })),
      booking_modes: [
        { value: 'services', label: this.locales.translate(locale, 'enums.booking_mode.services') },
        { value: 'properties', label: this.locales.translate(locale, 'enums.booking_mode.properties') },
      ],
    };
  }

  async update(user: UserEntity, payload: IdentityPayload): Promise<UserIdentitySettingsEntity> {
    const current = await this.identities.findOne({ where: { user_id: user.id } });
    const nextMode = payload.mode ?? 'services';

    if (current && current.mode !== nextMode) {
      await this.resetWorkspace(user);
    }

    const duplicate = await this.identities.findOne({ where: { slug: payload.slug } });

    if (duplicate && duplicate.user_id !== user.id) {
      throw new Error('identity.validation.slug_unique');
    }

    const identity = current ?? this.identities.create({ user_id: user.id });

    identity.mode = nextMode;
    identity.brand_name = payload.brand_name;
    identity.slug = payload.slug;
    identity.default_language_code = payload.default_language_code ?? null;
    identity.default_currency_code = payload.default_currency_code ?? null;
    identity.default_country_code = payload.default_country_code ?? null;
    identity.is_public = Boolean(payload.is_public);

    return this.identities.save(identity);
  }

  async scheduleDeletion(user: UserEntity, days = 7): Promise<void> {
    if (!user.hasPendingDeletion()) {
      const now = new Date();

      user.delete_requested_at = now;
      user.deletion_scheduled_for = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

      await this.users.save(user);
    }

    await this.identities.update({ user_id: user.id }, { is_public: false });
  }

  async cancelDeletion(user: UserEntity): Promise<void> {
    if (!user.hasPendingDeletion()) {
      return;
    }

    user.delete_requested_at = null;
    user.deletion_scheduled_for = null;

    await this.users.save(user);
  }

  private async resetWorkspace(user: UserEntity): Promise<void> {
    await this.branches.delete({ user_id: user.id });
    await this.activities.delete({ user_id: user.id });
    await this.properties.delete({ user_id: user.id });
  }

  serialize(identity: UserIdentitySettingsEntity) {
    return {
      mode: identity.mode,
      brand_name: identity.brand_name,
      slug: identity.slug,
      default_language_code: identity.default_language_code,
      default_currency_code: identity.default_currency_code,
      default_country_code: identity.default_country_code,
      is_public: identity.is_public,
    };
  }

  async findByIdentityOrFail(userId: number): Promise<UserIdentitySettingsEntity> {
    const identity = await this.identities.findOne({ where: { user_id: userId } });

    if (!identity) {
      throw new NotFoundException('identity.messages.not_found');
    }

    return identity;
  }
}
