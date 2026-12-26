export class DomainException extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainException';
  }
}

export class NotFoundException extends DomainException {
  constructor(message = 'Resource not found.') {
    super(message);
    this.name = 'NotFoundException';
  }
}

export class ValidationException extends DomainException {
  readonly errors: Record<string, string[]>;

  constructor(message: string, errors: Record<string, string[]> = {}) {
    super(message);
    this.name = 'ValidationException';
    this.errors = errors;
  }
}

export class ForbiddenException extends DomainException {
  constructor(message = 'Forbidden.') {
    super(message);
    this.name = 'ForbiddenException';
  }
}
