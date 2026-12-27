import { DomainException } from './domain.exception';

const LEGACY_MESSAGES: Record<string, string> = {
  unit_already_booked: 'booking.errors.unit_already_booked',
  booking_conflict: 'booking.errors.booking_conflict',
  already_cancelled: 'booking.errors.already_cancelled',
  cancelled_cannot_be_updated: 'booking.errors.cancelled_cannot_be_updated',
  use_cancel_action: 'booking.errors.use_cancel_action',
  activity_inactive: 'booking.errors.activity_inactive',
  unit_invalid: 'booking.errors.unit_invalid',
  activity_not_available_for_unit: 'booking.errors.activity_not_available_for_unit',
  slot_overlap: 'booking.errors.slot_overlap',
  outside_working_hours: 'booking.errors.outside_working_hours',
  during_time_off: 'booking.errors.during_time_off',
  invalid_time_range: 'booking.errors.invalid_time_range',
};

export function resolveErrorMessageKey(exception: DomainException): string {
  const raw = exception.message;

  if (raw.startsWith('errors.same_status:')) {
    return 'booking.errors.same_status';
  }

  const normalized = raw.replace(/^errors\./, '');

  return LEGACY_MESSAGES[normalized] ?? raw;
}
