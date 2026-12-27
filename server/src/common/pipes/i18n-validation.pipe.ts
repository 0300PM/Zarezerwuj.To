import { LocaleService } from '../../modules/locale/locale.service';
import { ValidationException } from '../errors/domain.exception';
import { flattenValidationErrors } from '../validation/validation-errors';
import { Injectable, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';

@Injectable()
export class I18nValidationPipe extends ValidationPipe {
  constructor(private readonly locales: LocaleService) {
    super({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
      stopAtFirstError: false,
      validationError: { target: false, value: false },
      exceptionFactory: (errors: ValidationError[]) => {
        const flattened = flattenValidationErrors(errors);
        const locale = locales.currentLocale();
        const fieldErrors: Record<string, string[]> = {};

        for (const entry of flattened) {
          const message = locales.translate(locale, entry.key);

          fieldErrors[entry.field] = [...(fieldErrors[entry.field] ?? []), message];
        }

        const first = flattened[0];
        const message = first ? locales.translate(locale, first.key) : 'Validation failed.';

        return new ValidationException(message, fieldErrors);
      },
    });
  }
}
