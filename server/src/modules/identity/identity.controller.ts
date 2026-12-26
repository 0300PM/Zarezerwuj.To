import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import { UserEntity } from '../../entities/user.entity';
import { IdentityPayload, IdentityService } from './identity.service';

@Controller('api/identity')
@UseGuards(AuthGuard)
export class IdentityController {
  constructor(private readonly service: IdentityService) {}

  @Get()
  page(@CurrentUser() user: UserEntity) {
    return this.service.page(user, user.identitySettings?.default_language_code ?? 'en-US');
  }

  @Patch()
  async update(@CurrentUser() user: UserEntity, @Body() body: IdentityPayload) {
    const identity = await this.service.update(user, body);

    return { message: 'identity.messages.updated', identity: this.service.serialize(identity) };
  }

  @Post('schedule-deletion')
  scheduleDeletion(@CurrentUser() user: UserEntity) {
    return this.service.scheduleDeletion(user).then(() => ({ message: 'identity.messages.deletion_scheduled' }));
  }

  @Post('cancel-deletion')
  cancelDeletion(@CurrentUser() user: UserEntity) {
    return this.service.cancelDeletion(user).then(() => ({ message: 'identity.messages.deletion_cancelled' }));
  }
}
