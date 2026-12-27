import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class ActivityPayloadDto {
  @IsString({ message: 'activity.validation.name_required' })
  @MinLength(1, { message: 'activity.validation.name_required' })
  @MaxLength(255, { message: 'activity.validation.name_max' })
  name: string;

  @Type(() => Number)
  @IsInt({ message: 'activity.validation.duration_integer' })
  @Min(1, { message: 'activity.validation.duration_min' })
  @Max(1200, { message: 'activity.validation.duration_max' })
  duration_minutes: number;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'activity.validation.buffer_before_integer' })
  @Min(0, { message: 'activity.validation.buffer_before_min' })
  @Max(60, { message: 'activity.validation.buffer_before_max' })
  buffer_before_minutes?: number | null;

  @Type(() => Number)
  @IsOptional()
  @IsInt({ message: 'activity.validation.buffer_after_integer' })
  @Min(0, { message: 'activity.validation.buffer_after_min' })
  @Max(60, { message: 'activity.validation.buffer_after_max' })
  buffer_after_minutes?: number | null;

  @IsBoolean({ message: 'activity.validation.is_active_boolean' })
  is_active: boolean;
}
