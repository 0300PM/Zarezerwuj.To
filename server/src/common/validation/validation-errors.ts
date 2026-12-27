import { ValidationError } from 'class-validator';

export interface FieldError {
  field: string;
  key: string;
}

export function flattenValidationErrors(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = Object.keys(error.constraints ?? {}).map((key) => ({ field, key }));
    const nested = error.children?.length ? flattenValidationErrors(error.children, field) : [];

    return [...own, ...nested];
  });
}
