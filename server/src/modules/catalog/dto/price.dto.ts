import { Type } from 'class-transformer';
import { IsInt, IsString, Matches } from 'class-validator';

const MONEY_PATTERN = /^\d+(\.\d{1,2})?$/;

export class PricePayloadDto {
  @Type(() => Number)
  @IsInt({ message: 'price.validation.branch_invalid' })
  branch_id: number;

  @Type(() => Number)
  @IsInt({ message: 'price.validation.unit_invalid' })
  unit_id: number;

  @Type(() => Number)
  @IsInt({ message: 'price.validation.activity_invalid' })
  activity_id: number;

  @IsString({ message: 'price.validation.price_invalid' })
  @Matches(MONEY_PATTERN, { message: 'price.validation.price_invalid' })
  price: string;
}

export class PriceUpdatePayloadDto {
  @IsString({ message: 'price.validation.price_invalid' })
  @Matches(MONEY_PATTERN, { message: 'price.validation.price_invalid' })
  price: string;
}
