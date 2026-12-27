import { NotFoundException } from '../../common/errors/domain.exception';
import { ActivityEntity } from '../../entities/activity.entity';
import { BookingEntity } from '../../entities/booking.entity';
import { BranchEntity } from '../../entities/branch.entity';
import { IntegrationEntity } from '../../entities/integration.entity';
import { UnitEntity } from '../../entities/unit.entity';
import { UserIdentitySettingsEntity } from '../../entities/user-identity-settings.entity';
import { BookingService } from '../booking/booking.service';
import { CreateBookingData } from '../booking/dto/create-booking.data';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class PublicBookingService {
  constructor(
    @InjectRepository(UserIdentitySettingsEntity)
    private readonly identities: Repository<UserIdentitySettingsEntity>,
    @InjectRepository(BranchEntity) private readonly branches: Repository<BranchEntity>,
    @InjectRepository(UnitEntity) private readonly units: Repository<UnitEntity>,
    @InjectRepository(ActivityEntity) private readonly activities: Repository<ActivityEntity>,
    @InjectRepository(BookingEntity) private readonly bookings: Repository<BookingEntity>,
    @InjectRepository(IntegrationEntity) private readonly integrations: Repository<IntegrationEntity>,
    private readonly bookingService: BookingService,
  ) {}

  async getPage(slug: string) {
    const identity = await this.identities.findOne({ where: { slug } });

    if (!identity) {
      throw new NotFoundException('public-booking.errors.page_not_found');
    }

    const available = await this.isPublicBookingAvailable(identity);

    if (!available) {
      throw new NotFoundException('public-booking.errors.page_not_found');
    }

    const branches = await this.branches
      .createQueryBuilder('branch')
      .where('branch.user_id = :userId', { userId: identity.user_id })
      .andWhere('branch.is_active = true')
      .andWhere(
        (qb) =>
          `EXISTS (SELECT 1 FROM units unit INNER JOIN prices price ON price.unit_id = unit.id INNER JOIN activities activity ON activity.id = price.activity_id WHERE unit.branch_id = branch.id AND unit.is_active = true AND activity.is_active = true)`,
      )
      .orderBy('branch.name', 'ASC')
      .getMany();

    return {
      identity: {
        brand_name: identity.brand_name,
        slug: identity.slug,
        default_language_code: identity.default_language_code,
        default_currency_code: identity.default_currency_code,
        default_country_code: identity.default_country_code,
      },
      branches: branches.map((branch) => ({
        id: branch.id,
        public_id: branch.public_id,
        name: branch.name,
        address_line_1: branch.address_line_1,
        address_line_2: branch.address_line_2,
        city: branch.city,
        postcode: branch.postcode,
        country_code: branch.country_code,
        timezone: branch.timezone,
      })),
    };
  }

  async getDetail(slug: string, token: string) {
    const identity = await this.identities.findOne({ where: { slug } });

    if (!identity) {
      throw new NotFoundException('public-booking.errors.booking_not_found');
    }

    const booking = await this.bookings
      .createQueryBuilder('booking')
      .innerJoinAndSelect('booking.branch', 'branch')
      .leftJoinAndSelect('booking.unit', 'unit')
      .leftJoinAndSelect('booking.activity', 'activity')
      .leftJoinAndSelect('booking.customer', 'customer')
      .where('booking.public_token = :token', { token })
      .andWhere('branch.user_id = :userId', { userId: identity.user_id })
      .getOne();

    if (!booking) {
      throw new NotFoundException('public-booking.errors.booking_not_found');
    }

    return {
      public_token: booking.public_token,
      status: booking.status,
      note: booking.note,
      starts_at: booking.starts_at,
      ends_at: booking.ends_at,
      confirmed_at: booking.confirmed_at,
      branch: {
        public_id: booking.branch.public_id,
        name: booking.branch.name,
        address_line_1: booking.branch.address_line_1,
        address_line_2: booking.branch.address_line_2,
        city: booking.branch.city,
        postcode: booking.branch.postcode,
        country_code: booking.branch.country_code,
      },
      unit: booking.unit ? { public_id: booking.unit.public_id, name: booking.unit.name } : null,
      activity: booking.activity ? { public_id: booking.activity.public_id, name: booking.activity.name } : null,
      customer: booking.customer
        ? {
            first_name: booking.customer.first_name,
            last_name: booking.customer.last_name,
            email: booking.customer.email,
            phone_code: booking.customer.phone_code,
            phone: booking.customer.phone,
          }
        : null,
    };
  }

  async create(slug: string, data: CreateBookingData) {
    await this.getPage(slug);

    const identity = await this.identities.findOne({ where: { slug } });

    if (!identity) {
      throw new NotFoundException('public-booking.errors.page_not_found');
    }

    const branch = await this.branches.findOne({
      where: { id: data.branchId, user_id: identity.user_id, is_active: true },
    });

    if (!branch) {
      throw new NotFoundException('public-booking.errors.branch_not_found');
    }

    const unit = await this.units.findOne({
      where: { id: data.unitId, user_id: identity.user_id, branch_id: branch.id, is_active: true },
    });

    if (!unit) {
      throw new NotFoundException('public-booking.errors.unit_not_found');
    }

    const activity = await this.activities.findOne({
      where: { id: data.activityId, user_id: identity.user_id, is_active: true },
    });

    if (!activity) {
      throw new NotFoundException('public-booking.errors.activity_not_found');
    }

    const priced = await this.units
      .createQueryBuilder('unit')
      .innerJoin('prices', 'price', 'price.unit_id = unit.id')
      .where('unit.id = :unitId', { unitId: unit.id })
      .andWhere('price.activity_id = :activityId', { activityId: activity.id })
      .getCount();

    if (priced === 0) {
      throw new NotFoundException('public-booking.errors.activity_not_found');
    }

    return this.bookingService.createPublic(data);
  }

  buildCalendar(booking: { public_token: string | null; starts_at: Date; ends_at: Date; created_at: Date; activity?: { name: string } | null; branch?: { name: string } | null }): string {
    const format = (value: Date): string => {
      const date = new Date(value);
      const pad = (input: number) => input.toString().padStart(2, '0');

      return (
        `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
        `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
      );
    };

    const escape = (value: string): string =>
      value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r/g, '').replace(/\n/g, '\\n');

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Zarezerwuj.To//Public Booking//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${booking.public_token}@zarezerwujto`,
      `DTSTAMP:${format(booking.created_at)}`,
      `DTSTART:${format(booking.starts_at)}`,
      `DTEND:${format(booking.ends_at)}`,
      `SUMMARY:${escape(booking.activity?.name ?? 'Booking')}`,
      `DESCRIPTION:${escape(`Booking at ${booking.branch?.name ?? 'Zarezerwuj.To'}`)}`,
      `LOCATION:${escape(booking.branch?.name ?? '')}`,
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ];

    return lines.join('\r\n');
  }

  async resolveBranchId(slug: string, branchPublicId: string): Promise<number> {
    const identity = await this.identities.findOne({ where: { slug } });

    if (!identity) {
      throw new NotFoundException('public-booking.errors.branch_not_found');
    }

    const branch = await this.branches.findOne({
      where: { public_id: branchPublicId, user_id: identity.user_id, is_active: true },
    });

    if (!branch) {
      throw new NotFoundException('public-booking.errors.branch_not_found');
    }

    return branch.id;
  }

  async resolveUnitId(slug: string, unitPublicId: string, branchId: number): Promise<number> {
    const identity = await this.identities.findOne({ where: { slug } });

    if (!identity) {
      throw new NotFoundException('public-booking.errors.unit_not_found');
    }

    const unit = await this.units.findOne({
      where: { public_id: unitPublicId, user_id: identity.user_id, branch_id: branchId, is_active: true },
    });

    if (!unit) {
      throw new NotFoundException('public-booking.errors.unit_not_found');
    }

    return unit.id;
  }

  async resolveActivityId(slug: string, activityPublicId: string): Promise<number> {
    const identity = await this.identities.findOne({ where: { slug } });

    if (!identity) {
      throw new NotFoundException('public-booking.errors.activity_not_found');
    }

    const activity = await this.activities.findOne({
      where: { public_id: activityPublicId, user_id: identity.user_id, is_active: true },
    });

    if (!activity) {
      throw new NotFoundException('public-booking.errors.activity_not_found');
    }

    return activity.id;
  }

  private async isPublicBookingAvailable(identity: UserIdentitySettingsEntity): Promise<boolean> {
    if (!identity.is_public || identity.mode !== 'services') {
      return false;
    }

    const integration = await this.integrations.findOne({
      where: { user_id: identity.user_id, type: 'calendar', is_primary: true, is_active: true },
      relations: ['calendarSettings'],
    });

    if (!integration || !integration.calendarSettings?.selected_calendar_id) {
      return false;
    }

    const branches = await this.branches.count({ where: { user_id: identity.user_id, is_active: true } });

    if (branches === 0) {
      return false;
    }

    const units = await this.units.count({ where: { user_id: identity.user_id, is_active: true } });

    if (units === 0) {
      return false;
    }

    const activities = await this.activities.count({ where: { user_id: identity.user_id, is_active: true } });

    if (activities === 0) {
      return false;
    }

    const reservable = await this.branches
      .createQueryBuilder('branch')
      .where('branch.user_id = :userId', { userId: identity.user_id })
      .andWhere('branch.is_active = true')
      .andWhere(
        (qb) =>
          `EXISTS (SELECT 1 FROM units unit INNER JOIN prices price ON price.unit_id = unit.id INNER JOIN activities activity ON activity.id = price.activity_id WHERE unit.branch_id = branch.id AND unit.is_active = true AND activity.is_active = true)`,
      )
      .getCount();

    return reservable > 0;
  }
}
