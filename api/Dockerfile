# CPU image for the API. Build from the repository root:
#   docker build -f api/Dockerfile -t cattle-api .
#   docker run -p 7860:7860 cattle-api
# The container listens on $PORT (hosting services may set it), or 7860 when PORT is unset.
# User id 1000 also matches Hugging Face Docker Spaces.

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

RUN apt-get update \
    && apt-get install -y --no-install-recommends libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -m -u 1000 user

WORKDIR /app
COPY ml/requirements.txt ml/requirements.txt
COPY api/requirements.txt api/requirements.txt
RUN pip install --upgrade pip && pip install -r api/requirements.txt

COPY ml/gopalan_ml ml/gopalan_ml
COPY api/app api/app
# The breed model is downloaded into api/models below, as the unprivileged user.
RUN mkdir -p api/models && chown user:user api/models

USER user
ENV HOME=/home/user \
    TORCH_HOME=/home/user/.cache/torch \
    PYTHONPATH=/app/ml:/app/api
WORKDIR /app/api

# Download the Mask R-CNN weights at build time so the first request is fast.
RUN python -c "from torchvision.models.detection import MaskRCNN_ResNet50_FPN_V2_Weights as W; W.DEFAULT.get_state_dict(progress=False)"

# Bake the breed model into the image (public Hugging Face repo), so a new
# instance starts without downloading it. Set BREED_MODEL_REPO="" to skip.
# The revision is an exact commit of the model repo (#128): a new upload to Hugging
# Face never changes the model silently. To use a new model, change it here.
ARG BREED_MODEL_REPO=thearyansingh/cattle-breed-classifier
ARG BREED_MODEL_REVISION=bdd6c428dff0572d3e8b4e265af9279d4532751c
RUN if [ -n "$BREED_MODEL_REPO" ]; then python -c "import sys; from huggingface_hub import hf_hub_download as d; [d(sys.argv[1], f, revision=sys.argv[2], local_dir='models') for f in ('breed_classifier.onnx', 'labels.json')]" "$BREED_MODEL_REPO" "$BREED_MODEL_REVISION"; fi

# What is running, for /version and /health (lineage: commit -> model -> image).
ARG GIT_SHA=unknown
ENV GOPALAN_GIT_SHA=$GIT_SHA     GOPALAN_BREED_MODEL_REPO=$BREED_MODEL_REPO     GOPALAN_BREED_MODEL_REVISION=$BREED_MODEL_REVISION
LABEL model.version=$BREED_MODEL_REVISION org.opencontainers.image.revision=$GIT_SHA

ENV PORT=7860
EXPOSE 7860
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
