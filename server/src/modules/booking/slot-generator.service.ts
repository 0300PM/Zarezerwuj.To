import { TimeRange } from '../../common/domain/time-range';
import { SlotGenerationException } from '../../common/errors/booking.exceptions';
import { Injectable } from '@nestjs/common';

@Injectable()
export class SlotGeneratorService {
  generate(
    segment: TimeRange,
    activityMinutes: number,
    beforeBufferMinutes = 0,
    afterBufferMinutes = 0,
  ): TimeRange[] {
    if (activityMinutes <= 0) {
      throw SlotGenerationException.invalidActivityMinutes();
    }

    if (beforeBufferMinutes < 0 || afterBufferMinutes < 0) {
      throw SlotGenerationException.negativeBufferMinutes();
    }

    const gapMinutes = beforeBufferMinutes + afterBufferMinutes;
    const slots: TimeRange[] = [];
    let currentStart = segment.start();

    while (true) {
      const activityEnd = new Date(currentStart.getTime() + activityMinutes * 60000);

      if (activityEnd.getTime() > segment.end().getTime()) {
        break;
      }

      slots.push(TimeRange.from(currentStart, activityEnd));

      currentStart = new Date(activityEnd.getTime() + gapMinutes * 60000);
    }

    return slots;
  }
}
