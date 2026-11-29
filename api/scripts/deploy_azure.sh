#!/usr/bin/env bash
# Deploy (or update) the API on Azure Container Apps, using the public image
# that GitHub Actions publishes to ghcr.io (.github/workflows/api-image.yml).
#
# Run from the repository root (Git Bash on Windows is fine):
#   bash api/scripts/deploy_azure.sh                 # image tag "latest"
#   IMAGE_TAG=pr-55 bash api/scripts/deploy_azure.sh # test a pull request's image
#
# Needs: the Azure CLI, signed in (`az login`) to a subscription such as
# "Azure for Students". See "Hosting on Azure Container Apps" in api/README.md.
#
# Only public settings are sent: the Supabase URL and *publishable* key (read
# from api/.env if not set in the environment). No secrets are needed.
set -euo pipefail

LOCATION="${AZURE_LOCATION:-centralindia}"
GROUP="${AZURE_GROUP:-cattle-api-rg}"
ENVIRONMENT="${AZURE_ENVIRONMENT:-cattle-api-env}"
APP="${AZURE_APP:-cattle-analysis-api}"
OWNER="$(git remote get-url origin | sed -E 's#.*github.com[:/]([^/]+)/.*#\1#' | tr '[:upper:]' '[:lower:]')"
IMAGE="${IMAGE:-ghcr.io/${OWNER}/cattle-analysis-api:${IMAGE_TAG:-latest}}"
ORIGINS="${ALLOWED_ORIGINS:-[\"http://localhost:3000\",\"https://gopalanai.netlify.app\"]}"

# Supabase public settings: from the environment, else from api/.env
env_value() { grep -E "^$1=" api/.env 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r"'; }
SUPABASE_URL="${GOPALAN_SUPABASE_URL:-$(env_value GOPALAN_SUPABASE_URL)}"
SUPABASE_KEY="${GOPALAN_SUPABASE_PUBLISHABLE_KEY:-$(env_value GOPALAN_SUPABASE_PUBLISHABLE_KEY)}"
: "${SUPABASE_URL:?Supabase URL not found (GOPALAN_SUPABASE_URL)}"
: "${SUPABASE_KEY:?Supabase publishable key not found (GOPALAN_SUPABASE_PUBLISHABLE_KEY)}"
case "$SUPABASE_KEY" in
  sb_secret_*|*service_role*) echo "Refusing to deploy: that is a secret key. Use the publishable key." >&2; exit 1 ;;
esac

ENV_VARS=(
  "GOPALAN_SUPABASE_URL=${SUPABASE_URL}"
  "GOPALAN_SUPABASE_PUBLISHABLE_KEY=${SUPABASE_KEY}"
  "GOPALAN_ALLOWED_ORIGINS=${ORIGINS}"
  "PORT=7860"
)

echo "==> Subscription: $(az account show --query name -o tsv)"
echo "==> Image $IMAGE -> app $APP ($GROUP, $LOCATION)"

az extension add --name containerapp --upgrade --only-show-errors -y
az provider register --namespace Microsoft.App --wait --only-show-errors
az provider register --namespace Microsoft.OperationalInsights --wait --only-show-errors

az group create --name "$GROUP" --location "$LOCATION" --only-show-errors -o none

if ! az containerapp env show --name "$ENVIRONMENT" --resource-group "$GROUP" -o none 2>/dev/null; then
  echo "==> Creating Container Apps environment (a few minutes, first time only)"
  # No log workspace: keeps the bill at zero. Use `az containerapp logs show` for live logs.
  az containerapp env create --name "$ENVIRONMENT" --resource-group "$GROUP" --location "$LOCATION" \
    --logs-destination none --only-show-errors -o none
fi

if az containerapp show --name "$APP" --resource-group "$GROUP" -o none 2>/dev/null; then
  echo "==> Updating the app"
  az containerapp update --name "$APP" --resource-group "$GROUP" --image "$IMAGE" \
    --set-env-vars "${ENV_VARS[@]}" --only-show-errors -o none
else
  echo "==> Creating the app"
  # 1 vCPU / 2 GiB (an analysis peaks at about 0.9 GB); 0-2 replicas so it costs
  # nothing while idle; at most 2 requests at a time per replica.
  az containerapp create --name "$APP" --resource-group "$GROUP" --environment "$ENVIRONMENT" \
    --image "$IMAGE" --target-port 7860 --ingress external \
    --cpu 1 --memory 2Gi --min-replicas 0 --max-replicas 2 \
    --scale-rule-name http --scale-rule-type http --scale-rule-http-concurrency 2 \
    --env-vars "${ENV_VARS[@]}" --only-show-errors -o none
fi

# /recompute uses the photo that /analyze cached on the same replica.
az containerapp ingress sticky-sessions set --name "$APP" --resource-group "$GROUP" --affinity sticky \
  --only-show-errors -o none

URL="https://$(az containerapp show --name "$APP" --resource-group "$GROUP" --query properties.configuration.ingress.fqdn -o tsv)"
echo "==> Deployed: $URL"
echo "==> Health (the first call after idle starts a replica and can take a minute or two):"
curl -s --max-time 300 "$URL/health" && echo
