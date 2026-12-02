# 02 · Tech stack

> **Status:** first version: the summary table. The full write-up (for each technology: what it is, its job here, how it works, alternatives, and what breaks without it) comes in the step `tech_stack_full`.

Versions are taken from `web/package.json`, `api/requirements.txt`, `ml/requirements*.txt` and the workflow files at commit `5a6459f`.

## Summary

| Technology | Category | Why it is used here | Main alternative |
|---|---|---|---|
| **Next.js 16.4** (React 19.3, App Router) | Website framework | Pages in two languages (`/en`, `/hi`), fast first load, installable app (PWA), one codebase for phone and PC | Vite + React (what v1 used) |
| **TypeScript 5** | Language (web) | Catches mistakes before the site runs; the type check runs on every PR | Plain JavaScript |
| **Tailwind CSS 4.3** | Styling | Colours and spacing set once as design tokens ("Style A", earthy colours) | CSS modules |
| **Supabase** (Postgres, Auth, Storage, Edge Functions, Cron, Vault, pg_net) | Database and backend services | Free plan; row-level security lets the database itself decide who sees what; sign-in, private photo storage and scheduled jobs in one place | Firebase |
| **supabase-js 2.119** | Database client | The website talks to Supabase directly with the public key; security comes from the database rules | Calling everything through the API |
| **FastAPI** (Python 3.12) | API framework | Python, like the AI code; automatic request checks and API docs (`/docs`) | Flask |
| **PyTorch + torchvision 2.x** (Mask R-CNN ResNet-50 FPN v2) | AI: detection | A ready-trained model that finds the animal and its outline; no own training needed | YOLO segmentation models |
| **OpenCV (contrib) 4.10+** (ArUco) | AI: measuring | Finds the printed 20 cm marker, so pixels can become centimetres | A ruler/scale object detected by hand |
| **timm 1.x** (ConvNeXt-Tiny) | AI: breed model training | Strong small image model, pre-trained, quick to fine-tune on a free Kaggle GPU | EfficientNet, ViT |
| **ONNX + ONNX Runtime 1.19+** | AI: running the breed model | A small, fast, CPU-friendly model file that the API loads without the training libraries | Running the PyTorch model directly |
| **SciPy 1.11+** (HiGHS) | Feeding plan | Linear programming finds the cheapest ration that meets energy and protein needs | PuLP |
| **Docker** + **GHCR** | Packaging | The API and its models in one image, built by CI and pulled by the host | Building on the host directly |
| **Modal** | API hosting | Free credit, no card, runs the Docker image, scales to zero when idle (Google Cloud, Hugging Face Spaces and Azure were ruled out) | Google Cloud Run |
| **Netlify** | Website hosting | Already hosted v1; builds `web/` from GitHub with a preview link for every PR | Vercel |
| **Kaggle** | Model training | Free GPU (Tesla T4) for training the breed model; the datasets are there too | Google Colab |
| **Hugging Face Hub** | Model storage | The trained breed model (`thearyansingh/cattle-breed-classifier`) is published and downloaded from there | GitHub Releases |
| **web-push** (in a Supabase Edge Function, Deno) | Phone notifications | Standard web push: no app store needed, works in Chrome and installed apps | Firebase Cloud Messaging |
| **GitHub Actions** | CI/CD | Lint, types, build, database rules, browser tests, ML/API tests, image build, live site check, backups | GitLab CI |
| **Playwright 1.55** | Browser tests | 62 end-to-end tests at phone and desktop size, with a fake backend and a fake camera | Cypress |
| **PGlite 0.2** | Database tests | Real Postgres in WebAssembly runs every migration and security rule in CI, with no server | A Postgres service container |
| **pytest** | Python tests | Tests for the ML code and the API | unittest |
| **ESLint 9** | Code checks (web) | Finds common mistakes and bad patterns | Biome |
| **Mermaid** | Diagrams | Diagrams written as text in the README and docs | Images drawn by hand |

**In simple words:** the website is Next.js on Netlify, the "brain" is a Python FastAPI server with PyTorch and ONNX models on Modal, the data lives in Supabase, and GitHub Actions checks everything before it goes live. Everything runs on free plans (₹0).
