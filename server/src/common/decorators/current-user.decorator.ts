import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { UserEntity } from '../../entities/user.entity';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): UserEntity | null => {
    const request = context.switchToHttp().getRequest();

    return request.user ?? null;
  },
);
