import { Body, Controller, Get, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import { LocaleService } from './locale.service';

@Controller('api/locale')
export class LocaleController {
  constructor(private readonly locales: LocaleService) {}

  @Get('supported')
  supported() {
    return { data: this.locales.supportedLocales() };
  }

  @Post()
  update(@Body() body: { locale: string }, @Res({ passthrough: true }) response: Response) {
    const locale = this.locales.isSupported(body?.locale) ? body.locale : null;

    if (locale) {
      response.cookie('zarezerwujto_locale', locale, { path: '/', maxAge: 1000 * 60 * 60 * 24 * 365 });
    }

    return { data: locale };
  }
}
