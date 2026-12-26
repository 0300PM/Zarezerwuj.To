import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { resolveErrorMessage } from '../errors/error-messages';
import { DomainException } from '../errors/domain.exception';

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const payload = exception.getResponse();

      return response.status(status).json(typeof payload === 'string' ? { message: payload } : payload);
    }

    if (exception instanceof DomainException) {
      return response.status(HttpStatus.UNPROCESSABLE_ENTITY).json({
        message: resolveErrorMessage(exception),
      });
    }

    const message = exception instanceof Error ? exception.message : 'Unexpected error.';

    return response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ message });
  }
}
