import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

type BookingMode = 'services' | 'properties';

@Injectable()
export class ServiceModeGuard implements CanActivate {
  static forMode(mode: BookingMode): new () => CanActivate {
    return createServiceModeGuard(mode);
  }

  constructor(private readonly expectedMode: BookingMode) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const mode = request.user?.identitySettings?.mode;

    if (mode && mode !== this.expectedMode) {
      throw new ForbiddenException('Booking mode mismatch.');
    }

    return true;
  }
}

function createServiceModeGuard(mode: BookingMode): new () => CanActivate {
  @Injectable()
  class ConfiguredServiceModeGuard extends ServiceModeGuard {
    constructor() {
      super(mode);
    }
  }

  return ConfiguredServiceModeGuard;
}
