# Gopalan AI — API

HTTP API around the ML tools in [`../ml`](../ml): animal detection and body
points, measurements, body condition score (beta) and breed.

Built with **FastAPI**. Models are loaded once at start-up and shared by all
requests.

## Endpoints

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Status, which models are loaded, and the build (commit + model revision) |
| GET | `/version` | Which commit and which breed-model revision are running (#128) |
| POST | `/analyze` | Photos in → animal, body points, marker, measurements, BCS (beta), breed |
| POST | `/recompute` | Adjusted body points in → new measurements and BCS (no detection) |
| GET | `/docs` | Interactive API documentation |

Saved data (needs sign-in, see below):

| Method | Path | What it does |
|---|---|---|
| POST | `/animals` | Add an animal |
| GET | `/animals` | List my animals |
| GET / PATCH | `/animals/{id}` | Get / update one of my animals |
| GET | `/animals/{id}/analyses` | History of one animal (newest first) |
| POST | `/analyses` | Save an analysis (photos only with consent) |
| GET | `/analyses` | My recent analyses |
| GET | `/analyses/{id}` | One saved analysis, with temporary photo links |

Review (reviewers and admins only):

| Method | Path | What it does |
|---|---|---|
| GET | `/review/queue` | Consented analyses nobody has reviewed yet, least confident first, with photo links and the number waiting |
| GET | `/review/{id}` | One analysis with photos and my existing review |
| PUT | `/review/{id}` | Confirm or correct BCS and/or breed (submitting again updates my review) |
| GET | `/review/export/labels` | Reviewed results as training data (`?format=jsonl` or `csv`) |
| GET | `/ration/feeds` | Feed library (24 feeds) with the source of every value |
| POST | `/ration/needs` | Daily needs of one cow or buffalo (Kearl 1982) |
| POST | `/ration/plan` | Cheapest ration from the farmer's own feeds and prices, the Ca/P a mineral supplement must add, and a check of current feeding. No sign-in needed. Sources and method: [docs/feed-sources.md](../docs/feed-sources.md) |

### Review

The semi-automatic loop: the system suggests BCS and breed, and a reviewer
checks it. Reviewed values become the training labels for the learned BCS
model planned for v3.

- Only users whose `profiles.role` is `reviewer` or `admin` can use these
  endpoints (`403 not_reviewer` otherwise). Roles are set in SQL; see
  [`supabase/README.md`](../supabase/README.md).
- The queue comes from the database function `review_queue()`, so an item
  reviewed by **anyone** leaves the queue for everyone. Analyses without
  photo consent are never shown.
- `PUT /review/{id}` body:

  ```json
  {"decision": "corrected", "bcs_score": 3.25, "breed_slug": "gir", "notes": "ribs less visible than scored"}
  ```

  `confirmed` keeps the model's BCS and breed (they're filled in).
  `corrected` needs a different BCS (1–5, 0.25 steps) and/or breed.
- The export pairs the human label with the model output, plus points,
  measurements and photo storage paths. Reviewers export their own reviews;
  admins export everyone's. Read it in Python with
  `gopalan_ml.review_data.read_review_export(path)`.

### Sign-in and saving

Trying `/analyze` and `/recompute` needs **no account**, and nothing is
stored. To save, the website signs the user in with Supabase and sends their
access token:

```
Authorization: Bearer <Supabase access token>
```

The API makes every database and storage call **with that token**, so the
security rules in [`supabase/`](../supabase) decide what each user can see.
The API only needs the project URL and the **publishable** key. It never
uses the secret/service-role key.

`POST /analyses` is `multipart/form-data`:

| Field | Meaning |
|---|---|
| `data` | JSON: `points`, `scales`, `analysis_id`, `rib_visibility` (as for `/recompute`), plus `animal_id`, `photo_consent`, `breed` (from `/analyze`) |
| `side`, `top`, `back` | Photos. **Stored only when `photo_consent` is true**, re-encoded as JPEG (max 2048 px) so hidden metadata such as GPS location is removed |

- Measurements and BCS are **recomputed on the server** from the points;
  values sent by the app are ignored.
- Photos go to the private `animal-photos` bucket as
  `<user id>/<analysis id>/<view>.jpg`. If saving fails, uploaded photos are
  removed again.
- Someone else's animal or analysis returns `404` (the database hides it).
  Linking an analysis to someone else's animal returns `403`.

### `POST /analyze`

`multipart/form-data`:

| Field | Required | Meaning |
|---|---|---|
| `side` | yes | Side-view photo |
| `top`, `back` | no | Top and back photos (rump/hip comparison) |
| `marker_cm` | no (20) | Printed ArUco marker side length in cm |
| `facing` | no (`auto`) | `auto`, `left` or `right` for the side photo |

```bash
curl -F side=@cow_side.jpg -F marker_cm=20 http://127.0.0.1:8000/analyze
```

Response (shortened):

```json
{
  "analysis_id": "4f0c…",
  "expires_in_seconds": 1800,
  "views": {"side": {"animal": {"label": "cow", "score": 0.99, "box": [..]},
                     "outline": [[x, y], ..], "facing": "right",
                     "points": {"nose": {"x": .., "y": .., "confidence": 0.85}, ..},
                     "marker": {"cm_per_px": 0.4, ..}, "warnings": []}},
  "measurements": {"body_length_cm": 192.3, "body_depth_cm": 67.2, "depth_ratio": 0.349, ..},
  "bcs": {"score": 2.75, "farmer_score": 3.0, "label": "Ideal", "confidence": 0.51, "beta": true, ..},
  "breed": {"breed": "gir", "name": "Gir", "confidence": 0.912, "unsure": false, "top": [..]},
  "warnings": [],
  "timing_ms": 2329
}
```

Problems with the photos (no animal, no marker, unclear direction) come back
as `warnings` with HTTP 200 so the app can guide the user. Bad files return
`413`/`415`, and `503` means the models aren't loaded yet. Breed is predicted
on the whole photo (better than cropping to the animal on the test set). Send
`species=cow` or `species=buffalo` (the user's choice) to pick only among that
species' 8 breeds; this removes cow ↔ buffalo mix-ups. Below the model's
threshold the breed is `"unsure"` with the top guesses.

| Field | Required | Meaning |
|---|---|---|
| `species` | no | `cow` or `buffalo`, as told by the user |

### `POST /recompute`

For the semi-automatic step: when the user drags points, send them back to
get new measurements and BCS instantly (about 2 ms on the server).

```json
{
  "analysis_id": "4f0c…",
  "points": {"side": {"nose": {"x": 812, "y": 260, "confidence": 1.0}, "...": {}}},
  "scales": {"side": 0.4},
  "rib_visibility": 0.059
}
```

- `points.side` needs all 8 side points; `top`/`back` need their 2 points.
- `scales` are the `marker.cm_per_px` values from `/analyze`; without them
  only ratios (and the BCS) are returned, no centimetres.
- With a valid `analysis_id`, rib visibility is re-checked on the photo
  (the rib box may have moved). The side photo is kept **in memory only**,
  downscaled, for 30 minutes (`GOPALAN_CACHE_TTL_MINUTES`), never on disk.
  After that, the given `rib_visibility` is reused.

`/health` example:

```json
{
  "status": "ok",
  "version": "0.1.0",
  "models": {
    "detector": {"loaded": true, "name": "maskrcnn_resnet50_fpn_v2 (COCO)", "threshold": 0.5},
    "breed": {"loaded": true, "name": "convnext_tiny.fb_in22k_ft_in1k", "classes": 16,
              "unsure_threshold": 0.45, "version": "a889f6020f32"}
  }
}
```

`status` is `ok` (both models), `degraded` (no breed model; analysis still
works) or `unavailable` (no detector).

## Run locally

The API reuses the ML environment, so PyTorch isn't installed twice:

```bash
cd ml
python -m venv .venv
.venv\Scripts\activate            # Windows (macOS/Linux: source .venv/bin/activate)
pip install -r ../api/requirements.txt

cd ../api
copy .env.example .env            # macOS/Linux: cp .env.example .env
# Put breed_classifier.onnx and labels.json into api/models/ (git-ignored),
# or point GOPALAN_BREED_MODEL_PATH / GOPALAN_BREED_LABELS_PATH at them.
set PYTHONPATH=../ml              # macOS/Linux: export PYTHONPATH=../ml
uvicorn app.main:app --reload --port 8000
```

Open http://127.0.0.1:8000/docs. The first start downloads the Mask R-CNN
weights (~180 MB) into the PyTorch cache.

Tip for Windows: call the API at `127.0.0.1` rather than `localhost` from
scripts. Some clients try IPv6 first and wait ~2 seconds per request before
falling back.

## Settings

All settings are environment variables with the prefix `GOPALAN_` (or lines
in `api/.env`). See [`.env.example`](.env.example).

| Variable | Default | Meaning |
|---|---|---|
| `GOPALAN_ALLOWED_ORIGINS` | localhost + `https://gopalanai.netlify.app` | Website origins allowed to call the API (JSON list) |
| `GOPALAN_ALLOWED_ORIGIN_REGEX` | Netlify deploy previews | Extra allowed origins |
| `GOPALAN_MAX_UPLOAD_MB` | `10` | Largest photo accepted |
| `GOPALAN_MAX_IMAGE_PIXELS` | `40000000` | Largest image size in pixels |
| `GOPALAN_LOAD_MODELS` | `true` | Load models at start-up |
| `GOPALAN_DETECTION_THRESHOLD` | `0.5` | Minimum detection score |
| `GOPALAN_BREED_MODEL_PATH` | `models/breed_classifier.onnx` | Breed model |
| `GOPALAN_BREED_LABELS_PATH` | `models/labels.json` | Breed labels and threshold |
| `GOPALAN_BREED_MODEL_REPO` | (empty) | Hugging Face model repo to download the breed model from when the files above don't exist |
| `GOPALAN_BREED_MODEL_REVISION` | (latest) | Branch, tag or commit of that repo (the Docker image pins an exact commit) |
| `GOPALAN_GIT_SHA` | `unknown` | The commit the image was built from (set by the image build) |
| `GOPALAN_BREED_CROP_TO_ANIMAL` | `false` | Classify the detected animal instead of the whole photo (whole photo tested better) |
| `GOPALAN_SUPABASE_URL` | (empty) | Supabase project URL; saving is off without it |
| `GOPALAN_SUPABASE_PUBLISHABLE_KEY` | (empty) | Publishable (anon) key, never the secret key |
| `GOPALAN_PHOTO_BUCKET` | `animal-photos` | Storage bucket for consented photos |
| `GOPALAN_PHOTO_MAX_SIDE` | `2048` | Stored photos are resized to fit this |
| `GOPALAN_SIGNED_URL_SECONDS` | `3600` | How long photo links stay valid |
| `GOPALAN_CACHE_TTL_MINUTES` | `30` | How long `/recompute` can re-check ribs on the photo |
| `GOPALAN_CACHE_MAX_ENTRIES` | `32` | Photos kept in memory at most |
| `GOPALAN_CACHE_MAX_SIDE` | `1600` | Photos are downscaled to this size in memory |

If the breed model files are missing, the API still starts and reports
`degraded`; breed prediction is simply left out.

## Uploads

Photos are checked by their real content, not the file name: JPEG, PNG,
WEBP and BMP are accepted, GIFs and non-images are rejected (415), files over
the size limit or with too many pixels are rejected (413). Phone EXIF
rotation is applied.

## Docker

Build from the **repository root**:

```bash
docker build -f api/Dockerfile -t cattle-api .
docker run -p 7860:7860 cattle-api
```

The container listens on `$PORT` (hosting services may set it) or 7860 when `PORT` is
unset. The Mask R-CNN weights and the breed model (from the public Hugging Face
repo) are downloaded **during the build**, so a new instance starts without
downloading anything. Build with `--build-arg BREED_MODEL_REPO=` to leave the
breed model out.

## Models and hosting

| What | Where | Status |
|---|---|---|
| Breed model (public model repo) | https://huggingface.co/thearyansingh/cattle-breed-classifier | ✅ published |
| API | **Modal**, app `cattle-analysis-api`, image on ghcr.io; see [below](#hosting-on-modal-free-credit) | Locally with `uvicorn` for development |

The names describe the service, not the brand, so they stay valid if the
website is renamed.

Any API instance can download the breed model from the public model repo at
start-up: set `GOPALAN_BREED_MODEL_REPO=thearyansingh/cattle-breed-classifier`
and leave the local model paths pointing at files that don't exist. No token
is needed because the repo is public.

**Publish a new model** (after a new Kaggle training run) needs a Hugging Face
login with write access (`hf auth login`):

```bash
cd api
python scripts/publish_model.py ../ml/outputs/<run>/breed_model --repo thearyansingh/cattle-breed-classifier
```

This uploads the ONNX model, `labels.json`, `metrics.json`, the charts and a
generated model card. Running APIs pick up the new model at their next restart.
Pin a version with `GOPALAN_BREED_MODEL_REVISION`.

Tip: if an upload hangs with no progress on Windows, set `HF_HUB_DISABLE_XET=1`
to use the classic upload method (it shows a progress bar).

### Hosting on Modal (free credit)

The public API runs on **[Modal](https://modal.com)**, which signs in with
GitHub. Its Starter plan includes a monthly compute credit (about $30), and the
app scales to zero when idle, so normal use stays inside it. Other routes were
tried and dropped: Google Cloud Run (enabling billing asked for a large up-front
amount), Hugging Face Docker/Gradio Spaces (need PRO), Azure for Students
(Microsoft blocked the sign-up).

**Live address:** https://aryansinghh07--cattle-analysis-api-api.us-east.modal.run
(`/health`, `/docs`). Set `NEXT_PUBLIC_API_URL` in the website to it.

**The image** is built by GitHub Actions
([`.github/workflows/api-image.yml`](../.github/workflows/api-image.yml)) and
published, public, to `ghcr.io/aryansinghh07/cattle-analysis-api`: tags
`latest` and the short commit on `main`, and `pr-<number>` for pull requests.
Modal pulls that image; [`modal_app.py`](modal_app.py) only adds settings.

**Pinned versions (#128):** the image bakes in the breed model at an exact
Hugging Face commit (`BREED_MODEL_REVISION=bdd6c428dff0572d3e8b4e265af9279d4532751c` in
the `Dockerfile`; change it there to use a new model), and records the git
commit it was built from. `/version` shows both, so the live API can always be
traced back to its code and model.

**One-time setup:** `pip install modal`, then `modal token new` (opens the
browser to approve).

**Deploy or update** (from the repository root):

Always deploy an exact image (`latest` is refused):

```bash
# the newest image built from main (its short commit SHA)
gh run list --workflow api-image.yml --branch main --status success --limit 1 --json headSha -q '.[0].headSha[0:7]'
API_IMAGE_TAG=<short sha> modal deploy api/modal_app.py
API_IMAGE_TAG=pr-55 modal deploy api/modal_app.py   # test a pull request's image
```

Then check `…/version`: `git_sha` must be the commit you deployed.

| Setting | Value | Why |
|---|---|---|
| CPU / memory | 4 CPUs / 2 GiB | an analysis peaks at about 0.9 GB; it took about 12 s on 1 CPU, 7.5 s on 2 and 5.5 s on 4 |
| Containers | 0 to 1, 2 requests at a time | free while idle; one container keeps `/recompute`'s photo cache together |
| Warm after last request | 2 minutes | idle-but-warm time also uses credit |
| Timeout | 120 s | |

Settings sent (all public, no secrets): `GOPALAN_SUPABASE_URL` and
`GOPALAN_SUPABASE_PUBLISHABLE_KEY` (read from `api/.env` if not set) and
`GOPALAN_ALLOWED_ORIGINS` (override with `ALLOWED_ORIGINS='["https://…"]'`).
`modal_app.py` refuses a Supabase secret key.

Modal chooses the server location (currently US East); picking a region needs a
paid plan. The first request after an idle period starts a container, which
takes about 15–30 seconds (cold start).

Check a deployment end to end (signs in as the test user, saves, reviews and
cleans up): `python scripts/live_check.py photo.jpg --url <live address>` from
the `api` folder.

### Hugging Face Spaces (needs PRO)

`scripts/deploy_space.py` deploys the API as a Hugging Face **Docker Space**.
It uploads only `ml/gopalan_ml`, `api/app`, the requirement files and the
Dockerfile (with Linux line endings), and sets public Space variables (Supabase
URL, publishable key, model repo, allowed origins). Since late 2026 Hugging Face
requires a **PRO** subscription for Docker Spaces (`402 Payment Required` on the
free plan), so this route is only usable with PRO:

```bash
cd api
python scripts/deploy_space.py --space thearyansingh/cattle-analysis-api \
  --model-repo thearyansingh/cattle-breed-classifier [--dry-run]
```

The API needs about 2 GB of memory (PyTorch + Mask R-CNN), so hosting tiers
with 512 MB are too small. Modal (above) is the current host.

## Tests

```bash
cd api
python -m pytest
```

Tests use stand-in models: no downloads, no secrets.
