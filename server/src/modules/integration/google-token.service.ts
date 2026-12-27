import { DomainException } from '../../common/errors/domain.exception';
import { IntegrationEntity } from '../../entities/integration.entity';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { google } from 'googleapis';
import { Repository } from 'typeorm';

@Injectable()
export class GoogleTokenService {
  private static readonly EXPIRING_SOON_BUFFER_SECONDS = 300;

  constructor(
    @InjectRepository(IntegrationEntity) private readonly integrations: Repository<IntegrationEntity>,
    private readonly config: ConfigService,
  ) {}

  async ensureValidToken(integration: IntegrationEntity): Promise<IntegrationEntity> {
    if (integration.provider !== 'google') {
      throw new DomainException('integration.calendar.messages.not_google_integration');
    }

    if (!integration.is_active) {
      throw new DomainException('integration.calendar.messages.integration_inactive');
    }

    if (!integration.access_token) {
      throw new DomainException('integration.calendar.messages.missing_access_token');
    }

    if (!integration.tokenExpiresSoon(GoogleTokenService.EXPIRING_SOON_BUFFER_SECONDS)) {
      return integration;
    }

    return this.refresh(integration);
  }

  private async refresh(integration: IntegrationEntity): Promise<IntegrationEntity> {
    if (!integration.refresh_token) {
      return integration;
    }

    const client = new google.auth.OAuth2(
      this.config.get<string>('google.clientId'),
      this.config.get<string>('google.clientSecret'),
      this.config.get<string>('google.calendarRedirectUri'),
    );

    client.setCredentials({ refresh_token: integration.refresh_token });

    const response = await client.refreshAccessToken();
    const credentials = response.credentials;

    integration.access_token = credentials.access_token ?? integration.access_token;
    integration.refresh_token = credentials.refresh_token ?? integration.refresh_token;
    integration.token_expires_at = credentials.expiry_date ? new Date(credentials.expiry_date) : null;

    return this.integrations.save(integration);
  }
}
