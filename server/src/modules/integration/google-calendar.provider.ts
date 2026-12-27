import { DomainException } from '../../common/errors/domain.exception';
import { IntegrationEntity } from '../../entities/integration.entity';
import { CalendarEventData } from './calendar-event.data';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { google } from 'googleapis';

@Injectable()
export class GoogleCalendarProvider {
  constructor(private readonly config: ConfigService) {}

  private createClient(integration: IntegrationEntity) {
    if (integration.provider !== 'google') {
      throw new DomainException('integration.calendar.messages.not_google_integration');
    }

    if (!integration.is_active) {
      throw new DomainException('integration.calendar.messages.integration_inactive');
    }

    if (!integration.access_token) {
      throw new DomainException('integration.calendar.messages.missing_access_token');
    }

    const client = new google.auth.OAuth2(
      this.config.get<string>('google.clientId'),
      this.config.get<string>('google.clientSecret'),
      this.config.get<string>('google.redirectUri'),
    );

    client.setCredentials({
      access_token: integration.access_token,
      refresh_token: integration.refresh_token ?? undefined,
    });

    return google.calendar({ version: 'v3', auth: client });
  }

  async createEvent(integration: IntegrationEntity, calendarId: string, eventData: CalendarEventData): Promise<string> {
    const calendar = this.createClient(integration);

    const response = await calendar.events.insert({
      calendarId,
      requestBody: this.buildEvent(eventData),
    });

    return response.data.id ?? 'pending';
  }

  async updateEvent(
    integration: IntegrationEntity,
    calendarId: string,
    eventId: string,
    eventData: CalendarEventData,
  ): Promise<void> {
    const calendar = this.createClient(integration);

    await calendar.events.update({
      calendarId,
      eventId,
      requestBody: this.buildEvent(eventData),
    });
  }

  async deleteEvent(integration: IntegrationEntity, calendarId: string, eventId: string): Promise<void> {
    const calendar = this.createClient(integration);

    await calendar.events.delete({ calendarId, eventId });
  }

  async listCalendars(integration: IntegrationEntity) {
    const calendar = this.createClient(integration);

    const response = await calendar.calendarList.list({ showHidden: false });

    return (response.data.items ?? []).map((item) => ({
      id: item.id ?? '',
      name: item.summary ?? '',
      description: item.description ?? null,
      timezone: item.timeZone ?? null,
      isPrimary: Boolean(item.primary),
      isReadOnly: ['reader', 'freeBusyReader'].includes(item.accessRole ?? ''),
      meta: {
        access_role: item.accessRole ?? null,
        background_color: item.backgroundColor ?? null,
        foreground_color: item.foregroundColor ?? null,
      },
    }));
  }

  private buildEvent(eventData: CalendarEventData) {
    const timezone = eventData.timezone ?? this.config.get<string>('timezone');

    return {
      summary: eventData.title,
      description: eventData.description ?? undefined,
      location: eventData.location ?? undefined,
      start: { dateTime: this.formatDateTime(eventData.startsAt), timeZone: timezone },
      end: { dateTime: this.formatDateTime(eventData.endsAt), timeZone: timezone },
      attendees: eventData.attendees.map((email) => ({ email })),
    };
  }

  private formatDateTime(value: Date): string {
    const date = new Date(value);
    const pad = (input: number) => input.toString().padStart(2, '0');

    return (
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
    );
  }
}
