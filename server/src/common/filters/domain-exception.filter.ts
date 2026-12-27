import { LocaleService } from '../../modules/locale/locale.service';
import { DomainException, ValidationException } from '../errors/domain.exception';
import { resolveErrorMessageKey } from '../errors/error-messages';
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  constructor(private readonly locales: LocaleService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      return response.status(status).json(typeof payload === 'string' ? { message: payload } : payload);
    }

    if (exception instanceof ValidationException) {
      return response.status(HttpStatus.UNPROCESSABLE_ENTITY).json({
        message: exception.message,
        errors: exception.errors,
      });
    }

    if (exception instanceof DomainException) {
      return response.status(exception.status).json({
        message: this.translate(exception),
      });
    }

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ message: 'Unexpected error.' });
  }

  private translate(exception: DomainException): string {
    const locale = this.locales.currentLocale();
    const key = resolveErrorMessageKey(exception);
    const translated = this.locales.translate(locale, key);

    return translated === key && !key.includes('.') ? key : translated;
  }
}
