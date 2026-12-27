import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsIn, IsInt, IsOptional, ValidateIf } from 'class-validator';

const SCOPES = ['single', 'selected', 'all'];

export class RegionStatusPayloadDto {
  @IsIn(SCOPES, { message: 'region.country.validation.scope_in' })
  scope: 'single' | 'selected' | 'all';

  @IsBoolean({ message: 'region.country.validation.is_active_boolean' })
  is_active: boolean;

  @ValidateIf((payload: RegionStatusPayloadDto) => payload.scope !== 'all')
  @IsArray({ message: 'region.country.validation.country_ids_array' })
  @Type(() => Number)
  @IsInt({ each: true, message: 'region.country.validation.country_ids_integer' })
  country_ids?: number[];

  @IsOptional()
  @IsArray({ message: 'region.language.validation.language_ids_array' })
  @Type(() => Number)
  @IsInt({ each: true, message: 'region.language.validation.language_ids_integer' })
  language_ids?: number[];

  @IsOptional()
  @IsArray({ message: 'region.currency.validation.currency_ids_array' })
  @Type(() => Number)
  @IsInt({ each: true, message: 'region.currency.validation.currency_ids_integer' })
  currency_ids?: number[];
}
