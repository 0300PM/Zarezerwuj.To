import { UserEntity } from '../../entities/user.entity';
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserEntity | null => {
    const request = context.switchToHttp().getRequest();

    return request.user ?? null;
  },
);
