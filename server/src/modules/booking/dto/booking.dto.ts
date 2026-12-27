import { Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'];
const ISO_DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?$/;

export class BookingCustomerDto {
  @IsString({ message: 'booking.validation.customer_first_name_required' })
  @MinLength(1, { message: 'booking.validation.customer_first_name_required' })
  @MaxLength(255, { message: 'booking.validation.customer_first_name_too_long' })
  first_name: string;

  @IsOptional()
  @IsString({ message: 'booking.validation.customer_last_name_invalid' })
  @MaxLength(255, { message: 'booking.validation.customer_last_name_too_long' })
  last_name?: string | null;

  @IsEmail({}, { message: 'booking.validation.customer_email_invalid' })
  @MaxLength(255, { message: 'booking.validation.customer_email_too_long' })
  email: string;

  @IsString({ message: 'booking.validation.customer_phone_code_invalid' })
  @MaxLength(8, { message: 'booking.validation.customer_phone_code_too_long' })
  phone_code: string;

  @IsString({ message: 'booking.validation.customer_phone_invalid' })
  @MaxLength(32, { message: 'booking.validation.customer_phone_too_long' })
  phone: string;
}

export class PublicBookingPayloadDto {
  @IsString({ message: 'booking.validation.branch_required' })
  @IsNotEmpty({ message: 'booking.validation.branch_required' })
  branch_public_id: string;

  @IsString({ message: 'booking.validation.unit_required' })
  @IsNotEmpty({ message: 'booking.validation.unit_required' })
  unit_public_id: string;

  @IsString({ message: 'booking.validation.activity_required' })
  @IsNotEmpty({ message: 'booking.validation.activity_required' })
  activity_public_id: string;

  @IsString({ message: 'booking.validation.starts_at_required' })
  @Matches(ISO_DATETIME_PATTERN, { message: 'booking.validation.starts_at_invalid' })
  starts_at: string;

  @IsOptional()
  @IsString({ message: 'booking.validation.note_invalid' })
  @MaxLength(1000, { message: 'booking.validation.note_invalid' })
  note?: string | null;

  @IsObject({ message: 'booking.validation.customer_required' })
  @ValidateNested()
  @Type(() => BookingCustomerDto)
  customer: BookingCustomerDto;
}

export class BookingStatusPayloadDto {
  @IsString({ message: 'booking.validation.status_required' })
  @IsIn(BOOKING_STATUSES, { message: 'booking.validation.status_invalid' })
  status: string;
}
