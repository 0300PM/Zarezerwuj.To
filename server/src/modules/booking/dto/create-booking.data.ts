export interface CustomerData {
  firstName: string;
  lastName: string | null;
  email: string | null;
  phoneCode: string | null;
  phone: string | null;
}

export class CreateBookingData {
  constructor(
    readonly branchId: number,
    readonly unitId: number,
    readonly activityId: number,
    readonly startsAt: Date,
    readonly customer: CustomerData,
    readonly note: string | null = null,
  ) {}

  static from(
    branchId: number,
    unitId: number,
    activityId: number,
    startsAt: Date | string,
    customer: CustomerData,
    note: string | null = null,
  ): CreateBookingData {
    const parsed = startsAt instanceof Date ? startsAt : new Date(startsAt.replace(' ', 'T'));

    return new CreateBookingData(branchId, unitId, activityId, parsed, customer, note);
  }
}
