import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import { UserEntity } from '../../entities/user.entity';
import { AuthService } from './auth.service';
import { SessionService } from './session.service';
import { Controller, Get, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';

const PROFILE_SCOPES = ['openid', 'profile', 'email'];

@Controller('api/auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
    private readonly config: ConfigService,
  ) {}

  @Get('google/redirect')
  redirect(@Res() response: Response) {
    const url = this.auth.buildAuthUrl(this.config.get<string>('google.redirectUri') as string, PROFILE_SCOPES);

    return response.redirect(url);
  }

  @Get('google/callback')
  async callback(@Query('code') code: string, @Res() response: Response) {
    const profile = await this.auth.exchangeCode(this.config.get<string>('google.redirectUri') as string, code);
    const user = await this.auth.resolveOAuthUser(profile);

    response.cookie(this.sessions.issueCookieName(), this.sessions.createToken(user.id, true), {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: this.sessions.cookieMaxAge(true) * 1000,
    });

    return response.redirect(this.config.get<string>('frontendUrl') as string);
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie(this.sessions.issueCookieName(), { path: '/' });

    return { message: 'auth.messages.logged_out' };
  }

  @Get('me')
  async me(@CurrentUser() user: UserEntity | null) {
    return { data: user ? this.serialize(user) : null };
  }

  serialize(user: UserEntity) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      identity: user.identitySettings
        ? {
            mode: user.identitySettings.mode,
            brand_name: user.identitySettings.brand_name,
            slug: user.identitySettings.slug,
            default_language_code: user.identitySettings.default_language_code,
            default_currency_code: user.identitySettings.default_currency_code,
            default_country_code: user.identitySettings.default_country_code,
            is_public: user.identitySettings.is_public,
          }
        : null,
    };
  }
}
