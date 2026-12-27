import { SessionService } from '../../modules/auth/session.service';
import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = request.cookies?.[this.sessions.issueCookieName()];

    const user = await this.sessions.resolveUser(token);

    if (!user) {
      throw new UnauthorizedException('Unauthenticated.');
    }

    request.user = user;

    return true;
  }
}
