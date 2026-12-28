import logging
import os
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1 import api_router
from app.core.config import settings
from app.core.exceptions import AppError

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("zarezerwuj")

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="REST API platformy rezerwacji wizyt dla fryzjerów i barberów.",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = request.headers.get("x-request-id", str(uuid.uuid4()))
    start = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Process-Time"] = f"{(time.perf_counter() - start) * 1000:.1f}ms"
    return response


@app.exception_handler(AppError)
async def app_error_handler(request: Request, exc: AppError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "code": exc.code, **exc.extra},
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    errors = []
    for e in exc.errors():
        errors.append({"field": ".".join(str(x) for x in e.get("loc", [])), "message": e.get("msg", ""), "type": e.get("type", "")})
    return JSONResponse(status_code=422, content={"detail": "Dane formularza są nieprawidłowe.", "code": "validation_error", "errors": errors})


@app.exception_handler(StarletteHTTPException)
async def http_error_handler(request: Request, exc: StarletteHTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": str(exc.detail), "code": "http_error"})


@app.exception_handler(Exception)
async def unhandled_error_handler(request: Request, exc: Exception):
    logger.exception("Nieobsłużony błąd: %s", exc)
    return JSONResponse(status_code=500, content={"detail": "Wystąpił nieoczekiwany błąd serwera.", "code": "internal_error"})


@app.get("/health", tags=["system"])
async def health():
    return {"status": "ok", "service": settings.APP_NAME}


@app.get("/", tags=["system"])
async def root():
    return {"name": settings.APP_NAME, "docs": "/docs", "api": settings.API_V1_PREFIX}


@app.on_event("startup")
async def on_startup():
    if settings.ENVIRONMENT == "development" and settings.is_sqlite:
        from app.db.init_db import create_all

        await create_all()


# Obsługa plików (upload zdjęć)
from fastapi.staticfiles import StaticFiles  # noqa: E402

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Router API montowany na końcu, po middleware i plikach statycznych
app.include_router(api_router, prefix=settings.API_V1_PREFIX)
