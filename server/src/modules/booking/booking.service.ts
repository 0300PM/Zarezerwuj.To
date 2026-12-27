import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import {
  BookingConflictException,
  BookingStatusException,
  BookingValidationException,
  SlotUnavailableException,
} from '../../common/errors/booking.exceptions';
import { NotFoundException } from '../../common/errors/domain.exception';
import { ActivityEntity } from '../../entities/activity.entity';
import { BookingEntity, BookingStatus } from '../../entities/booking.entity';
import { BranchEntity } from '../../entities/branch.entity';
import { CustomerEntity } from '../../entities/customer.entity';
import { UnitEntity } from '../../entities/unit.entity';
import { CalendarSyncService } from '../integration/calendar-sync.service';
import { CreateBookingData } from './dto/create-booking.data';

@Injectable()
export class BookingService {
  constructor(
    @InjectRepository(BookingEntity) private readonly bookings: Repository<BookingEntity>,
    @InjectRepository(ActivityEntity) private readonly activities: Repository<ActivityEntity>,
    @InjectRepository(UnitEntity) private readonly units: Repository<UnitEntity>,
    @InjectRepository(BranchEntity) private readonly branches: Repository<BranchEntity>,
    @InjectRepository(CustomerEntity) private readonly customers: Repository<CustomerEntity>,
    private readonly calendarSync: CalendarSyncService,
  ) {}

  create(data: CreateBookingData): Promise<BookingEntity> {
    return this.createBooking(data, 'pending', null);
  }

  createPublic(data: CreateBookingData): Promise<BookingEntity> {
    return this.createBooking(data, 'pending', this.generatePublicToken());
  }

  async cancel(booking: BookingEntity): Promise<BookingEntity> {
    if (booking.status === 'cancelled') {
      throw BookingStatusException.alreadyCancelled();
    }

    if (booking.status === 'completed') {
      throw BookingStatusException.sameStatus('completed');
    }

    booking.status = 'cancelled';
    booking.cancelled_at = new Date();

    const saved = await this.bookings.save(booking);

    return this.syncAndFinalize(saved);
  }

  async updateStatus(booking: BookingEntity, status: BookingStatus): Promise<BookingEntity> {
    if (booking.status === 'cancelled') {
      throw BookingStatusException.cancelledCannotBeUpdated();
    }

    if (status === 'cancelled') {
      throw BookingStatusException.useCancelAction();
    }

    if (booking.status === status) {
      throw BookingStatusException.sameStatus(status);
    }

    if (status === 'confirmed' && !booking.confirmed_at) {
      booking.confirmed_at = new Date();
    }

    booking.status = status;

    const saved = await this.bookings.save(booking);

    return this.syncAndFinalize(saved);
  }

  private async createBooking(
    data: CreateBookingData,
    status: BookingStatus,
    publicToken: string | null,
  ): Promise<BookingEntity> {
    const activity = await this.resolveActiveActivity(data.activityId);
    const unit = await this.resolveActiveUnit(data.unitId, data.branchId);

    await this.ensureActivityPricedForUnit(activity.id, unit.id);

    const startsAt = new Date(data.startsAt);
    const endsAt = new Date(startsAt.getTime() + activity.duration_minutes * 60000);

    const blockedStart = new Date(startsAt.getTime() - activity.buffer_before_minutes * 60000);
    const blockedEnd = new Date(endsAt.getTime() + activity.buffer_after_minutes * 60000);

    await this.ensureNoConflict(data.branchId, unit.id, blockedStart, blockedEnd);

    const customer = await this.findOrCreateCustomer(data);

    const booking = await this.bookings.save(
      this.bookings.create({
        public_token: publicToken,
        branch_id: data.branchId,
        unit_id: unit.id,
        activity_id: activity.id,
        customer_id: customer.id,
        starts_at: startsAt,
        ends_at: endsAt,
        status,
        note: data.note ?? null,
        confirmed_at: null,
        cancelled_at: null,
      }),
    );

    const loaded = await this.bookings.findOne({
      where: { id: booking.id },
      relations: ['branch', 'unit', 'activity', 'customer'],
    });

    if (!loaded) {
      throw new NotFoundException('booking.messages.not_found');
    }

    try {
      await this.calendarSync.createForBooking(loaded);
    } catch (error) {
      await this.bookings.delete({ id: loaded.id });

      throw error;
    }

    return loaded;
  }

  private async syncAndFinalize(booking: BookingEntity): Promise<BookingEntity> {
    const loaded = await this.bookings.findOne({
      where: { id: booking.id },
      relations: ['branch', 'unit', 'activity', 'customer'],
    });

    if (!loaded) {
      return booking;
    }

    await this.calendarSync.updateForBooking(loaded);

    if (loaded.status === 'cancelled' || loaded.status === 'completed') {
      await this.bookings.delete({ id: loaded.id });
    }

    return loaded;
  }

  private async resolveActiveActivity(activityId: number): Promise<ActivityEntity> {
    const activity = await this.activities.findOne({ where: { id: activityId, is_active: true } });

    if (!activity) {
      throw BookingValidationException.activityInactive();
    }

    return activity;
  }

  private async resolveActiveUnit(unitId: number, branchId: number): Promise<UnitEntity> {
    const unit = await this.units.findOne({
      where: { id: unitId, branch_id: branchId, is_active: true },
    });

    if (!unit) {
      throw BookingValidationException.unitInvalid();
    }

    return unit;
  }

  private async ensureActivityPricedForUnit(activityId: number, unitId: number): Promise<void> {
    const count = await this.units
      .createQueryBuilder('unit')
      .innerJoin('prices', 'price', 'price.unit_id = unit.id')
      .where('unit.id = :unitId', { unitId })
      .andWhere('price.activity_id = :activityId', { activityId })
      .getCount();

    if (count === 0) {
      throw SlotUnavailableException.activityNotAvailableForUnit();
    }
  }

  private async ensureNoConflict(
    branchId: number,
    unitId: number,
    blockedStart: Date,
    blockedEnd: Date,
  ): Promise<void> {
    const conflict = await this.bookings
      .createQueryBuilder('booking')
      .where('booking.branch_id = :branchId', { branchId })
      .andWhere('booking.unit_id = :unitId', { unitId })
      .andWhere('booking.status != :cancelled', { cancelled: 'cancelled' })
      .andWhere('booking.starts_at < :blockedEnd', { blockedEnd })
      .andWhere('booking.ends_at > :blockedStart', { blockedStart })
      .getCount();

    if (conflict > 0) {
      throw BookingConflictException.unitAlreadyBooked();
    }
  }

  private async findOrCreateCustomer(data: CreateBookingData): Promise<CustomerEntity> {
    const email = data.customer.email;

    if (email) {
      const existing = await this.customers.findOne({ where: { email } });

      if (existing) {
        existing.first_name = data.customer.firstName;
        existing.last_name = data.customer.lastName ?? '';
        existing.phone_code = data.customer.phoneCode ?? null;
        existing.phone = data.customer.phone ?? null;

        return this.customers.save(existing);
      }
    }

    return this.customers.save(
      this.customers.create({
        first_name: data.customer.firstName,
        last_name: data.customer.lastName ?? '',
        email: email ?? '',
        phone_code: data.customer.phoneCode ?? null,
        phone: data.customer.phone ?? null,
      }),
    );
  }

  private generatePublicToken(): string {
    return randomBytes(32).toString('hex');
  }
}
