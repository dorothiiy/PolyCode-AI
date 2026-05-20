import logging
from contextlib import asynccontextmanager
from typing import Dict

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from models.request_models import ErrorResponse
from routes.generate import router as generate_router
from services.llm_service import LLMServiceError
from utils.config import get_settings

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """
    Lightweight request/response logging.

    Uvicorn access logs cover similar ground; this layer adds consistent
    application-level INFO lines (useful when running behind Gunicorn or
    stripping default access logs).
    """

    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        logger.info("request start method=%s path=%s", request.method, path)
        response = await call_next(request)
        logger.info(
            "request end method=%s path=%s status=%s",
            request.method,
            path,
            response.status_code,
        )
        return response


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    logger.info("Starting %s", settings.app_name)
    yield
    logger.info("Shutting down %s", settings.app_name)


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        description="AI-powered coding solution generator using Google Gemini. Supports 18 languages.",
        version="1.1.0",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url="/redoc",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RequestLoggingMiddleware)

    app.include_router(generate_router)

    @app.get("/", tags=["root"])
    async def root() -> Dict[str, str]:
        """Root endpoint — confirms the API is live."""
        return {
            "message": "Backend Running Successfully",
            "service": settings.app_name,
            "version": "1.1.0",
            "docs": "/docs",
            "health": "/health",
        }

    @app.get("/health", tags=["health"])
    async def health_check() -> Dict[str, str]:
        """Lightweight liveness probe for load balancers and Render health checks."""
        return {"status": "ok"}

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        errors = exc.errors()
        detail = "; ".join(
            f"{'.'.join(str(loc) for loc in err['loc'])}: {err['msg']}"
            for err in errors
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=ErrorResponse(detail=detail, error_code="validation_error").model_dump(),
        )

    @app.exception_handler(LLMServiceError)
    async def llm_service_exception_handler(
        _: Request,
        exc: LLMServiceError,
    ) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=ErrorResponse(
                detail=exc.message,
                error_code=exc.error_code,
            ).model_dump(),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error: %s", exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=ErrorResponse(
                detail="An unexpected error occurred.",
                error_code="internal_error",
            ).model_dump(),
        )

    return app


app = create_app()
