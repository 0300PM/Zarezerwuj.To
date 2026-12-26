import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class BookingModeGuard implements CanActivate {
  static forMode(expectedMode: 'services' | 'properties') {
    return {
      provide: `BOOKING_MODE_GUARD_${expectedMode}`,
      useFactory: () => new BookingModeGuard(expectedMode),
    };
  }

  constructor(private readonly expectedMode: 'services' | 'properties') {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const mode = request.user?.identitySettings?.mode;

    if (mode !== this.expectedMode) {
      throw new ForbiddenException('Booking mode mismatch.');
    }

    return true;
  }
}
