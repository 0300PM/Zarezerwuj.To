import { ActivityEntity } from '../../entities/activity.entity';
import { BookingEntity } from '../../entities/booking.entity';
import { RecurringTimeOffEntity } from '../../entities/recurring-time-off.entity';
import { TimeOffEntity } from '../../entities/time-off.entity';
import { WorkingHourEntity } from '../../entities/working-hour.entity';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, LessThan, MoreThan, Not, Repository } from 'typeorm';

@Injectable()
export class AvailabilityRepository {
  constructor(
    @InjectRepository(ActivityEntity) private readonly activities: Repository<ActivityEntity>,
    @InjectRepository(WorkingHourEntity) private readonly workingHours: Repository<WorkingHourEntity>,
    @InjectRepository(RecurringTimeOffEntity) private readonly recurringTimeOffs: Repository<RecurringTimeOffEntity>,
    @InjectRepository(TimeOffEntity) private readonly timeOffs: Repository<TimeOffEntity>,
    @InjectRepository(BookingEntity) private readonly bookings: Repository<BookingEntity>,
  ) {}

  async getActiveActivity(query: AvailabilityQueryDto): Promise<ActivityEntity | null> {
    const activity = await this.activities.findOne({
      where: { id: query.activityId, is_active: true },
      relations: ['prices'],
    });

    if (!activity) {
      return null;
    }

    const priced = (activity.prices ?? []).some((price) => price.unit_id === query.unitId);

    return priced ? activity : null;
  }

  async getWorkingHours(query: AvailabilityQueryDto): Promise<WorkingHourEntity[]> {
    return this.workingHours.find({
      where: { unit_id: query.unitId, is_active: true, day_of_week: query.dayOfWeek },
      order: { start_time: 'ASC' },
    });
  }

  async getRecurringTimeOffs(query: AvailabilityQueryDto): Promise<RecurringTimeOffEntity[]> {
    const dateString = query.dateString;
    const rows = await this.recurringTimeOffs.find({
      where: { unit_id: query.unitId, is_active: true, day_of_week: query.dayOfWeek },
      order: { start_time: 'ASC' },
    });

    return rows.filter((row) => {
      if (row.valid_from && row.valid_from > dateString) {
        return false;
      }

      if (row.valid_until && row.valid_until < dateString) {
        return false;
      }

      return true;
    });
  }

  async getTimeOffs(query: AvailabilityQueryDto): Promise<TimeOffEntity[]> {
    return this.timeOffs.find({
      where: {
        unit_id: query.unitId,
        starts_at: LessThan(query.dayEnd),
        ends_at: MoreThan(query.dayStart),
      },
      order: { starts_at: 'ASC' },
    });
  }

  async getBookings(query: AvailabilityQueryDto): Promise<BookingEntity[]> {
    return this.bookings.find({
      where: {
        unit_id: query.unitId,
        branch_id: query.branchId,
        status: Not('cancelled'),
        starts_at: LessThan(query.dayEnd),
        ends_at: MoreThan(query.dayStart),
      },
      order: { starts_at: 'ASC' },
    });
  }
}
