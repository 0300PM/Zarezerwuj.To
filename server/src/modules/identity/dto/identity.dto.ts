import { IsBoolean, IsIn, IsNotEmpty, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

const BOOKING_MODES = ['services', 'properties'];
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export class IdentityPayloadDto {
  @IsIn(BOOKING_MODES, { message: 'identity.validation.mode_in' })
  mode: 'services' | 'properties';

  @IsString({ message: 'identity.validation.brand_required' })
  @IsNotEmpty({ message: 'identity.validation.brand_required' })
  @MaxLength(255, { message: 'identity.validation.brand_max' })
  brand_name: string;

  @IsString({ message: 'identity.validation.slug_required' })
  @MinLength(3, { message: 'identity.validation.slug_min' })
  @MaxLength(64, { message: 'identity.validation.slug_max' })
  @Matches(SLUG_PATTERN, { message: 'identity.validation.slug_regex' })
  slug: string;

  @IsString({ message: 'identity.validation.default_lang_required' })
  @IsNotEmpty({ message: 'identity.validation.default_lang_required' })
  @MaxLength(16, { message: 'identity.validation.default_lang_max' })
  default_language_code: string;

  @IsString({ message: 'identity.validation.default_currency_required' })
  @Length(3, 3, { message: 'identity.validation.default_currency_size' })
  default_currency_code: string;

  @IsString({ message: 'identity.validation.default_country_required' })
  @Length(2, 2, { message: 'identity.validation.default_country_size' })
  default_country_code: string;

  @IsBoolean({ message: 'identity.validation.is_public_boolean' })
  is_public: boolean;
}
