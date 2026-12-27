import { IsBoolean, IsOptional, IsString, Length, MaxLength, MinLength } from 'class-validator';

export class BranchPayloadDto {
  @IsString({ message: 'branch.validation.name_required' })
  @MinLength(1, { message: 'branch.validation.name_required' })
  @MaxLength(255, { message: 'branch.validation.name_max' })
  name: string;

  @IsOptional()
  @IsString({ message: 'branch.validation.address_line_1_max' })
  @MaxLength(255, { message: 'branch.validation.address_line_1_max' })
  address_line_1?: string | null;

  @IsOptional()
  @IsString({ message: 'branch.validation.address_line_2_max' })
  @MaxLength(255, { message: 'branch.validation.address_line_2_max' })
  address_line_2?: string | null;

  @IsOptional()
  @IsString({ message: 'branch.validation.city_max' })
  @MaxLength(255, { message: 'branch.validation.city_max' })
  city?: string | null;

  @IsOptional()
  @IsString({ message: 'branch.validation.postcode_max' })
  @MaxLength(32, { message: 'branch.validation.postcode_max' })
  postcode?: string | null;

  @IsOptional()
  @IsString({ message: 'branch.validation.country_code_size' })
  @Length(2, 2, { message: 'branch.validation.country_code_size' })
  country_code?: string | null;

  @IsString({ message: 'branch.validation.timezone_required' })
  @MinLength(1, { message: 'branch.validation.timezone_required' })
  @MaxLength(64, { message: 'branch.validation.timezone_max' })
  timezone: string;

  @IsBoolean({ message: 'branch.validation.is_active_boolean' })
  is_active: boolean;
}
