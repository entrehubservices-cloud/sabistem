# SabiSTEM — Offline Open-Source Multilingual STEM & Literacy Platform

**SabiSTEM** is an open-source, offline-first Progressive Web App (PWA) built to bridge Nigeria's foundational literacy and STEM comprehension gap across **Hausa, Yorùbá, Igbo, Nigerian Pidgin, and English**—plus **6 extensible Community Minority Language Packs** (`Urhobo`, `Ibibio / Efik`, `Edo`, `Fulfulde`, `Kanuri`, `Tiv`)—aligned to **Nigeria's Revised 9-Year NERDC Basic Education Curriculum (Primary 1–6 & JSS 1–3)** across all **36 states + FCT Abuja**.

---

## Core Capabilities

- **9-Class NERDC-Aligned Curriculum Graph (P1–JSS3, 19 Core Modules):** Covers Lower Basic (P1–P3), Middle Basic (P4–P6), and Upper Basic (JSS1–JSS3) across Mathematics, Basic/Intermediate Science, Digital Technologies, Green STEM Trade Foundations (Solar PV), and **JSS 3 Robotics & Autonomous Systems**.
- **State-Scoped Bilingual Bridge (37 States / 6 Geopolitical Zones):** Scopes student devices to their Nigerian state language paired side-by-side with official English exam terminology, reducing cognitive clutter while supporting optional Community Minority Language Packs.
- **Separate Student (`/`) & Teacher (`/teacher`) Portals:**
  - **Teacher Portal (`/teacher`):** Local PBKDF2-SHA256 teacher enrolment (210,000 iterations), progressive failed-attempt lockouts, 15-minute inactivity auto-lock, one-time Offline Recovery Key (`SABI-XXXX-XXXX-XXXX`), destructive re-enrolment protection, Classroom Setup, Lesson Studio, Offline Assignment Packaging (`SABI-PACK`), and Non-PII CSV/JSON export.
  - **Student Workspace (`/`):** Clean learning dashboard with animated SVG visual aids, 8 interactive STEM labs, adaptive quizzes, offline assignment import (`SABI-PACK`) and completion receipts (`SABI-DONE`), Reading Lab, STEM Glossary & Phrase Translator, and Child-Safe Socratic Tutor.
- **Four Zero-Cloud Local Engines (`791 KiB` Total Precache, `0 MB` External Model Downloads):**
  1. **Bayesian Knowledge Tracing (`src/ai/bktEngine.ts`):** Models per-topic latent mastery $P(L_t)$ and recommends optimal prerequisite or next-step modules offline.
  2. **Oral Reading Fluency & Speech Privacy Engine (`src/ai/orfEngine.ts`, `src/ai/speechPrivacy.ts`):** Scores Words Correct Per Minute (WCPM), accuracy %, substitutions, and omissions via dynamic-programming word alignment. Includes offline **Teacher-Assisted Word Check** and **Typed Reading** modes; blocks unverified cloud browser `SpeechRecognition` and non-local TTS voices (`processLocally === true` and `voice.localService === true` required; zero audio recordings stored).
  3. **Deterministic STEM Phrase & Glossary Translator (`src/ai/instantTranslator.ts`):** Zero-MB Unicode-aware sentence, phrase, and concept translator across `en`, `ha`, `yo`, `ig`, `pcm`, and active minority language packs—free of non-commercial (`CC-BY-NC`) neural model dependencies.
  4. **Child-Safe Socratic Tutor (`src/ai/socraticTutor.ts`):** Local TF-IDF curriculum retrieval with PII-blocking, harm-refusal guardrails, and persistent non-human software disclosure.

---

## Licensing & Third-Party Inventory

- **Application Software (`src/**` excluding `src/data/**`):** **MIT License** — see [LICENSE](./LICENSE).
- **Original Curriculum & Multilingual STEM Lexicon (`src/data/**`, `docs/**`):** **Creative Commons Attribution 4.0 (`CC-BY-4.0`)** — see [DATA_LICENSE.md](./DATA_LICENSE.md).
- **Third-Party Libraries & AI Model Audit Inventory:** See [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md). *(All non-commercial `CC-BY-NC-4.0` models such as `NLLB-200` have been removed from the codebase and dependencies.)*
- **Pre-Pilot Readiness Audit Report:** See [SABISTEM_PRE_PILOT_REPORT.md](./SABISTEM_PRE_PILOT_REPORT.md).
- **Privacy & Shared-Device Security Boundaries:** See [PRIVACY_AND_CHILD_SAFETY.md](./PRIVACY_AND_CHILD_SAFETY.md).

### Shared-Device Local Security Notice
Because SabiSTEM operates offline without a central authentication server, teacher authentication (`/teacher`) uses Web Crypto PBKDF2-HMAC-SHA256 hashing, retry lockouts, and 15-minute session timeouts stored in local browser storage. This prevents casual unauthorized portal access by students on shared devices, **not** physical OS/developer-tool inspection on an unlocked device. Schools must use **pseudonymous learner codes only** (never real names, addresses, or phone numbers) and enable OS-level screen locks on teacher devices.

---

## Quickstart (Local Development & Verification)

```bash
npm install
npm run typecheck
npm test
npm run build
npm run preview
```

*(On Windows PowerShell with restricted execution policy, run `npm.cmd` instead of `npm`.)*
