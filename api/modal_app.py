"""Run the API on Modal (https://modal.com), reusing the Docker image that
GitHub Actions publishes to ghcr.io (.github/workflows/api-image.yml).

Deploy from the repository root (needs `pip install modal` and `modal token new` once):

    modal deploy api/modal_app.py                       # image tag "latest"
    API_IMAGE_TAG=pr-55 modal deploy api/modal_app.py   # test a pull request's image

Only public settings are sent: the Supabase URL and *publishable* key (read from
api/.env if not set in the environment) and the allowed website origins.
"""

from __future__ import annotations

import os
from pathlib import Path

import modal

IMAGE = os.environ.get("API_IMAGE") or (
    "ghcr.io/aryansinghh07/cattle-analysis-api:" + os.environ.get("API_IMAGE_TAG", "latest"))


def _env_value(name: str) -> str | None:
    """From the environment, else from api/.env (only read on the deploying PC)."""
    if os.environ.get(name):
        return os.environ[name]
    env_file = Path(__file__).with_name(".env")
    if env_file.is_file():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith(f"{name}="):
                return line.split("=", 1)[1].strip().strip('"')
    return None


def _public_env() -> dict[str, str]:
    if not modal.is_local():  # inside the container the values are already set
        return {}
    url = _env_value("GOPALAN_SUPABASE_URL")
    key = _env_value("GOPALAN_SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        raise SystemExit("Supabase URL / publishable key not found (GOPALAN_SUPABASE_URL, GOPALAN_SUPABASE_PUBLISHABLE_KEY)")
    if key.startswith("sb_secret_") or "service_role" in key:
        raise SystemExit("Refusing to deploy: that is a secret key. Use the publishable key.")
    origins = os.environ.get("ALLOWED_ORIGINS", '["http://localhost:3000","https://gopalanai.netlify.app"]')
    return {
        "GOPALAN_SUPABASE_URL": url,
        "GOPALAN_SUPABASE_PUBLISHABLE_KEY": key,
        "GOPALAN_ALLOWED_ORIGINS": origins,
    }


image = modal.Image.from_registry(IMAGE).env({
    # The image's own settings, made explicit (paths are absolute so the working directory doesn't matter).
    "PYTHONPATH": "/app/ml:/app/api",
    "TORCH_HOME": "/home/user/.cache/torch",
    "GOPALAN_BREED_MODEL_PATH": "/app/api/models/breed_classifier.onnx",
    "GOPALAN_BREED_LABELS_PATH": "/app/api/models/labels.json",
    **_public_env(),
})

app = modal.App("cattle-analysis-api")


@app.function(
    image=image,
    cpu=4.0,              # per analysis: 1 CPU about 12 s, 2 CPUs about 7.5 s
    memory=2048,          # an analysis peaks at about 0.9 GB
    timeout=120,
    min_containers=0,     # nothing runs (or costs) while idle
    max_containers=1,     # one container, so /recompute finds the photo /analyze cached
    scaledown_window=120, # stay warm 2 minutes after the last request (idle time uses credit)
)
@modal.concurrent(max_inputs=2)
@modal.asgi_app()
def api():
    import sys

    os.chdir("/app/api")
    for path in ("/app/ml", "/app/api"):
        if path not in sys.path:
            sys.path.insert(0, path)
    from app.main import app as fastapi_app

    return fastapi_app
