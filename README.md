<div align="center">

<img src="web/public/brand/gopalan-logo.png" alt="Gopalan AI logo" width="110" />

# Gopalan AI

### Body condition, breed, feeding and care for cattle and buffalo, from one phone photo 📷🐄

Free, bilingual (English + हिन्दी) and built for Indian farmers and the **Rashtriya Gokul Mission** 🇮🇳

[![CI](https://github.com/AryanSinghh07/Cattle-Scoring-and-Breed-Selection/actions/workflows/ci.yml/badge.svg)](https://github.com/AryanSinghh07/Cattle-Scoring-and-Breed-Selection/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-2f5d3a)](LICENSE)
[![Website](https://img.shields.io/badge/website-gopalanai.netlify.app-2f5d3a?logo=netlify&logoColor=white)](https://gopalanai.netlify.app/)

**🔗 [gopalanai.netlify.app](https://gopalanai.netlify.app/)**

</div>

---

## Contents

- [What it does](#-what-it-does)
- [Screenshots](#-screenshots)
- [Versions compared: v1 → v2 → v3 → v4](#-versions-compared)
- [How it works](#-how-it-works)
- [Architecture and tech stack](#-architecture-and-tech-stack)
- [Repository layout](#-repository-layout)
- [Run it locally](#-run-it-locally)
- [Tests and quality checks](#-tests-and-quality-checks)
- [Data sources](#-data-sources)
- [Image credits and licences](#-image-credits-and-licences)
- [Licence](#-licence)

---

## ✨ What it does

| | Feature | |
|---|---|---|
| 📷 | **Photo analysis with a live camera guide** | Take a side photo (top and back optional) with the camera's on-screen frame. The AI finds the animal and places its body points; you can drag any point that's off. |
| 📏 | **Body condition score** (1–5, beta) | Scored from body shape; centimetre measurements when a printed ArUco marker is in the photo. Farmer view and expert view. |
| 🐄 | **Breed recognition** | 16 Indian breeds (8 cattle, 8 buffalo); says "unsure" and shows its top guesses instead of a wrong answer. |
| 📒 | **My animals and history** | Save results to each animal and see body condition over time; a "My farm" summary counts animals per breed (sign-in needed). |
| 🌾 | **Feeding plan** | A least-cost daily ration from your own feeds and prices that meets energy and protein needs (Kearl 1982, NDDB feed tables). |
| ⏰ | **Reminders and phone notifications** | Feeding, vaccination, deworming, breeding, body-condition checks; schedules from the NDDB handbook; "Add to calendar" and push notifications; a "done" history with Undo. |
| 📚 | **Breed guide** | 28 Indian cattle and buffalo breeds with facts from NDDB/NBAGR, photos and a milk comparison. |
| 🩺 | **Health help** | 18 common problems with signs, first steps and prevention from the NDDB handbook; emergency "call 1962" button. |
| 💬 | **Help and support** | FAQ, and questions to the team (with up to 3 photos), replies and a "new reply" badge. |
| 👤 | **Account and privacy** | Profile with optional username and address; forgot/change password and change email; **delete my account** with 30 days to recover it. |
| ✅ | **Human review** | Reviewers confirm or correct the AI's score and breed; corrections become training labels. |

Everything is in **English and Hindi**, works on phones (installable as an app) and PCs, and the BCS score is clearly marked **beta**: a guide, not a vet's diagnosis.

---

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/images/readme/v3-points.jpg" width="230" alt="Check the body points the AI placed" /><br/><sub>Check the points (drag any that are off)</sub></td>
    <td align="center"><img src="docs/images/readme/v3-result.jpg" width="230" alt="Result: body condition and breed" /><br/><sub>Result: body condition and breed</sub></td>
    <td align="center"><img src="docs/images/readme/v3-reminders.jpg" width="230" alt="Reminders with phone notifications" /><br/><sub>Reminders and notifications</sub></td>
    <td align="center"><img src="docs/images/readme/v3-health-hi.jpg" width="230" alt="Health help in Hindi" /><br/><sub>Health help (हिन्दी)</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td align="center"><img src="docs/images/readme/v3-breeds.jpg" width="420" alt="Breed guide" /><br/><sub>Breed guide</sub></td>
    <td align="center"><img src="docs/images/readme/v3-breed-gir.jpg" width="420" alt="A breed page" /><br/><sub>A breed page (Gir)</sub></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><img src="docs/images/readme/v3-feed.jpg" width="420" alt="Feeding plan" /><br/><sub>Feeding plan</sub></td>
  </tr>
</table>

<sub>Screenshots of the v3 site. The animal photos in them are credited in <a href="#-image-credits-and-licences">Image credits</a>; the analysis screenshots use the Gir photo by Pavanaja (CC BY-SA 3.0).</sub>

---

## 🔁 Versions compared

<table>
  <tr>
    <th width="25%">v1 · 2025</th>
    <th width="25%">v2 · Nov 2026</th>
    <th width="25%">v3 · Dec 2026</th>
    <th width="25%">v4 · planned</th>
  </tr>
  <tr>
    <td><img src="docs/images/readme/v1-analyze.jpg" alt="v1 website" /></td>
    <td><img src="docs/images/readme/v2-api-docs.jpg" alt="v2 API" /></td>
    <td><img src="docs/images/readme/v3-breeds.jpg" alt="v3 website" /></td>
    <td align="center">🐕 🐈 🐄 🐃<br/><b>More animals</b><br/><sub>coming in the future</sub></td>
  </tr>
  <tr>
    <td>The first website</td>
    <td>The AI, API and database behind it</td>
    <td>The new website on top of v2</td>
    <td>Beyond cattle and buffalo</td>
  </tr>
</table>

| | v1 | v2 | v3 | v4 (planned) |
|---|---|---|---|---|
| **What it is** | Website (Vite + React) | AI pipeline, API, database; v1 site stays live | New website (Next.js, installable app) on the v2 AI | v3 + more animals |
| **Animals** | Cattle, buffalo | Cattle, buffalo | Cattle, buffalo | **+ dogs, cats** and more |
| **Photo analysis** | Embedded Gradio analyzer; body points clicked by hand | **Automatic** body points (Mask R-CNN), ArUco marker for cm | Camera with **live framing guide**, draggable points, live re-score | Per-species detection and guides |
| **Body condition score** | Original analyzer (8 scoring bugs found and fixed in v2) | **BCS v2** (1–5, 0.25 steps, beta) | BCS v2 with farmer/expert views and **human review** | Species-specific scales; learned model from reviewer labels |
| **Breed** | Breed info pages | **16-breed model** (72% exact, 90% top-3, "unsure" option) | Same model, breed choice in results, **28-breed guide** | Breeds of the new animals |
| **Accounts and history** | — | Database, private photo storage, security rules | Sign-in, my animals, history chart, saved results, farm summary, password reset, **delete with 30-day recovery** | ✓ |
| **Feeding** | — | — | **Feed calculator** (least-cost ration) | Per-species feeding |
| **Reminders** | — | — | 6 types, NDDB schedules, calendar file, **push notifications**, done history with Undo | ✓ |
| **Health and guides** | Health pages (unsourced), photo guide | — | **Sourced** health help (NDDB 2024), photo guide, FAQ | Health guides for new animals |
| **Languages** | English | — | **English + Hindi** | ✓ (more languages possible) |
| **Support and review** | — | Review API | **Tickets** with photos, admin screen, **reviewer screen** | ✓ |
| **Quality checks** | Lint + build | + ML and API tests | + database-rule tests, **browser tests on phone and PC**, scheduled live-site check | ✓ |
| **Hosting** | Netlify | API on Modal, Supabase | Netlify + Modal + Supabase, **₹0** | ✓ |

**v4 (future):** the same photo-first app for **more animals, such as dogs and cats**: detecting each species, species-specific body condition scoring and breeds, and matching guides, feeding and reminders. The v1 website is kept in git history (tag `v1.0.0` at the v3 launch).

---

## ⚙️ How it works

```mermaid
flowchart LR
  A[📷 Side photo<br/>+ optional top/back<br/>+ printed marker] --> B[Find the animal<br/>Mask R-CNN]
  B --> C[Body points<br/>nose, back, belly, legs, rib area]
  C --> D[Farmer checks /<br/>drags points]
  D --> E[Measurements<br/>cm from ArUco marker]
  E --> F[Body condition<br/>score 1–5 beta]
  A --> G[Breed model<br/>ConvNeXt-Tiny, 16 breeds]
  F --> H[(Saved result<br/>with consent)]
  G --> H
  H --> I[👩‍⚕️ Reviewer confirms<br/>or corrects]
  I --> J[Training labels<br/>for a better model]
```

The AI does the measuring; a person checks it. Photos are stored **only with the user's consent**, and the database itself makes sure users see only their own data.

---

## 🏗️ Architecture and tech stack

```mermaid
flowchart LR
  U[📱 Phone / 💻 PC<br/>browser] --> W[Website<br/>Next.js on Netlify]
  W -->|photos| API[API<br/>FastAPI on Modal]
  W -->|sign-in, data| SB[(Supabase<br/>Postgres + Auth + Storage<br/>row-level security)]
  API --> SB
  API --> M[AI models<br/>Mask R-CNN · ConvNeXt ONNX]
  SB --> EF[Edge Function send-push<br/>+ Cron every minute]
  EF -->|web push| U
```

| Part | Technology |
|---|---|
| Website | **Next.js 16** (App Router), React 19, TypeScript, Tailwind CSS 4, PWA, English/Hindi dictionaries |
| API | **FastAPI** (Python 3.12), hosted on **Modal** from a Docker image on GitHub Container Registry |
| AI | PyTorch/torchvision **Mask R-CNN**, OpenCV **ArUco**, breed model **ConvNeXt-Tiny** (timm, trained on Kaggle) exported to **ONNX** and published on [Hugging Face](https://huggingface.co/thearyansingh/cattle-breed-classifier) |
| Feeding | Linear programming with **SciPy HiGHS** |
| Data | **Supabase**: Postgres with row-level security, Auth, private Storage, an Edge Function and Cron for push notifications |
| Quality | GitHub Actions, **Playwright**, **PGlite**, pytest, ESLint |

---

## 📁 Repository layout

```
web/            # v3 website (Next.js): app, components, dictionaries, e2e tests
api/            # FastAPI service (analysis, records, review, feed calculator), Modal deploy
ml/             # AI: detection, body points, measurements, BCS, breed model training
supabase/       # database migrations, security self-check, Edge Function (send-push)
docs/           # sources (breeds, health, feed, reminders), setup and deploy guides
.github/        # CI, API image build, scheduled live-site check
src/ …          # v1 website (Vite), kept until the launch; history in tag v1.0.0
```

---

## 🚀 Run it locally

```bash
# Website (needs Node 22)
cd web && npm install && npm run dev        # http://localhost:3000
# copy web/.env.example values into web/.env.local (Supabase URL + publishable key, API URL)

# API (Python 3.12)
cd api && pip install -r requirements.txt   # see api/README.md for models and .env
uvicorn app.main:app --reload               # http://127.0.0.1:8000/docs
```

More detail: [web](web/README.md) · [api](api/README.md) · [ml](ml/README.md) · [supabase](supabase/README.md) · [deploying the website](docs/deploy-web.md) · [phone notifications](docs/push-setup.md) · [account deletion](docs/account-deletion.md)

---

## ✅ Tests and quality checks

Every pull request runs:

- **Website:** lint, type-check, build; unit checks for reminder schedules, notification texts and the account clean-up job.
- **Database rules:** every migration plus the security self-check, run in **PGlite** (Postgres in WebAssembly). Users can never see each other's data.
- **Browser tests (Playwright):** the main flows at **phone and desktop size**, including the live camera, against a built-in fake backend (no secrets, no real data).
- **API and ML:** pytest suites.

A **scheduled live-site check** tests the deployed site every 6 hours and opens a GitHub issue automatically if something breaks. Work is tracked in the [GitHub Project](https://github.com/users/AryanSinghh07/projects/3) (Issue → branch → pull request).

---

## 📖 Data sources

Every number in the app comes from a published source:

| Topic | Source | Details |
|---|---|---|
| Breed facts | NDDB Dairy Knowledge Portal, compiled from NBAGR's AGRI-IS | [docs/breed-sources.md](docs/breed-sources.md) |
| Health, vaccination, deworming, breeding | NDDB (2024) *Handbook of Good Dairy Husbandry Practices* | [docs/health-sources.md](docs/health-sources.md), [docs/reminder-sources.md](docs/reminder-sources.md) |
| Feeding | Kearl (1982) *Nutrient Requirements of Ruminants in Developing Countries*; NDDB feed tables | [docs/feed-sources.md](docs/feed-sources.md) |
| Animal helpline 1962 | PIB / Department of Animal Husbandry and Dairying | [docs/health-sources.md](docs/health-sources.md) |

The breed model's accuracy and training data are documented in [ml/README.md](ml/README.md) and [ml/DATASETS.md](ml/DATASETS.md).

---

## 🖼️ Image credits and licences

Each breed page shows its photo's author, source and licence. Photos are resized to 960 px at most (no other changes).
Photos under **CC BY-SA** are shared under the same licence.

| Breed | Original | Author | Source | Licence |
|---|---|---|---|---|
| Gir | [Gir 01.JPG](https://commons.wikimedia.org/wiki/File:Gir_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Sahiwal | [Sahiwala 01.JPG](https://commons.wikimedia.org/wiki/File:Sahiwala_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Ongole | [Ongole 01.JPG](https://commons.wikimedia.org/wiki/File:Ongole_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Hallikar | [Hallikaru 02.JPG](https://commons.wikimedia.org/wiki/File:Hallikaru_02.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Rathi | [Rathi 01.JPG](https://commons.wikimedia.org/wiki/File:Rathi_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Red Sindhi | [Sindhi 01.JPG](https://commons.wikimedia.org/wiki/File:Sindhi_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Kankrej | [20160622094235 IMG 0108.jpg](https://commons.wikimedia.org/wiki/File:20160622094235_IMG_0108.jpg) | Karan Desai | Wikimedia Commons | [![CC BY-SA 4.0](https://img.shields.io/badge/CC_BY--SA_4.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/4.0/) |
| Malnad Gidda | [Malenadu Gidda 01.JPG](https://commons.wikimedia.org/wiki/File:Malenadu_Gidda_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Murrah | [Murrah buffalo - 01.jpg](https://commons.wikimedia.org/wiki/File:Murrah_buffalo_-_01.jpg) | Oleg Yunakov | Wikimedia Commons | [![CC BY-SA 4.0](https://img.shields.io/badge/CC_BY--SA_4.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/4.0/) |
| Nili-Ravi | [Nili ravi (Flickr 49583242427)](https://www.flickr.com/photos/150241918@N08/49583242427) | Gowandi | Flickr | [![Public domain](https://img.shields.io/badge/Public_domain-555555?logo=creativecommons&logoColor=white)](https://creativecommons.org/publicdomain/mark/1.0/) |
| Jafarabadi | [Jafarabadi buffalo in village.jpg](https://commons.wikimedia.org/wiki/File:Jafarabadi_buffalo_in_village.jpg) | संतोष गोरे | Wikimedia Commons | [![CC BY-SA 4.0](https://img.shields.io/badge/CC_BY--SA_4.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/4.0/) |
| Toda | [Toda Buffalo Female Ooty Jun26 OM5 0234.jpg](https://commons.wikimedia.org/wiki/File:Toda_Buffalo_Female_Ooty_Jun26_OM5_0234.jpg) | Timothy A. Gonsalves | Wikimedia Commons | [![CC BY-SA 4.0](https://img.shields.io/badge/CC_BY--SA_4.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/4.0/) |
| Tharparkar | [Tharparkar 02.JPG](https://commons.wikimedia.org/wiki/File:Tharparkar_02.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Hariana | [Hariana 02.JPG](https://commons.wikimedia.org/wiki/File:Hariana_02.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Deoni | [Deoni 02.JPG](https://commons.wikimedia.org/wiki/File:Deoni_02.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Kangayam | [Kangayam 01.JPG](https://commons.wikimedia.org/wiki/File:Kangayam_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Khillar | [Khilari 01.JPG](https://commons.wikimedia.org/wiki/File:Khilari_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Nagori | [Nagori 01.JPG](https://commons.wikimedia.org/wiki/File:Nagori_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Vechur | [Vechur 01.JPG](https://commons.wikimedia.org/wiki/File:Vechur_01.JPG) | Pavanaja | Wikimedia Commons | [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/) |
| Punganur | [Punganur cattle-3-praba pet-salem-India.jpg](https://commons.wikimedia.org/wiki/File:Punganur_cattle-3-praba_pet-salem-India.jpg) | Yercaud-elango | Wikimedia Commons | [![CC BY-SA 4.0](https://img.shields.io/badge/CC_BY--SA_4.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/4.0/) |
| Surti | [353d8.jpeg](https://cdn.creatures.com/fb8/6bd/1a6/353d8.jpeg) | Creatures (uploader not named) | creatures.com | [![All rights reserved](https://img.shields.io/badge/All_rights_reserved-B42318)](https://www.creatures.com/terms) · permission being requested |
| Mehsana | [mehsana_buffalo_bull.jpg](https://www.dairyknowledge.in/article/mehsana) | NDDB | NDDB Dairy Knowledge Portal | [![Reproduced with acknowledgement](https://img.shields.io/badge/Reproduced_with_acknowledgement-1f6feb)](https://www.dairyknowledge.in/article/website-policies) |
| Bhadawari | [image-6.png](https://pratapgarhpure.com/wp-content/uploads/2025/11/image-6.png) | Pratapgarh Pure | pratapgarhpure.com | [![All rights reserved](https://img.shields.io/badge/All_rights_reserved-B42318)](https://pratapgarhpure.com/terms-and-conditions/) · permission being requested |
| Nagpuri | [Nagpuri-male.jpg](https://buffalopedianew.cirb.res.in/nagpuri/) | ICAR-CIRB, Hisar | Buffalopedia | [![Reproduced with acknowledgement](https://img.shields.io/badge/Reproduced_with_acknowledgement-1f6feb)](https://cirb.res.in/copyright/) |
| Pandharpuri | [pandharpuri_buffalo.jpg](https://www.dairyknowledge.in/article/pandharpuri) | NDDB | NDDB Dairy Knowledge Portal | [![Reproduced with acknowledgement](https://img.shields.io/badge/Reproduced_with_acknowledgement-1f6feb)](https://www.dairyknowledge.in/article/website-policies) |
| Banni | [Banni-female.jpg](https://buffalopedianew.cirb.res.in/banni/) | ICAR-CIRB, Hisar | Buffalopedia | [![Reproduced with acknowledgement](https://img.shields.io/badge/Reproduced_with_acknowledgement-1f6feb)](https://cirb.res.in/copyright/) |
| Marathwadi | [Marathwadi-female-1.jpg](https://buffalopedianew.cirb.res.in/marathawadi/) | ICAR-CIRB, Hisar | Buffalopedia | [![Reproduced with acknowledgement](https://img.shields.io/badge/Reproduced_with_acknowledgement-1f6feb)](https://cirb.res.in/copyright/) |
| Chilika | [chilka.jpg](https://www.dairyknowledge.in/article/chilika) | NDDB | NDDB Dairy Knowledge Portal | [![Reproduced with acknowledgement](https://img.shields.io/badge/Reproduced_with_acknowledgement-1f6feb)](https://www.dairyknowledge.in/article/website-policies) |

**The last 8 buffalo photos** ([#92](https://github.com/AryanSinghh07/Cattle-Scoring-and-Breed-Selection/issues/92)) have no Creative Commons licence:
- **NDDB** (Mehsana, Pandharpuri, Chilika) and **ICAR-CIRB** (Nagpuri, Banni, Marathwadi): their copyright policies say material "may be reproduced free of charge" when "the source must be prominently acknowledged", so each photo names its source. Written permission is also being requested, because their disclaimers use stricter wording.
- **Surti** (creatures.com) and **Bhadawari** (pratapgarhpure.com): both sites say "all rights reserved". Permission is being requested; if it is refused, the photo will be removed.

**Other images**

| Image | Source and licence |
|---|---|
| Gopalan AI logo and app icons | Provided by the project owner for Gopalan AI |
| ArUco marker (`web/public/marker`) | The standard ArUco pattern DICT_4X4_50, ID 0 (as used by OpenCV) |
| Example cow on the home page and photo guide (`web/public/images/example-cow.jpg`) | [Sindhi 01.JPG](https://commons.wikimedia.org/wiki/File:Sindhi_01.JPG) by Pavanaja, Wikimedia Commons, [![CC BY-SA 3.0](https://img.shields.io/badge/CC_BY--SA_3.0-EF9421?logo=creativecommons&logoColor=white)](https://creativecommons.org/licenses/by-sa/3.0/), resized to 1600 px; the body points drawn on it are the detector's output |
| Screenshots in this README | Taken from the app; animal photos in them as credited above |

---

## 📄 Licence

The code is released under the **[MIT Licence](LICENSE)**, © 2026 Aryan Singh.
Photos keep their own licences (see [Image credits](#-image-credits-and-licences)).
Gopalan AI gives guidance only: for a sick or injured animal, call your vet (or **1962**, the animal helpline, in many states).

<div align="center">

**Made for the farmers of India** 🇮🇳

</div>
