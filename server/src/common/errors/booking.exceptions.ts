import { DomainException } from './domain.exception';

export class BookingConflictException extends DomainException {
  static unitAlreadyBooked(): BookingConflictException {
    return new BookingConflictException('errors.unit_already_booked');
  }
}

export class BookingStatusException extends DomainException {
  static alreadyCancelled(): BookingStatusException {
    return new BookingStatusException('errors.already_cancelled');
  }

  static cancelledCannotBeUpdated(): BookingStatusException {
    return new BookingStatusException('errors.cancelled_cannot_be_updated');
  }

  static useCancelAction(): BookingStatusException {
    return new BookingStatusException('errors.use_cancel_action');
  }

  static sameStatus(status: string): BookingStatusException {
    return new BookingStatusException('errors.same_status:' + status);
  }
}

export class BookingValidationException extends DomainException {
  static activityInactive(): BookingValidationException {
    return new BookingValidationException('errors.activity_inactive');
  }

  static unitInvalid(): BookingValidationException {
    return new BookingValidationException('errors.unit_invalid');
  }
}

export class SlotUnavailableException extends DomainException {
  static activityNotAvailableForUnit(): SlotUnavailableException {
    return new SlotUnavailableException('errors.activity_not_available_for_unit');
  }
}

export class InvalidTimeRangeException extends DomainException {
  static invalidRange(): InvalidTimeRangeException {
    return new InvalidTimeRangeException('errors.invalid_time_range');
  }
}

export class SlotGenerationException extends DomainException {
  static invalidActivityMinutes(): SlotGenerationException {
    return new SlotGenerationException('Activity minutes must be greater than zero.');
  }

  static negativeBufferMinutes(): SlotGenerationException {
    return new SlotGenerationException('Buffer minutes cannot be negative.');
  }
}
