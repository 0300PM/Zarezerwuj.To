import { LOCALE_COOKIE, LOCALE_HEADER, LocaleService } from '../../modules/locale/locale.service';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

@Injectable()
export class LocaleMiddleware implements NestMiddleware {
  constructor(private readonly locales: LocaleService) {}

  use(request: Request, _response: Response, next: NextFunction): void {
    const headerLocale = request.headers[LOCALE_HEADER];
    const cookieLocale = request.cookies?.[LOCALE_COOKIE] as string | undefined;
    const acceptLocale = request.headers['accept-language'];
    const candidate =
      (typeof headerLocale === 'string' ? headerLocale : undefined) ??
      cookieLocale ??
      (typeof acceptLocale === 'string' ? acceptLocale.split(',')[0] : undefined);

    this.locales.runWithLocale(candidate, () => next());
  }
}
