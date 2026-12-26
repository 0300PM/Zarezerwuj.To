export class AvailabilityQueryDto {
  readonly branchId: number;
  readonly unitId: number;
  readonly activityId: number;
  readonly date: Date;
  readonly dateString: string;
  readonly dayOfWeek: number;
  readonly dayStart: Date;
  readonly dayEnd: Date;

  constructor(branchId: number, unitId: number, activityId: number, date: Date) {
    this.branchId = branchId;
    this.unitId = unitId;
    this.activityId = activityId;

    const startOfDay = new Date(date.getTime());
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(startOfDay.getTime());
    endOfDay.setHours(23, 59, 59, 999);

    this.date = startOfDay;
    this.dateString = toDateString(startOfDay);
    this.dayOfWeek = startOfDay.getDay() === 0 ? 7 : startOfDay.getDay();
    this.dayStart = startOfDay;
    this.dayEnd = endOfDay;
  }

  static from(branchId: number, unitId: number, activityId: number, date: Date | string): AvailabilityQueryDto {
    const parsed = date instanceof Date ? new Date(date.getTime()) : new Date(date.replace(' ', 'T'));

    return new AvailabilityQueryDto(branchId, unitId, activityId, parsed);
  }
}

export function toDateString(value: Date): string {
  const year = value.getFullYear();
  const month = (value.getMonth() + 1).toString().padStart(2, '0');
  const day = value.getDate().toString().padStart(2, '0');

  return `${year}-${month}-${day}`;
}
