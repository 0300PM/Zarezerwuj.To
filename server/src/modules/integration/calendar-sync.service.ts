import { DomainException } from '../../common/errors/domain.exception';
import { BookingCalendarEventEntity } from '../../entities/booking-calendar-event.entity';
import { BookingEntity } from '../../entities/booking.entity';
import { IntegrationEntity } from '../../entities/integration.entity';
import { CalendarEventData } from './calendar-event.data';
import { GoogleCalendarProvider } from './google-calendar.provider';
import { GoogleTokenService } from './google-token.service';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class CalendarSyncService {
  private readonly logger = new Logger(CalendarSyncService.name);

  constructor(
    @InjectRepository(IntegrationEntity) private readonly integrations: Repository<IntegrationEntity>,
    @InjectRepository(BookingCalendarEventEntity)
    private readonly calendarEvents: Repository<BookingCalendarEventEntity>,
    private readonly provider: GoogleCalendarProvider,
    private readonly tokenService: GoogleTokenService,
  ) {}

  async createForBooking(booking: BookingEntity): Promise<BookingCalendarEventEntity | null> {
    const ownerUserId = booking.branch?.user_id;

    if (!ownerUserId) {
      throw new DomainException('calendar.errors.owner_not_resolved');
    }

    const integration = await this.integrations.findOne({
      where: { user_id: ownerUserId, type: 'calendar', provider: 'google', is_primary: true, is_active: true },
      relations: ['calendarSettings'],
    });

    if (!integration || !integration.calendarSettings?.selected_calendar_id) {
      throw new DomainException('calendar.errors.integration_required');
    }

    const validIntegration = await this.tokenService.ensureValidToken(integration);
    const calendarId = validIntegration.calendarSettings?.selected_calendar_id as string;

    const existing = await this.calendarEvents.findOne({
      where: { booking_id: booking.id, integration_id: validIntegration.id, calendar_id: calendarId },
    });

    if (existing) {
      return existing;
    }

    const eventData = this.buildEventData(booking, false);

    try {
      const providerEventId = await this.provider.createEvent(validIntegration, calendarId, eventData);

      return await this.calendarEvents.save(
        this.calendarEvents.create({
          booking_id: booking.id,
          integration_id: validIntegration.id,
          provider: validIntegration.provider,
          calendar_id: calendarId,
          provider_event_id: providerEventId,
          status: 'synced',
          synced_at: new Date(),
          meta: { created_via: 'booking_create' },
        }),
      );
    } catch (error) {
      const mapping = await this.calendarEvents.save(
        this.calendarEvents.create({
          booking_id: booking.id,
          integration_id: validIntegration.id,
          provider: validIntegration.provider,
          calendar_id: calendarId,
          provider_event_id: 'pending',
          status: 'failed',
          synced_at: null,
          meta: { created_via: 'booking_create' },
        }),
      );

      mapping.last_error = (error as Error).message;
      mapping.last_error_at = new Date();

      await this.calendarEvents.save(mapping);

      throw error;
    }
  }

  async updateForBooking(booking: BookingEntity): Promise<BookingCalendarEventEntity | null> {
    const ownerUserId = booking.branch?.user_id;

    if (!ownerUserId) {
      return null;
    }

    const integration = await this.integrations.findOne({
      where: { user_id: ownerUserId, type: 'calendar', provider: 'google', is_primary: true, is_active: true },
      relations: ['calendarSettings'],
    });

    if (!integration || !integration.calendarSettings?.selected_calendar_id) {
      return null;
    }

    const validIntegration = await this.tokenService.ensureValidToken(integration);
    const calendarId = validIntegration.calendarSettings?.selected_calendar_id as string;

    const mapping = await this.calendarEvents.findOne({
      where: { booking_id: booking.id, integration_id: validIntegration.id, calendar_id: calendarId },
    });

    if (!mapping || mapping.status === 'deleted') {
      return mapping;
    }

    const eventData = this.buildEventData(booking, true);

    try {
      await this.provider.updateEvent(validIntegration, calendarId, mapping.provider_event_id, eventData);

      mapping.status = 'synced';
      mapping.synced_at = new Date();
      mapping.meta = { ...(mapping.meta ?? {}), updated_via: 'booking_status_update' };

      return await this.calendarEvents.save(mapping);
    } catch (error) {
      mapping.status = 'failed';
      mapping.last_error = (error as Error).message;
      mapping.last_error_at = new Date();

      await this.calendarEvents.save(mapping);

      this.logger.warn(`Calendar sync failed for booking ${booking.id}: ${(error as Error).message}`);

      throw error;
    }
  }

  private buildEventData(booking: BookingEntity, withStatus: boolean): CalendarEventData {
    const activityName = booking.activity?.name ?? 'Booking';
    const status = booking.status;

    return new CalendarEventData(
      withStatus ? `${activityName} (${status.charAt(0).toUpperCase()}${status.slice(1)})` : activityName,
      this.buildDescription(booking, withStatus),
      new Date(booking.starts_at),
      new Date(booking.ends_at),
      booking.branch?.timezone ?? null,
      booking.branch?.name ?? null,
      booking.customer?.email ? [booking.customer.email] : [],
      withStatus ? { booking_id: booking.id, status } : { booking_id: booking.id },
    );
  }

  private buildDescription(booking: BookingEntity, withStatus: boolean): string | null {
    const lines: string[] = [];
    const customer = booking.customer;

    if (customer) {
      const name = `${customer.first_name ?? ''} ${customer.last_name ?? ''}`.trim();

      if (name) {
        lines.push(`Customer: ${name}`);
      }

      if (customer.email) {
        lines.push(`Email: ${customer.email}`);
      }

      if (customer.phone) {
        lines.push(`Phone: ${customer.phone}`);
      }
    }

    if (withStatus) {
      lines.push(`Status: ${booking.status.charAt(0).toUpperCase()}${booking.status.slice(1)}`);
    }

    if (booking.note) {
      lines.push(`Note: ${booking.note}`);
    }

    return lines.length === 0 ? null : lines.join('\n');
  }
}
