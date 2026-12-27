import { TimeRange } from '../../common/domain/time-range';
import { BookingEntity } from '../../entities/booking.entity';
import { WorkingHourEntity } from '../../entities/working-hour.entity';
import { AvailabilityRepository } from './availability.repository';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { SlotGeneratorService } from './slot-generator.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly availabilityRepository: AvailabilityRepository,
    private readonly slotGenerator: SlotGeneratorService,
  ) {}

  async getAvailableSlots(query: AvailabilityQueryDto): Promise<TimeRange[]> {
    const activity = await this.availabilityRepository.getActiveActivity(query);

    if (!activity) {
      return [];
    }

    const [workingHours, bookings] = await Promise.all([
      this.availabilityRepository.getWorkingHours(query),
      this.availabilityRepository.getBookings(query),
    ]);

    const workingRanges = this.buildWorkingRanges(query, workingHours);

    if (workingRanges.length === 0) {
      return [];
    }

    const blockedRanges = await this.getBlockedRanges(
      query,
      bookings,
      activity.buffer_before_minutes,
      activity.buffer_after_minutes,
    );

    const availableSegments = this.subtractBlockedRanges(workingRanges, blockedRanges);

    if (availableSegments.length === 0) {
      return [];
    }

    const slots: TimeRange[] = [];

    for (const segment of availableSegments) {
      const generated = this.slotGenerator.generate(
        segment,
        activity.duration_minutes,
        activity.buffer_before_minutes,
        activity.buffer_after_minutes,
      );

      slots.push(...generated);
    }

    return slots;
  }

  private buildWorkingRanges(query: AvailabilityQueryDto, workingHours: WorkingHourEntity[]): TimeRange[] {
    const ranges: TimeRange[] = [];

    for (const workingHour of workingHours) {
      const start = TimeRange.parse(`${query.dateString} ${workingHour.start_time}`);
      const end = TimeRange.parse(`${query.dateString} ${workingHour.end_time}`);

      ranges.push(TimeRange.from(start, end));
    }

    return ranges;
  }

  private subtractBlockedRanges(segments: TimeRange[], blockedRanges: TimeRange[]): TimeRange[] {
    let current = segments;

    for (const blockedRange of blockedRanges) {
      const updated: TimeRange[] = [];

      for (const segment of current) {
        if (!segment.overlaps(blockedRange)) {
          updated.push(segment);
          continue;
        }

        if (blockedRange.start().getTime() > segment.start().getTime()) {
          updated.push(TimeRange.from(segment.start(), blockedRange.start()));
        }

        if (blockedRange.end().getTime() < segment.end().getTime()) {
          updated.push(TimeRange.from(blockedRange.end(), segment.end()));
        }
      }

      current = updated;
    }

    return current;
  }

  private async getBlockedRanges(
    query: AvailabilityQueryDto,
    bookings: BookingEntity[],
    beforeBufferMinutes: number,
    afterBufferMinutes: number,
  ): Promise<TimeRange[]> {
    const [recurring, timeOffs] = await Promise.all([
      this.availabilityRepository.getRecurringTimeOffs(query),
      this.availabilityRepository.getTimeOffs(query),
    ]);

    const ranges: TimeRange[] = [];

    for (const timeOff of recurring) {
      ranges.push(
        TimeRange.from(
          `${query.dateString} ${timeOff.start_time}`,
          `${query.dateString} ${timeOff.end_time}`,
        ),
      );
    }

    for (const timeOff of timeOffs) {
      ranges.push(TimeRange.from(timeOff.starts_at, timeOff.ends_at));
    }

    for (const booking of bookings) {
      const start = new Date(new Date(booking.starts_at).getTime() - beforeBufferMinutes * 60000);
      const end = new Date(new Date(booking.ends_at).getTime() + afterBufferMinutes * 60000);

      ranges.push(TimeRange.from(start, end));
    }

    return ranges;
  }
}
