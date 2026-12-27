import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_PATTERN = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/;

export class WorkingHourPayloadDto {
  @Type(() => Number)
  @IsInt({ message: 'unit.validation.working_hours_day_of_week_between' })
  @Min(1, { message: 'unit.validation.working_hours_day_of_week_between' })
  @Max(7, { message: 'unit.validation.working_hours_day_of_week_between' })
  day_of_week: number;

  @IsString({ message: 'unit.validation.working_hours_start_time_required' })
  @Matches(TIME_PATTERN, { message: 'unit.validation.working_hours_start_time_format' })
  start_time: string;

  @IsString({ message: 'unit.validation.working_hours_end_time_required' })
  @Matches(TIME_PATTERN, { message: 'unit.validation.working_hours_end_time_format' })
  end_time: string;

  @IsBoolean({ message: 'unit.validation.working_hours_is_active_boolean' })
  is_active: boolean;
}

export class RecurringTimeOffPayloadDto {
  @Type(() => Number)
  @IsInt({ message: 'unit.validation.recurring_time_offs_day_of_week_between' })
  @Min(1, { message: 'unit.validation.recurring_time_offs_day_of_week_between' })
  @Max(7, { message: 'unit.validation.recurring_time_offs_day_of_week_between' })
  day_of_week: number;

  @IsString({ message: 'unit.validation.recurring_time_offs_start_time_required' })
  @Matches(TIME_PATTERN, { message: 'unit.validation.recurring_time_offs_start_time_format' })
  start_time: string;

  @IsString({ message: 'unit.validation.recurring_time_offs_end_time_required' })
  @Matches(TIME_PATTERN, { message: 'unit.validation.recurring_time_offs_end_time_format' })
  end_time: string;

  @IsOptional()
  @IsString({ message: 'unit.validation.recurring_time_offs_reason_max' })
  @MaxLength(255, { message: 'unit.validation.recurring_time_offs_reason_max' })
  reason?: string | null;

  @IsBoolean({ message: 'unit.validation.recurring_time_offs_is_active_boolean' })
  is_active: boolean;

  @ValidateIf((payload: RecurringTimeOffPayloadDto) => Boolean(payload.valid_from))
  @IsString({ message: 'unit.validation.recurring_time_offs_valid_from_format' })
  @Matches(DATE_PATTERN, { message: 'unit.validation.recurring_time_offs_valid_from_format' })
  valid_from?: string | null;

  @ValidateIf((payload: RecurringTimeOffPayloadDto) => Boolean(payload.valid_until))
  @IsString({ message: 'unit.validation.recurring_time_offs_valid_until_format' })
  @Matches(DATE_PATTERN, { message: 'unit.validation.recurring_time_offs_valid_until_format' })
  valid_until?: string | null;
}

export class TimeOffPayloadDto {
  @IsString({ message: 'unit.validation.time_offs_starts_at_required' })
  @Matches(DATETIME_PATTERN, { message: 'unit.validation.time_offs_starts_at_format' })
  starts_at: string;

  @IsString({ message: 'unit.validation.time_offs_ends_at_required' })
  @Matches(DATETIME_PATTERN, { message: 'unit.validation.time_offs_ends_at_format' })
  ends_at: string;

  @IsOptional()
  @IsString({ message: 'unit.validation.time_offs_reason_max' })
  @MaxLength(255, { message: 'unit.validation.time_offs_reason_max' })
  reason?: string | null;
}

export class WorkingHoursPayloadDto {
  @IsArray({ message: 'unit.validation.working_hours_days_array' })
  @ArrayMinSize(1, { message: 'unit.validation.working_hours_days_size' })
  @ArrayMaxSize(60, { message: 'unit.validation.working_hours_days_size' })
  @ValidateNested({ each: true })
  @Type(() => WorkingHourPayloadDto)
  days: WorkingHourPayloadDto[];
}

export class RecurringTimeOffsPayloadDto {
  @IsArray({ message: 'unit.validation.recurring_time_offs_days_array' })
  @ArrayMaxSize(60, { message: 'unit.validation.recurring_time_offs_days_size' })
  @ValidateNested({ each: true })
  @Type(() => RecurringTimeOffPayloadDto)
  days: RecurringTimeOffPayloadDto[];
}

export class TimeOffsPayloadDto {
  @IsArray({ message: 'unit.validation.time_offs_items_array' })
  @ArrayMaxSize(200, { message: 'unit.validation.time_offs_items_array' })
  @ValidateNested({ each: true })
  @Type(() => TimeOffPayloadDto)
  items: TimeOffPayloadDto[];
}
