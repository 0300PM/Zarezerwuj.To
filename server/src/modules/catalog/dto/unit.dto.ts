import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class UnitPayloadDto {
  @Type(() => Number)
  @IsInt({ message: 'unit.validation.branch_id_integer' })
  branch_id: number;

  @IsString({ message: 'unit.validation.name_required' })
  @MinLength(1, { message: 'unit.validation.name_required' })
  @MaxLength(255, { message: 'unit.validation.name_max' })
  name: string;

  @IsOptional()
  @IsString({ message: 'unit.validation.description_string' })
  description?: string | null;

  @IsBoolean({ message: 'unit.validation.is_active_boolean' })
  is_active: boolean;
}
