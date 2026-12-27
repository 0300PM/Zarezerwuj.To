import { IntegrationCalendarSettingEntity } from '../../entities/integration-calendar-setting.entity';
import { IntegrationEntity } from '../../entities/integration.entity';
import { UserEntity } from '../../entities/user.entity';
import { GoogleCalendarProvider } from './google-calendar.provider';
import { GoogleTokenService } from './google-token.service';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class CalendarService {
  constructor(
    @InjectRepository(IntegrationEntity) private readonly integrations: Repository<IntegrationEntity>,
    @InjectRepository(IntegrationCalendarSettingEntity)
    private readonly settings: Repository<IntegrationCalendarSettingEntity>,
    private readonly provider: GoogleCalendarProvider,
    private readonly tokens: GoogleTokenService,
  ) {}

  async page(user: UserEntity) {
    const integration = await this.integrations.findOne({
      where: { user_id: user.id, type: 'calendar', provider: 'google', is_primary: true },
      relations: ['calendarSettings'],
    });

    if (!integration) {
      return { integration: null, account: null, calendars: [], connection_error: null };
    }

    try {
      const valid = await this.tokens.ensureValidToken(integration);
      const calendars = await this.provider.listCalendars(valid);

      return {
        integration: this.serialize(valid),
        account: {
          provider_account_id: valid.provider_account_id,
          email: valid.email,
          name: valid.name,
          timezone: valid.calendarSettings?.selected_calendar_id ?? null,
        },
        calendars,
        connection_error: null,
      };
    } catch {
      return {
        integration: this.serialize(integration),
        account: null,
        calendars: [],
        connection_error: 'integration/calendar.messages.connection_error',
      };
    }
  }

  async connect(user: UserEntity, tokens: { accessToken: string; refreshToken: string | null; expiresIn: number | null; email: string | null; name: string | null; providerAccountId: string; scopes: string[] | null; meta: Record<string, unknown> }) {
    const existing = await this.integrations.findOne({
      where: {
        user_id: user.id,
        type: 'calendar',
        provider: 'google',
        provider_account_id: tokens.providerAccountId,
      },
    });

    const expiresAt = tokens.expiresIn ? new Date(Date.now() + tokens.expiresIn * 1000) : null;

    if (existing) {
      existing.access_token = tokens.accessToken;
      existing.refresh_token = tokens.refreshToken ?? existing.refresh_token;
      existing.token_expires_at = expiresAt;
      existing.email = tokens.email;
      existing.name = tokens.name;
      existing.scopes = tokens.scopes;
      existing.is_active = true;
      existing.meta = tokens.meta;

      return this.integrations.save(existing);
    }

    const primary = await this.integrations.findOne({
      where: { user_id: user.id, type: 'calendar', provider: 'google', is_primary: true },
    });

    const created = await this.integrations.save(
      this.integrations.create({
        user_id: user.id,
        type: 'calendar',
        provider: 'google',
        provider_account_id: tokens.providerAccountId,
        email: tokens.email,
        name: tokens.name,
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
        token_expires_at: expiresAt,
        scopes: tokens.scopes,
        meta: tokens.meta,
        is_active: true,
        is_primary: primary === null,
      }),
    );

    if (created.is_primary) {
      await this.integrations.update({ user_id: user.id, type: 'calendar' }, { is_primary: false });
      await this.integrations.update({ id: created.id }, { is_primary: true });
    }

    return created;
  }

  async selectCalendar(user: UserEntity, integrationId: number, calendarId: string) {
    const integration = await this.integrations.findOne({ where: { id: integrationId, user_id: user.id } });

    if (!integration) {
      throw new NotFoundException('integration.calendar.messages.integration_not_found');
    }

    const settings = (await this.settings.findOne({ where: { integration_id: integration.id } })) ??
      this.settings.create({ integration_id: integration.id });

    settings.selected_calendar_id = calendarId;

    await this.settings.save(settings);

    return this.serialize(integration);
  }

  serialize(integration: IntegrationEntity) {
    return {
      id: integration.id,
      type: integration.type,
      provider: integration.provider,
      email: integration.email,
      name: integration.name,
      is_active: integration.is_active,
      is_primary: integration.is_primary,
      meta: integration.meta,
      calendar_settings: integration.calendarSettings
        ? { selected_calendar_id: integration.calendarSettings.selected_calendar_id }
        : null,
    };
  }
}
