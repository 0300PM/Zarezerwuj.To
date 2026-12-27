import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

const RENTAL_TYPES = ['short_term', 'long_term'];
const PROPERTY_TYPES = ['apartment', 'house', 'room', 'garage', 'garden', 'parking', 'other'];
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;

export class PropertyPayloadDto {
  @IsString({ message: 'property.validation.name_required' })
  @MinLength(1, { message: 'property.validation.name_required' })
  @MaxLength(255, { message: 'property.validation.name_max' })
  name: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsIn(RENTAL_TYPES, { message: 'property.validation.rental_type_in' })
  rental_type: string;

  @IsIn(PROPERTY_TYPES, { message: 'property.validation.property_type_in' })
  property_type: string;

  @IsOptional()
  @IsString({ message: 'property.validation.address_line_1_max' })
  @MaxLength(255, { message: 'property.validation.address_line_1_max' })
  address_line_1?: string | null;

  @IsOptional()
  @IsString({ message: 'property.validation.address_line_2_max' })
  @MaxLength(255, { message: 'property.validation.address_line_2_max' })
  address_line_2?: string | null;

  @IsOptional()
  @IsString({ message: 'property.validation.city_max' })
  @MaxLength(255, { message: 'property.validation.city_max' })
  city?: string | null;

  @IsOptional()
  @IsString({ message: 'property.validation.postcode_max' })
  @MaxLength(32, { message: 'property.validation.postcode_max' })
  postcode?: string | null;

  @IsOptional()
  @IsString({ message: 'property.validation.country_code_size' })
  @Length(2, 2, { message: 'property.validation.country_code_size' })
  country_code?: string | null;

  @IsString({ message: 'property.validation.timezone_required' })
  @MinLength(1, { message: 'property.validation.timezone_required' })
  timezone: string;

  @IsOptional()
  @IsString()
  map_url?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  max_guests?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000)
  size_sqm?: number | null;

  @ValidateIf((payload: PropertyPayloadDto) => payload.rental_type === 'short_term')
  @IsString({ message: 'property.validation.price_per_night_required' })
  @Matches(MONEY_PATTERN, { message: 'property.validation.price_per_night_required' })
  price_per_night?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  min_nights: number;

  @IsOptional()
  @IsString({ message: 'property.validation.check_in_time_format' })
  @Matches(TIME_PATTERN, { message: 'property.validation.check_in_time_format' })
  check_in_time?: string | null;

  @IsOptional()
  @IsString({ message: 'property.validation.check_out_time_format' })
  @Matches(TIME_PATTERN, { message: 'property.validation.check_out_time_format' })
  check_out_time?: string | null;

  @IsOptional()
  @IsString()
  @Matches(MONEY_PATTERN, { message: 'property.validation.price_per_night_required' })
  cleaning_fee?: string | null;

  @ValidateIf((payload: PropertyPayloadDto) => payload.rental_type === 'long_term')
  @IsString({ message: 'property.validation.price_per_month_required' })
  @Matches(MONEY_PATTERN, { message: 'property.validation.price_per_month_required' })
  price_per_month?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  min_months: number;

  @IsOptional()
  @IsString()
  @Matches(MONEY_PATTERN, { message: 'property.validation.price_per_month_required' })
  deposit_amount?: string | null;

  @IsOptional()
  @IsString({ message: 'property.validation.available_from_date' })
  @Matches(DATE_PATTERN, { message: 'property.validation.available_from_date' })
  available_from?: string | null;

  @IsBoolean({ message: 'property.validation.is_active_boolean' })
  utilities_included: boolean;

  @IsBoolean({ message: 'property.validation.is_active_boolean' })
  is_active: boolean;
}
