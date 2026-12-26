import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { SessionService } from '../../modules/auth/session.service';

@Injectable()
export class GuestGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = request.cookies?.[this.sessions.issueCookieName()];
    const user = await this.sessions.resolveUser(token);

    if (user) {
      request.user = user;
    }

    return true;
  }
}
