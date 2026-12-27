import { IsOptional, IsString, MaxLength } from 'class-validator';

export class LocaleUpdatePayloadDto {
  @IsOptional()
  @IsString({ message: 'locale.validation.locale_invalid' })
  @MaxLength(16, { message: 'locale.validation.locale_invalid' })
  locale?: string;
}
