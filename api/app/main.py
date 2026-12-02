"""FastAPI application.

Run locally (from the ``api`` folder)::

    uvicorn app.main:app --reload --port 8000

Then open http://localhost:8000/docs
"""

from __future__ import annotations

import logging
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import __version__
from .analysis import router as analysis_router
from .cache import PhotoCache
from .config import Settings, get_settings
from .images import ImageError
from .models import ModelRegistry, load_registry
from .ration.router import router as ration_router
from .records import router as records_router
from .review import router as review_router
from .supabase import Supabase

log = logging.getLogger("gopalan.api")


def create_app(settings: Settings | None = None, registry: ModelRegistry | None = None,
               supabase: Supabase | None = None) -> FastAPI:
    """Build the app. Tests pass a ``registry`` with stand-in models and a fake ``supabase``."""
    settings = settings or get_settings()
    if supabase is None and settings.supabase_url and settings.supabase_publishable_key:
        supabase = Supabase(settings.supabase_url, settings.supabase_publishable_key)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if registry is not None:
            app.state.registry = registry
        elif settings.load_models:
            t0 = time.time()
            app.state.registry = load_registry(
                settings.detection_threshold, settings.breed_model_path, settings.breed_labels_path,
                settings.breed_model_repo, settings.breed_model_revision,
            )
            log.info("Models loaded in %.1fs", time.time() - t0)
        else:
            app.state.registry = ModelRegistry(errors={"detector": "Model loading disabled", "breed": "Model loading disabled"})
        yield

    app = FastAPI(
        title="Gopalan AI API",
        version=__version__,
        description="Cattle and buffalo analysis: body points, measurements, body condition score (beta) and breed.",
        lifespan=lifespan,
    )
    app.state.settings = settings
    app.state.supabase = supabase
    app.state.photo_cache = PhotoCache(
        settings.cache_ttl_minutes * 60, settings.cache_max_entries, settings.cache_max_side
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_origin_regex=settings.allowed_origin_regex or None,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )

    @app.exception_handler(ImageError)
    async def image_error(_: Request, exc: ImageError):
        return JSONResponse(status_code=exc.status, content={"error": "invalid_image", "message": str(exc)})

    @app.exception_handler(HTTPException)
    async def http_error(_: Request, exc: HTTPException):
        # Same shape as other errors: {"error": ..., "message": ...}
        content = exc.detail if isinstance(exc.detail, dict) else {"error": "http_error", "message": str(exc.detail)}
        return JSONResponse(status_code=exc.status_code, content=content, headers=getattr(exc, "headers", None))

    app.include_router(analysis_router)
    app.include_router(records_router)
    app.include_router(review_router)
    app.include_router(ration_router)

    def build_info() -> dict:
        """Exactly which code and models are running (#128)."""
        s = settings
        return {
            "version": __version__,
            "git_sha": s.git_sha,
            "detector": "maskrcnn_resnet50_fpn_v2 (torchvision, COCO weights)",
            "breed_model": {"repo": s.breed_model_repo, "revision": s.breed_model_revision},
        }

    @app.get("/health", tags=["system"])
    async def health(request: Request):
        reg: ModelRegistry = request.app.state.registry
        status = "ok" if reg.ready and reg.breed is not None else "degraded" if reg.ready else "unavailable"
        return {"status": status, "version": __version__, "models": reg.health(), "build": build_info()}

    @app.get("/version", tags=["system"])
    async def version():
        return build_info()

    return app


app = create_app()
