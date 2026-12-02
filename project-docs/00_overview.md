# 00 · Overview

> **Status:** first version (knowledge base v0, in progress). Documented up to commit `5a6459f` (2 December 2026).

![Gopalan AI breed guide](../docs/images/readme/v3-breeds.jpg)

## What Gopalan AI is, in 3 lines

1. Gopalan AI is a **free website** for Indian farmers. A farmer takes **one phone photo** of a cow or buffalo.
2. The AI finds the animal, marks points on its body and gives a **body condition score** (how thin or fat it is, from 1 to 5) and its **breed**.
3. The website then helps the farmer **feed** the animal, **remember** vaccinations and other jobs, and **learn** about breeds and common health problems, in **English and हिन्दी**.

Live: **https://gopalanai.netlify.app** · Code: GitHub `AryanSinghh07/Cattle-Scoring-and-Breed-Selection` · Owner: Aryan Singh.

## Who it is for

| Person | What they do with it |
|---|---|
| **Farmer** | Takes a photo, sees the score and breed, saves animals, plans feeding, gets reminders, asks the team for help |
| **Reviewer** | Checks the AI's score and breed on saved photos and corrects them. Corrections become training data |
| **Admin** (the team) | Answers farmers' questions, sends doubtful results to the reviewers |

It was built with the **Rashtriya Gokul Mission** in mind. That is India's national programme for improving indigenous cattle and buffalo breeds, and body condition scoring is part of the work there.

## The problem it solves

**Body condition score (BCS)** tells you whether an animal has the right amount of fat and muscle. A thin cow gives less milk and has trouble getting pregnant. A very fat cow has trouble at calving. Normally a trained person scores BCS **by looking at and touching** the animal. That takes training and time, and different people give different scores.

Gopalan AI makes this **semi-automatic**: the AI measures the body shape from a photo and proposes a score, and a person can check and correct it. A farmer gets a consistent first answer in about a minute, for free, on a normal phone.

**In simple words:** a free phone app that looks at a photo of your cow or buffalo, tells you if it is too thin or too fat and what breed it is, and then helps you look after it.

## The big parts (details in `01_architecture.md`)

| Part | Folder | Runs on | Job |
|---|---|---|---|
| Website | `web/` | Netlify | Everything the farmer sees: camera, results, my animals, feeding, reminders, help |
| API (the AI server) | `api/` | Modal (from a Docker image on GHCR) | Receives photos, runs the AI, saves results, builds feed plans |
| AI / ML | `ml/` | inside the API; training on Kaggle | Finds the animal, places body points, measures, scores BCS, recognises the breed |
| Database | `supabase/` | Supabase | Accounts, animals, results, reminders, questions, private photo storage, notification and clean-up jobs |
| Checks | `.github/workflows/` | GitHub Actions | Tests on every change, image builds, a live site check every 6 hours, weekly encrypted backups |

## Versions

| Version | When | What it was |
|---|---|---|
| v1 | Oct 2025 – Jul 2026 | The first website (Vite + React). Body points were clicked by hand. Kept in the release `v1.0.0` |
| v2 | Nov 2026 | The AI pipeline, the API and the database (release `v2.0.0`) |
| v3 | Dec 2026 | The new website on top of v2, launched 1 Dec 2026 (release `v3.0.0`) |
| v4 | planned | More animals, such as dogs and cats |

## What is not here yet

This knowledge base is being written in steps. The chapters still to come are listed in `state.json` (`steps_pending`). Each chapter says clearly when something is "Not available yet".
