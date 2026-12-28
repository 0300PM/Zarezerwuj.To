from datetime import datetime, timedelta, timezone
from typing import Optional

import hashlib
import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.deps import get_current_user
from app.core.exceptions import ConflictError, UnauthorizedError, ValidationError
from app.core.security import (
    ACCESS,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    verify_password,
)
from app.db.session import get_db
from app.models.user import RefreshToken, User, UserRole
from app.schemas.auth import (
    AuthResponse,
    GoogleLoginRequest,
    LoginRequest,
    PasswordChange,
    RefreshRequest,
    RegisterRequest,
    TokenPair,
    UserOut,
    UserUpdate,
)
from app.schemas.common import Message

router = APIRouter(prefix="/auth", tags=["auth"])


def _hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


async def issue_tokens(db: AsyncSession, user: User) -> TokenPair:
    access = create_access_token(str(user.id), user.role.value)
    refresh = create_refresh_token(str(user.id))
    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=_hash_token(refresh),
            expires_at=datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        )
    )
    await db.commit()
    return TokenPair(
        access_token=access,
        refresh_token=refresh,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    if not payload.accept_terms:
        raise ValidationError("Musisz zaakceptować regulamin i politykę prywatności.")
    email = payload.email.lower()
    exists = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if exists:
        raise ConflictError("Konto z tym adresem e-mail już istnieje.")

    role = payload.role if payload.role in (UserRole.CLIENT, UserRole.BARBER) else UserRole.CLIENT
    user = User(
        email=email,
        hashed_password=hash_password(payload.password),
        full_name=payload.full_name,
        phone=payload.phone,
        role=role,
        marketing_consent=payload.marketing_consent,
        terms_accepted_at=datetime.now(timezone.utc),
        email_verified=False,
    )
    db.add(user)
    await db.flush()

    if role == UserRole.BARBER and payload.salon_name:
        from app.models.salon import Salon, SalonType
        from app.services.salon_service import slugify

        base = slugify(payload.salon_name)
        slug = base
        i = 1
        while (await db.execute(select(Salon).where(Salon.slug == slug))).scalar_one_or_none():
            i += 1
            slug = f"{base}-{i}"
        salon = Salon(
            owner_id=user.id,
            name=payload.salon_name,
            slug=slug,
            type=SalonType.BARBER,
            street="Do uzupełnienia",
            postal_code="00-000",
            city=(payload.city or "Do uzupełnienia"),
        )
        db.add(salon)
        await db.flush()
        user.salon_id = salon.id

    tokens = await issue_tokens(db, user)
    return AuthResponse(user=UserOut.model_validate(user), tokens=tokens)


@router.post("/login", response_model=AuthResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    email = payload.email.lower()
    user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if not user or not user.hashed_password or not verify_password(payload.password, user.hashed_password):
        raise UnauthorizedError("Nieprawidłowy e-mail lub hasło.")
    if user.is_blocked:
        raise UnauthorizedError("Konto zostało zablokowane.")
    user.last_login_at = datetime.now(timezone.utc)
    tokens = await issue_tokens(db, user)
    return AuthResponse(user=UserOut.model_validate(user), tokens=tokens)


@router.post("/google", response_model=AuthResponse)
async def google_login(payload: GoogleLoginRequest, db: AsyncSession = Depends(get_db)):
    """Logowanie przez Google (weryfikacja id_token)."""
    if not settings.GOOGLE_CLIENT_ID:
        raise ValidationError("Logowanie przez Google nie jest skonfigurowane (brak GOOGLE_CLIENT_ID).")
    import httpx

    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get("https://oauth2.googleapis.com/tokeninfo", params={"id_token": payload.id_token})
    if resp.status_code != 200:
        raise UnauthorizedError("Nieprawidłowy token Google.")
    info = resp.json()
    if info.get("aud") != settings.GOOGLE_CLIENT_ID:
        raise UnauthorizedError("Token Google nie należy do tej aplikacji.")
    email = info.get("email", "").lower()
    if not email:
        raise UnauthorizedError("Token Google nie zawiera adresu e-mail.")

    user = (await db.execute(select(User).where(User.email == email))).scalar_one_or_none()
    if not user:
        user = User(
            email=email,
            full_name=info.get("name") or email.split("@")[0],
            google_id=info.get("sub"),
            avatar_url=info.get("picture"),
            email_verified=True,
            role=UserRole.CLIENT,
        )
        db.add(user)
        await db.flush()
    else:
        user.google_id = user.google_id or info.get("sub")
        user.email_verified = True
    tokens = await issue_tokens(db, user)
    return AuthResponse(user=UserOut.model_validate(user), tokens=tokens)


@router.post("/refresh", response_model=TokenPair)
async def refresh(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    try:
        decoded = decode_token(payload.refresh_token, "refresh")
    except ValueError:
        raise UnauthorizedError("Refresh token jest nieprawidłowy lub wygasł.")
    token_hash = _hash_token(payload.refresh_token)
    stored = (await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))).scalar_one_or_none()
    if not stored or stored.revoked:
        raise UnauthorizedError("Sesja wygasła. Zaloguj się ponownie.")
    user = await db.get(User, decoded["sub"])
    if not user or user.is_blocked:
        raise UnauthorizedError("Konto nie jest dostępne.")
    stored.revoked = True
    return await issue_tokens(db, user)


@router.post("/logout", response_model=Message)
async def logout(payload: RefreshRequest, db: AsyncSession = Depends(get_db)):
    token_hash = _hash_token(payload.refresh_token)
    stored = (await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))).scalar_one_or_none()
    if stored:
        stored.revoked = True
        await db.commit()
    return Message(detail="Wylogowano.")


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)):
    return UserOut.model_validate(user)


@router.patch("/me", response_model=UserOut)
async def update_me(payload: UserUpdate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    await db.commit()
    await db.refresh(user)
    return UserOut.model_validate(user)


@router.post("/change-password", response_model=Message)
async def change_password(payload: PasswordChange, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if not user.hashed_password or not verify_password(payload.current_password, user.hashed_password):
        raise UnauthorizedError("Obecne hasło jest nieprawidłowe.")
    user.hashed_password = hash_password(payload.new_password)
    await db.commit()
    return Message(detail="Hasło zostało zmienione.")


@router.delete("/me", response_model=Message)
async def delete_me(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """RODO: prawo do usunięcia konta (anonimizacja danych)."""
    user.email = f"deleted-{user.id}@deleted.local"
    user.full_name = "Konto usunięte"
    user.phone = None
    user.hashed_password = None
    user.is_active = False
    user.deleted_at = datetime.now(timezone.utc)
    await db.commit()
    return Message(detail="Konto zostało usunięte.")
