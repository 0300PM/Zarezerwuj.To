from typing import Any, Dict, Optional


class AppError(Exception):
    """Bazowy wyjątek domenowy z kodem HTTP i komunikatem dla klienta."""

    status_code: int = 400
    code: str = "bad_request"

    def __init__(self, detail: str | None = None, *, status_code: int | None = None, code: str | None = None,
                 extra: Optional[Dict[str, Any]] = None) -> None:
        super().__init__(detail or self.code)
        self.detail = detail or self.code
        if status_code is not None:
            self.status_code = status_code
        if code is not None:
            self.code = code
        self.extra = extra or {}


class NotFoundError(AppError):
    status_code = 404
    code = "not_found"


class ForbiddenError(AppError):
    status_code = 403
    code = "forbidden"


class UnauthorizedError(AppError):
    status_code = 401
    code = "unauthorized"


class ConflictError(AppError):
    status_code = 409
    code = "conflict"


class ValidationError(AppError):
    status_code = 422
    code = "validation_error"


class SlotUnavailableError(ConflictError):
    """Termin jest już zajęty lub poza godzinami pracy – HTTP 409 Conflict."""

    code = "slot_unavailable"

    def __init__(self, detail: str = "Wybrany termin jest już niedostępny.", extra=None):
        super().__init__(detail, extra=extra)
