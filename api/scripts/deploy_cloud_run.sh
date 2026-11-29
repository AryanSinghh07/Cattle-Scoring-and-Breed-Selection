#!/usr/bin/env bash
# Build the API image with Cloud Build and deploy it to Google Cloud Run.
#
# Run from the repository root (Git Bash on Windows is fine):
#   GCP_PROJECT=<your-project-id> bash api/scripts/deploy_cloud_run.sh
#
# Needs: the gcloud CLI, signed in (`gcloud auth login`), and a project with
# billing enabled. See "Hosting on Google Cloud Run" in api/README.md.
#
# Only public settings are sent: the Supabase URL and *publishable* key (read
# from api/.env if not set in the environment). No secrets are needed.
set -euo pipefail

PROJECT="${GCP_PROJECT:?Set GCP_PROJECT to your Google Cloud project id}"
REGION="${GCP_REGION:-asia-south1}"            # Mumbai
SERVICE="${CLOUD_RUN_SERVICE:-cattle-analysis-api}"
REPO="${ARTIFACT_REPO:-cattle-api}"
ORIGINS="${ALLOWED_ORIGINS:-[\"http://localhost:3000\",\"https://gopalanai.netlify.app\"]}"
TAG="$(git rev-parse --short HEAD)"
IMAGE="${REGION}-docker.pkg.dev/${PROJECT}/${REPO}/api:${TAG}"

# Supabase public settings: from the environment, else from api/.env
env_value() { grep -E "^$1=" api/.env 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r"'; }
SUPABASE_URL="${GOPALAN_SUPABASE_URL:-$(env_value GOPALAN_SUPABASE_URL)}"
SUPABASE_KEY="${GOPALAN_SUPABASE_PUBLISHABLE_KEY:-$(env_value GOPALAN_SUPABASE_PUBLISHABLE_KEY)}"
: "${SUPABASE_URL:?Supabase URL not found (GOPALAN_SUPABASE_URL)}"
: "${SUPABASE_KEY:?Supabase publishable key not found (GOPALAN_SUPABASE_PUBLISHABLE_KEY)}"
case "$SUPABASE_KEY" in
  sb_secret_*|*service_role*) echo "Refusing to deploy: that is a secret key. Use the publishable key." >&2; exit 1 ;;
esac

echo "==> Project $PROJECT, region $REGION, service $SERVICE"
gcloud config set project "$PROJECT" >/dev/null

echo "==> Enabling the APIs (first time only takes a minute)"
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com

if ! gcloud artifacts repositories describe "$REPO" --location "$REGION" >/dev/null 2>&1; then
  echo "==> Creating Artifact Registry repository $REPO"
  gcloud artifacts repositories create "$REPO" --repository-format docker --location "$REGION" \
    --description "API images"
fi

echo "==> Building $IMAGE (about 10 minutes the first time)"
gcloud builds submit --config api/cloudbuild.yaml --substitutions "_IMAGE=$IMAGE" .

echo "==> Deploying to Cloud Run"
# ^@^ makes '@' the separator, because the origins list contains commas.
gcloud run deploy "$SERVICE" \
  --image "$IMAGE" \
  --region "$REGION" \
  --allow-unauthenticated \
  --port 8080 \
  --memory 2Gi \
  --cpu 2 \
  --cpu-boost \
  --concurrency 2 \
  --min-instances 0 \
  --max-instances 2 \
  --timeout 120 \
  --session-affinity \
  --set-env-vars "^@^GOPALAN_SUPABASE_URL=${SUPABASE_URL}@GOPALAN_SUPABASE_PUBLISHABLE_KEY=${SUPABASE_KEY}@GOPALAN_ALLOWED_ORIGINS=${ORIGINS}"

URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --format 'value(status.url)')"
echo "==> Deployed: $URL"
echo "==> Health:"
curl -s --max-time 120 "$URL/health" && echo
