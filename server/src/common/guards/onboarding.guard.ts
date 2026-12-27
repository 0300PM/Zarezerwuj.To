import { IntegrationEntity } from '../../entities/integration.entity';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class OnboardingGuard implements CanActivate {
  constructor(
    @InjectRepository(IntegrationEntity) private readonly integrations: Repository<IntegrationEntity>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return true;
    }

    if (!user.hasCompletedIdentity()) {
      throw new ForbiddenException({ code: 'onboarding.identity', redirect: '/identity' });
    }

    const integration = await this.integrations.findOne({
      where: { user_id: user.id, type: 'calendar', is_primary: true, is_active: true },
      relations: ['calendarSettings'],
    });

    if (!integration?.calendarSettings?.selected_calendar_id) {
      throw new ForbiddenException({ code: 'onboarding.calendar', redirect: '/integrations/calendar' });
    }

    return true;
  }
}
