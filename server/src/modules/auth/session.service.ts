import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { UserEntity } from '../../entities/user.entity';

export interface SessionPayload {
  sub: number;
  remember: boolean;
}

@Injectable()
export class SessionService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
  ) {}

  issueCookieName(): string {
    return 'zarezerwujto_session';
  }

  createToken(userId: number, remember: boolean): string {
    return this.jwt.sign({ sub: userId, remember }, { secret: this.config.get<string>('sessionSecret') });
  }

  verifyToken(token: string): SessionPayload | null {
    try {
      return this.jwt.verify<SessionPayload>(token, { secret: this.config.get<string>('sessionSecret') });
    } catch {
      return null;
    }
  }

  async resolveUser(token: string | undefined): Promise<UserEntity | null> {
    if (!token) {
      return null;
    }

    const payload = this.verifyToken(token);

    if (!payload?.sub) {
      return null;
    }

    return this.users.findOne({
      where: { id: payload.sub },
      relations: ['identitySettings', 'regionSettings'],
    });
  }

  cookieMaxAge(remember: boolean): number {
    const minutes = this.config.get<number>('sessionLifetimeMinutes') ?? 120;

    return remember ? 60 * 60 * 24 * 30 : minutes * 60;
  }
}
