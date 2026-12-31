# SabiSTEM — Project Context & Coding Agent Handover

## 1. Project Summary

- **Product:** SabiSTEM — Offline-first, multilingual STEM & foundational literacy Progressive Web App (PWA) for underserved Nigerian primary and junior secondary schools (Primary 1–6 & JSS 1–3).
- **Maintainer:** Entrehub Services Ltd (Kaduna State, Nigeria).
- **Repository:** `https://github.com/entrehubservices-cloud/sabistem`
- **Production Domain (Approval-Gated):** `https://sabistem.ng` (`/` Student Workspace, `/teacher` Teacher Portal).
- **Active Development Branch:** `pre-pilot-readiness` (branched from `main` baseline commit `330db275f83ffc3d7cde83aa8250c95b0397af70`).

---

## 2. Architecture & Key File Map

| Layer | File(s) | Responsibility |
|---|---|---|
| **App Shell & Routing** | `src/App.tsx`, `src/components/Header.tsx` | Separates `/` (Student Workspace) and `/teacher` (Teacher Portal); enforces active teacher session checks (`ensureActiveTeacherSession`), 15-minute inactivity auto-lock, and offline/online status. |
| **Teacher Auth & Lockout** | `src/auth/teacherAuth.ts`, `src/components/teacher/TeacherLoginView.tsx` | Web Crypto `PBKDF2-HMAC-SHA256` (`210,000` iterations, 16-byte random salts, constant-time comparison), weak-passcode rejection, progressive retry lockouts (`30s` / `60s` / `5m` / `15m`), one-time `SABI-XXXX-XXXX-XXXX` Offline Recovery Key, and destructive `RESET CLASSROOM` re-enrolment wipe. |
| **Child Speech Privacy & ORF** | `src/ai/speechPrivacy.ts`, `src/ai/orfEngine.ts`, `src/components/ReadingLabView.tsx` | Blocks browser `SpeechRecognition` unless `SpeechRecognition.available({ processLocally: true }) === 'available'`; restricts TTS exclusively to `voice.localService === true`; strips extraneous fields via `sanitizeOrfAttemptForStorage`; provides offline **Word Check** and **Typed Reading** assessment modes. |
| **Deterministic STEM Translator** | `src/ai/instantTranslator.ts`, `src/components/LexiconTranslatorView.tsx` | 0-MB Unicode-aware curated parallel NERDC STEM phrase & glossary translator across `en`, `ha`, `yo`, `ig`, `pcm` + 6 Community Minority Packs (`CC-BY-4.0`). Zero external model downloads. |
| **Adaptive BKT & Socratic Tutor** | `src/ai/bktEngine.ts`, `src/ai/socraticTutor.ts` | Bayesian Knowledge Tracing mastery updates + TF-IDF curriculum retrieval with child-safety PII/harm blocks and non-human AI disclosure. |
| **Curriculum, Labs & Visuals** | `src/data/**`, `src/components/visuals/LessonVisualAid.tsx`, `src/components/labs/**` | 19 NERDC-aligned P1–JSS3 modules, 37-state geopolitical mapping, 5 core languages, 6 minority language packs, 19 animated SVG visual aids, and 8 interactive STEM labs. |
| **Offline Sync & Storage** | `src/storage/localDb.ts`, `src/sync/offlinePackCodec.ts`, `src/components/QrCodeCard.tsx` | IndexedDB (`sabistem-offline-db`) -> `localStorage` -> emergency in-memory fallback (`memoryFallbackStore`), quota/health monitoring (`getStorageHealth`), FNV-1a checksummed `SABI-PACK` / `SABI-DONE` QR & JSON exchange (with legacy `teacherPin` stripping), and Non-PII CSV/JSON export. |
| **PWA & Security Headers** | `vite.config.ts`, `vercel.json`, `index.html` | Workbox `generateSW` precache (`790.88 KiB`, 10 entries, `navigateFallback: '/index.html'`), zero external CDN/font/model calls, and strict `Content-Security-Policy` (`connect-src 'self'`). |
| **Automated Test Suites** | `src/ai/__tests__/coreEngines.test.ts`, `src/ai/__tests__/prePilotReadiness.test.ts` | 29 automated Vitest unit & regression tests covering licensing boundaries, PBKDF2 auth & lockouts, speech privacy, BKT, ORF, tutor safety, QR roundtrips, and storage quota/corruption recovery. |

---

## 3. Non-Negotiable Architectural Invariants

1. **No Non-Commercial (`CC-BY-NC`) Models or Unaudited Training Corpora:** Never re-introduce `Xenova/nllb-200-distilled-600M` (`CC-BY-NC-4.0`) or auto-download external model weights. Any future optional ML model must pass weights, tokenizer, training-data provenance, commercial-use, and 2 GB RAM Android memory verification in `THIRD_PARTY_LICENSES.md`.
2. **Zero Child Speech Cloud Transmission & Zero Audio Retention:** Never call `SpeechRecognition` / `webkitSpeechRecognition` unless `processLocally === true` is verified via `inspectLocalSpeechRecognition`. Never call `speechSynthesis.speak` without an explicit `voice.localService === true` voice. Never store audio recordings or raw child transcripts in IndexedDB or `localStorage`.
3. **No Hardcoded Teacher PINs or Unauthenticated Overwrites:** Never place universal PINs (like `1234`) in code, `ClassroomEnvironmentConfig`, or `SABI-PACK` exports. Unauthenticated users on an enrolled device must never overwrite teacher setup without completing a destructive `RESET CLASSROOM` data wipe.
4. **Zero User-Facing Funder Branding Inside App UI & Zero Real Learner PII:** Keep the live SabiSTEM UI clean and generic (no funder logos/names inside product screens) and store only pseudonymous learner codes (`Learner-KN-01`, etc.).
5. **Production Deployment Gate:** Do **not** merge `pre-pilot-readiness` into `main` or deploy to `https://sabistem.ng` without explicit project-owner approval.

---

## 4. Handover Instructions for the Next Coding Agent

To continue work cleanly in a new session or coding agent:

1. **Checkout & Verify Current State:**
   ```bash
   git checkout pre-pilot-readiness
   git status
   npm run typecheck
   npm test
   npm run build
   ```
   *(On Windows PowerShell with restricted script execution policy, use `npm.cmd` and `;` statement separators instead of `&&`.)*
2. **Read Key Audit & Governance Documents First:**
   - [SABISTEM_PRE_PILOT_REPORT.md](./SABISTEM_PRE_PILOT_REPORT.md) — full findings table, commit SHAs, automated vs pending physical-device test matrix, and `CONDITIONAL GO` pilot gate checklist.
   - [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md) — software, dataset, and AI model licensing inventory.
   - [docs/PILOT_AND_LINGUISTIC_QA_KIT.md](./docs/PILOT_AND_LINGUISTIC_QA_KIT.md) — native-speaker teacher linguistic verification and 5-day school pilot protocol.
3. **Next Pending Field-Readiness Tasks Before Merging to `main`:**
   - Execute the **8-step Physical ~2 GB RAM Android Phone Offline Test** documented in Section 6.2 of `SABISTEM_PRE_PILOT_REPORT.md` and record real device model, Android/Chrome version, startup latency, and storage measurements.
   - Complete certified mother-tongue educator sign-off across Hausa, Yorùbá, Igbo, Nigerian Pidgin, and active minority packs (`docs/PILOT_AND_LINGUISTIC_QA_KIT.md`).
   - Once approved by the project owner, merge `pre-pilot-readiness` → `main` and deploy to Vercel production (`sabistem.ng`).
