export class ActivityPayloadDto {
  name: string;
  duration_minutes: number;
  buffer_before_minutes?: number | null;
  buffer_after_minutes?: number | null;
  is_active: boolean;
}
