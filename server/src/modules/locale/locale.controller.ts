import { LocaleUpdatePayloadDto } from './dto/locale.dto';
import { LOCALE_COOKIE, LocaleService } from './locale.service';
import { Body, Controller, Get, Post, Res } from '@nestjs/common';
import { Response } from 'express';

const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

@Controller('api/locale')
export class LocaleController {
  constructor(private readonly locales: LocaleService) {}

  @Get('supported')
  supported() {
    return { data: this.locales.supportedLocales() };
  }

  @Post()
  update(@Body() body: LocaleUpdatePayloadDto, @Res({ passthrough: true }) response: Response) {
    const locale = this.locales.isSupported(body?.locale) ? body.locale : null;

    if (locale) {
      response.cookie(LOCALE_COOKIE, locale, {
        path: '/',
        sameSite: 'lax',
        maxAge: LOCALE_COOKIE_MAX_AGE_SECONDS * 1000,
      });
    }

    return { data: locale };
  }
}
