import { DomainException } from './domain.exception';

const MESSAGES: Record<string, string> = {
  unit_already_booked: 'Selected unit is already booked in the given time range.',
  booking_conflict: 'The booking conflicts with an existing booking.',
  already_cancelled: 'The booking has already been cancelled.',
  cancelled_cannot_be_updated: 'Cancelled bookings cannot be updated.',
  use_cancel_action: 'To cancel a booking, use the cancellation action.',
  activity_inactive: 'The selected activity does not exist or is inactive.',
  unit_invalid: 'The selected unit does not exist, is inactive or does not belong to the given branch.',
  activity_not_available_for_unit: 'The selected activity is not available for the selected unit.',
  slot_overlap: 'The selected slot overlaps with an existing booking.',
  outside_working_hours: 'The selected slot is outside working hours.',
  during_time_off: 'The selected slot falls within a blocked period.',
  invalid_time_range: 'The start of the time range must be earlier than its end.',
};

export function resolveErrorMessage(exception: DomainException): string {
  const raw = exception.message;

  if (raw.startsWith('errors.same_status:')) {
    return `The booking already has the status: ${raw.replace('errors.same_status:', '')}.`;
  }

  const key = raw.replace(/^errors\./, '');

  return MESSAGES[key] ?? raw;
}
