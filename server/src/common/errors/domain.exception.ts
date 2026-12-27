export class DomainException extends Error {
  readonly status: number;

  constructor(message: string, status = 422) {
    super(message);
    this.name = 'DomainException';
    this.status = status;
  }
}

export class NotFoundException extends DomainException {
  constructor(message = 'Resource not found.') {
    super(message, 404);
    this.name = 'NotFoundException';
  }
}

export class ValidationException extends DomainException {
  readonly errors: Record<string, string[]>;

  constructor(message: string, errors: Record<string, string[]> = {}) {
    super(message, 422);
    this.name = 'ValidationException';
    this.errors = errors;
  }
}

export class ForbiddenException extends DomainException {
  constructor(message = 'Forbidden.') {
    super(message, 403);
    this.name = 'ForbiddenException';
  }
}

export class ConflictException extends DomainException {
  constructor(message: string) {
    super(message, 409);
    this.name = 'ConflictException';
  }
}
