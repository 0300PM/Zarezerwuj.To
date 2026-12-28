from typing import Optional

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import ACCESS, decode_token
from app.db.session import get_db
from app.models.user import User, UserRole

bearer = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
    db: AsyncSession = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise UnauthorizedError("Brak tokenu autoryzacyjnego.")
    try:
        payload = decode_token(credentials.credentials, ACCESS)
    except ValueError:
        raise UnauthorizedError("Token jest nieprawidłowy lub wygasł.")
    user_id = payload.get("sub")
    if not user_id:
        raise UnauthorizedError("Token nie zawiera identyfikatora użytkownika.")
    user = await db.get(User, user_id)
    if user is None:
        raise UnauthorizedError("Użytkownik nie istnieje.")
    if user.is_blocked:
        raise ForbiddenError("Konto zostało zablokowane.")
    return user


def require_roles(*roles: UserRole):
    async def _dep(user: User = Depends(get_current_user)) -> User:
        if user.role not in roles and user.role != UserRole.ADMIN:
            raise ForbiddenError("Brak uprawnień do wykonania tej operacji.")
        return user

    return _dep


async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer),
    db: AsyncSession = Depends(get_db),
) -> Optional[User]:
    if credentials is None or not credentials.credentials:
        return None
    try:
        payload = decode_token(credentials.credentials, ACCESS)
    except ValueError:
        return None
    user = await db.get(User, payload.get("sub"))
    if user is None or user.is_blocked:
        return None
    return user


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"
