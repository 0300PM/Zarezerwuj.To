import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class SelectCalendarPayloadDto {
  @IsString({ message: 'integration.calendar.validation.calendar_id_string' })
  @IsNotEmpty({ message: 'integration.calendar.validation.calendar_id_required' })
  @MaxLength(255, { message: 'integration.calendar.validation.calendar_id_max' })
  calendar_id: string;
}
