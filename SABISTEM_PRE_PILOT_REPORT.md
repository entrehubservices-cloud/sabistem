# SabiSTEM — Pre-Pilot Readiness & Open-Source Funding Review Report

**Date:** 2026-12-31  
**Repository:** `https://github.com/entrehubservices-cloud/sabistem`  
**Development Branch:** `pre-pilot-readiness`  
**Baseline Commit (`main`):** `330db275f83ffc3d7cde83aa8250c95b0397af70` (`330db27`)  
**Revised Implementation Commit (`pre-pilot-readiness`):** `c01d2124094ee6a58da5873791d08d94981541cb` (`c01d212`)  
**Production Deployment Status:** **STOPPED AT STAGING / REVIEW GATE** (`main` and live `https://sabistem.ng` untouched pending owner approval).

---

## 1. Executive Recommendation: **CONDITIONAL GO**

All software-level **Critical** and **High** findings in AI model licensing (`CC-BY-NC-4.0` removal), child speech privacy (blocking unverified cloud speech recognition and cloud TTS), teacher authentication (removing the universal `1234` PIN and `SABI-PACK` PIN leakage in favor of local `PBKDF2-HMAC-SHA256` hashing, progressive lockouts, session auto-lock, and destructive re-enrolment wipes), and PWA offline asset/storage resilience have been resolved and verified by automated regression tests (`29/29` passing) and local production build verification (`791.27 KiB` self-contained precache, `0` external network requests).

SabiSTEM receives a **CONDITIONAL GO** for a controlled school pilot, gated on two mandatory pre-classroom field actions that cannot be simulated on a desktop workstation:
1. **Physical ~2 GB RAM Android Device Offline Validation (`PENDING`):** Execute the 8-step physical phone installation, Airplane-Mode restart, lesson/quiz persistence, and `SABI-PACK` / `SABI-DONE` exchange checklist in Section 5.3 on target school hardware before classroom rollout.
2. **Mother-Tongue Educator Linguistic Sign-Off (`PENDING`):** Complete native-speaker Nigerian teacher verification of starter curriculum and STEM glossary translations (`docs/PILOT_AND_LINGUISTIC_QA_KIT.md`) for the target pilot state language(s) before learner sessions.

> *Disclaimer:* This report documents engineering findings and local automated/browser verification only. It does not claim legal/regulatory certification, school pilot outcomes, UNICEF Venture Fund acceptance, or physical-device offline performance where physical hardware testing remains pending.

---

## 2. Issues Found, Severity & Implemented Fixes

| ID | Domain | Severity | Baseline Finding (`330db27`) | Implemented Fix (`c01d212`) |
|---|---|---|---|---|
| **`LIC-01`** | AI Model Licensing | **CRITICAL** | `src/ai/edgeAiWorker.ts`, `src/ai/edgeAiClient.ts`, and `LexiconTranslatorView.tsx` integrated and offered 1-click downloads of `Xenova/nllb-200-distilled-600M` (upstream `facebook/nllb-200-distilled-600M`), whose weights carry **CC BY-NC 4.0** (Non-Commercial)—incompatible with Open Source Definition #6 and for-profit commercial sustainability. | Deleted `edgeAiWorker.ts` and `edgeAiClient.ts`, uninstalled `@huggingface/transformers`, removed `huggingface.co` Workbox caching in `vite.config.ts`, removed all NLLB UI/translation strings, and strengthened the 0-MB deterministic `CC-BY-4.0` STEM phrase & glossary translator (`src/ai/instantTranslator.ts`). |
| **`LIC-02`** | Third-Party Inventory | **MEDIUM** | Repository lacked a consolidated third-party dependency and AI model licensing inventory distinguishing first-party `MIT` code and `CC-BY-4.0` content from npm packages and candidate neural models. | Created [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md) documenting every runtime/dev dependency, asset provenance, and the comparative licensing/provenance evaluation of `NLLB-200`, `OPUS-MT` (`JW300` corpus risk), `M2M100-418M`, `Whisper-tiny`, and Web Speech APIs. |
| **`SEC-01`** | Teacher Auth Bypass | **CRITICAL** | `TeacherLoginView.tsx:54` contained a hardcoded universal PIN bypass (`pinInput.trim() === '1234'`), allowing anyone entering `1234` to access `/teacher` even after a custom PIN was configured. | Removed all hardcoded PINs and universal backdoors. Implemented `src/auth/teacherAuth.ts` using Web Crypto `PBKDF2-HMAC-SHA256` (`210,000` iterations, 16-byte cryptographic random salt, constant-time comparison) and weak/sequential/name-based passcode rejection. |
| **`SEC-02`** | Credential Leakage in QR Packs | **CRITICAL** | `ClassroomEnvironmentConfig` stored `teacherPin` in plaintext in IndexedDB/`localStorage`, and `TeacherAssignmentManager.tsx` embedded `environment: classroomEnv` inside `SABI-PACK` QR codes and `.sabipack.json` homework files distributed to students. | Removed `teacherPin` from `ClassroomEnvironmentConfig` (`src/types/curriculum.ts`, `DEFAULT_CLASSROOM_ENV`) and added `sanitizeClassroomEnvironment()` on DB load/save and `encodeOfflinePack()` / `decodeOfflinePack()` to strip legacy `teacherPin` fields automatically. |
| **`SEC-03`** | Unauthenticated Setup Overwrite | **HIGH** | The `"New Teacher / School Setup"` tab on `/teacher` allowed an unauthenticated user on an already-configured device to overwrite the teacher PIN and immediately enter the Teacher Portal with access to existing learner analytics. | `enrollTeacherAccount()` now refuses enrolment if a credential already exists. Enrolled devices present only **Sign In**, **Offline Recovery Key** (`SABI-XXXX-XXXX-XXXX`, PBKDF2-hashed), or **Re-Enrol Device** (destructive `RESET CLASSROOM` wipe via `wipeProtectedClassroomRecords()` that erases all existing classroom/learner records first). |
| **`SEC-04`** | Brute-Force, Session Expiry & Route Guards | **HIGH** | Static `sessionStorage` flag (`sabistem_teacher_authed_v1 = 'true'`) had no brute-force rate limiting, no inactivity timeout, no mutation-level session checks, and allowed unauthenticated URL query params (`/?state=...`) to overwrite persisted teacher environment settings. | Added persistent progressive lockouts (`30s` at 3 failures, `60s` at 4, `5m` at 5–7, `15m` at 8+), 15-minute inactivity auto-lock + 2-hour max session lifetime, `ensureActiveTeacherSession()` guards on every teacher mutation/export, and blocked URL query-param DB writes when a teacher is enrolled on-device. |
| **`PRIV-01`** | Child Speech Cloud Transmission | **HIGH** | `ReadingLabView.tsx` invoked `window.SpeechRecognition \|\| window.webkitSpeechRecognition` without verifying on-device processing. Standard Chromium `webkitSpeechRecognition` streams microphone audio to external cloud servers. | Created `src/ai/speechPrivacy.ts` (`inspectLocalSpeechRecognition`), blocking `SpeechRecognition` unless `SpeechRecognition.available({ langs, processLocally: true }) === 'available'` and `rec.processLocally === true` are verified, with immediate abort if a `network` error ever fires. |
| **`PRIV-02`** | Unfiltered Cloud TTS & Accent Mismatch | **MEDIUM** | `speakTextOffline` in `orfEngine.ts` selected any matching browser voice regardless of `voice.localService` (allowing cloud TTS requests) and fell back to English voices for Hausa, Yorùbá, and Igbo text. | Added `selectVerifiedLocalVoice()` and `speakTextVerifiedLocal()`, restricting speech synthesis strictly to `voice.localService === true` voices and returning a clear local-voice notice when an OS lacks a local mother-tongue voice. |
| **`PRIV-03`** | Accessible Offline Reading Fallbacks & Minimisation | **MEDIUM** | When microphone recognition was unavailable or denied, learners only had raw transcript typing or pre-baked simulation buttons (which also wrote simulated attempts into learner history). | Added an accessible **Teacher-Assisted / Self-Check Word Tap Grid + Live Timer** (new offline default) alongside **Offline Typed Reading**, isolated calibration examples to non-persisted preview mode, and added `sanitizeOrfAttemptForStorage()` so only numeric WCPM/accuracy metrics are stored. |
| **`OFF-01`** | Bundle Bloat & Uncached 21.6 MB WASM | **HIGH** | `@huggingface/transformers` injected an `877.75 kB` worker into the initial PWA precache (`1,604.57 KiB`) plus an unprecached `21,596.02 kB` (21.6 MB) `.wasm` file (`globIgnores: ['**/*.wasm']`). | Removing the unused ONNX/NLLB worker reduced total PWA precache by **50.7%** to **`791.27 KiB` (`~242 KiB` gzipped)** across 10 self-contained files with zero `.wasm` dependencies. |
| **`OFF-02`** | Storage Quota, Corruption & Schema Drift | **MEDIUM** | `localDb.ts` silently dropped writes on `QuotaExceededError` in fallback mode, did not expose low-storage health to teachers, and could throw if stale/corrupted language codes existed in browser storage. | Added `memoryFallbackStore` emergency session retention, `getStorageHealth()` quota/persistence warnings in `TeacherHubView`, corrupted-JSON recovery, and strict enum validation in `normalizeStudentProfile()` / `sanitizeClassroomEnvironment()`. |
| **`OFF-03`** | Missing CSP & SPA Offline Fallback Config | **MEDIUM** | `vercel.json` lacked a `Content-Security-Policy` enforcing zero third-party network egress, `vite.config.ts` lacked explicit `navigateFallback: '/index.html'`, and `index.html` had legacy `#FAF9F6`/`#047857` theme colors. | Added strict `Content-Security-Policy` (`connect-src 'self'`) and `Permissions-Policy` in `vercel.json`, explicit `navigateFallback: '/index.html'` in `vite.config.ts`, and aligned `index.html` / PWA manifest colors (`#f5f5f7`). |

---

## 3. Updated Dependency, Model & Content Licensing Inventory

Full package versions, upstream URLs, and model evaluations are maintained in [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md). Summary:

- **First-Party Application Code (`src/**` excluding `src/data/**`):** `MIT` ([LICENSE](./LICENSE)).
- **First-Party Curriculum & Multilingual STEM Lexicon (`src/data/**`, `docs/**`):** `CC-BY-4.0` ([DATA_LICENSE.md](./DATA_LICENSE.md)). Original NERDC-aligned educational text; not government-published NERDC material.
- **Production Runtime npm Packages (5 packages, 0 `npm audit --omit=dev` vulnerabilities):**
  - `react@19.3.1` (`MIT`), `react-dom@19.3.1` (`MIT`), `idb@8.0.4` (`ISC`), `lucide-react@0.475.0` (`ISC`), `qrcode@1.5.4` (`MIT`).
- **Build & Test Tooling (`devDependencies`):** `vite@6.4.6` (`MIT`), `@vitejs/plugin-react@4.3.4` (`MIT`), `tailwindcss@4.3.5` (`MIT`), `vite-plugin-pwa@0.21.2` (`MIT`), `workbox-*@7.4.1` (`MIT`), `typescript@5.9.3` (`Apache-2.0`), `vitest@3.2.7` (`MIT`).
- **AI / ML Model Disposition:**
  - `Xenova/nllb-200-distilled-600M` (`CC-BY-NC-4.0`): **Removed completely.**
  - `Helsinki-NLP/opus-mt-en-{ha,yo,ig}`: **Rejected for child-facing bundling** despite `CC-BY-4.0` weight cards due to heavy `JW300` religious corpus training provenance, domain register drift on primary STEM sentences, ~500 MB multi-pair footprint, and missing Nigerian Pidgin (`pcm`).
  - `facebook/m2m100_418M`: Verified `MIT` code, weights, and SentencePiece tokenizer (`CCMatrix`/`CCAligned` web corpora; covers `en`, `ha`, `yo`, `ig`, lacks `pcm`), **not bundled in core PWA** because ~480 MB quantized download + >750 MB WASM RAM exceeds 2 GB RAM Android device budgets. Documented as candidate base checkpoint for future offline teacher-workstation authoring after NERDC domain fine-tuning.
  - **Active Production Translation Engine:** Deterministic 0-MB Unicode-aware STEM Phrase & Glossary Translator (`src/ai/instantTranslator.ts`, `MIT` code + `CC-BY-4.0` data), fixed to handle Unicode diacritic boundaries (`ọ`, `ẹ`, `ṣ`, `ị`, `ụ`, `ƙ`, `ɗ`, `ɓ`), multi-sentence inputs, and 6 Community Minority Language Packs.

---

## 4. Privacy & Security Assessment

1. **Zero Child Speech Exfiltration:**
   - Browser `SpeechRecognition` is disabled by default on all browsers that cannot prove local execution via `SpeechRecognition.available({ langs, processLocally: true }) === 'available'`.
   - Text-to-speech (`speakTextVerifiedLocal`) filters `window.speechSynthesis.getVoices()` strictly to `voice.localService === true` and never calls `speechSynthesis.speak()` with a null/default cloud voice.
   - Zero microphone audio buffers, `MediaRecorder` blobs, or raw spoken child transcripts are stored in memory after scoring or written to IndexedDB / `localStorage`.
2. **Defense-in-Depth Network & Data Minimisation:**
   - Production HTTP headers (`vercel.json`) enforce `Content-Security-Policy: ... connect-src 'self'`, blocking unauthorized outbound `fetch`/`XHR`/`WebSocket` traffic at the browser engine layer.
   - Learner records use pseudonymous classroom aliases (`Learner-KN-01`, etc.); CSV and JSON exports replace internal IDs with sequential `ANON-NG-001` tokens.
3. **Offline Teacher Authentication & Shared-Device Threat Model:**
   - Passcodes (6–64 chars, checked against weak/sequential/repeating/name patterns) and 16-char Crockford Base32 Offline Recovery Keys (`SABI-XXXX-XXXX-XXXX`) are hashed with independent 16-byte salts via Web Crypto `PBKDF2-HMAC-SHA256` (`210,000` iterations).
   - Progressive lockouts persist across both IndexedDB and `localStorage` (merging the stricter counter on read).
   - Active sessions auto-lock after **15 minutes of inactivity** or **2 hours total duration**.
   - **Documented Limitation (Shared Physical Device):** Because SabiSTEM has no remote authentication server, local browser cryptography protects the Teacher Portal against casual student UI navigation, URL manipulation, or passcode guessing—**not** against an adversary with physical OS access and desktop browser DevTools who inspects or clears IndexedDB. This limitation is disclosed directly on `TeacherLoginView` and in `README.md` / `PRIVACY_AND_CHILD_SAFETY.md`.

---

## 5. Verification Evidence: Automated & Desktop Browser vs. Physical Device

### 5.1 Automated Build, Static Analysis & Regression Tests (Executed & Verified)

| Check | Command | Result | Key Metrics / Coverage |
|---|---|---|---|
| TypeScript Strict Check | `npm run typecheck` | **PASS (`0` errors)** | Full `src/**` strict type verification |
| Core Engine Unit Suite | `npm test` (`coreEngines.test.ts`) | **PASS (`17/17`)** | BKT convergence, ORF DP alignment, 9-class NERDC integrity, 5-language `UI_DICT`, Socratic Tutor PII blocks, Non-PII CSV/JSON, QR sync codecs, 37-state mapping |
| Pre-Pilot Security/Privacy/License Suite | `npm test` (`prePilotReadiness.test.ts`) | **PASS (`12/12`)** | Source-tree scan for `nllb`/`Xenova`/`huggingface.co`/`googleapis`, Unicode phrase translation + minority packs, cloud `SpeechRecognition` block, `localService`-only TTS, word-check fallback, `OrfAttempt` sanitisation, `PBKDF2` hashing, weak-PIN rejection, `SABI-PACK` PIN stripping, 3-attempt lockout, 15m/2h session expiry, recovery key rotation, destructive `RESET CLASSROOM` wipe, corrupted JSON + `QuotaExceededError` memory fallback |
| Runtime Dependency CVE Audit | `npm audit --omit=dev` | **PASS (`0` vulnerabilities)** | 5 production dependencies (`react`, `react-dom`, `idb`, `lucide-react`, `qrcode`) |
| Production PWA Build | `npm run build` | **PASS (`5.27s`)** | **10 precache entries (`791.27 KiB` raw / `~242.2 KiB` gzipped)** — down from `1,604.57 KiB` + `21,596.02 kB` `.wasm` |

### 5.2 Desktop Production Preview Browser E2E Verification (Executed & Verified)

Tested against `vite preview` (`http://127.0.0.1:4173`) using fictional data (`Malama Zainab`, `Kura Pilot Primary School`, `Learner-EN-03`):
- **Network Isolation:** `44/44` HTTP requests served from `http://127.0.0.1:4173` (**`0` external requests**).
- **Measured Desktop Timings:** Student `/` reload `205–350 ms`; Teacher `/teacher` reload `313 ms`; Lesson open `425 ms`; Adaptive BKT quiz update `647 ms` (`25% → 64%`, persisted across browser reload).
- **Reading Lab & Speech Privacy UI:** Default `1. Word Check (Offline)` scored `72 WCPM` / `96%` accuracy and persisted across reload; `3. Local Mic` displayed `Cloud Speech Recognition Blocked (Child Voice Privacy Protection)` notice.
- **Translator UI:** Confirmed zero `NLLB-200` buttons; `0 MB Curated Offline Engine (CC-BY-4.0)` translated English ↔ Hausa with concept breakdown.
- **Teacher Auth, QR Roundtrip & Lockout:** Weak passcode `123456` rejected; PBKDF2 enrolment issued one-time `SABI-XXXX-XXXX-XXXX` key; `SABI-PACK` (`2,157` chars) contained zero `teacherPin` fields; student imported `SABI-PACK`, generated `SABI-DONE` (`484` chars), and teacher imported `SABI-DONE` (`79% BKT • 72 WCPM`); clicking **Lock Portal** and entering 3 wrong passcodes triggered the **30-second rate-limit lockout** with `0` console errors on the new bundle.

*(Note: During initial navigation on `127.0.0.1:4173`, a pre-existing Service Worker from an earlier December prototype briefly served a stale pre-Pidgin bundle before Workbox `skipWaiting`/`clientsClaim` activated the new bundle; `normalizeStudentProfile()` and `sanitizeClassroomEnvironment()` were subsequently hardened to validate language/class enums against stale storage schemas.)*

#### Host-Verified Screenshot Evidence — Teacher Portal PBKDF2 Rate-Limit Lockout & Shared-Device Disclosure
![Teacher Portal 30s PBKDF2 Rate-Limit Lockout](./docs/evidence/teacher-portal-pbkdf2-lockout.png)

### 5.3 Physical Low-Cost (~2 GB RAM) Android Device Offline Test Matrix (**PENDING**)

No physical ~2 GB RAM Android device was connected to this Windows build workstation (`adb` unavailable). Per engineering integrity rules, **no physical-device metrics have been estimated or fabricated**. Execute and record the 8 checks below on a target low-cost Android phone (e.g., Tecno Pop / Itel A-series, ~2 GB RAM, Chrome for Android) prior to school deployment:

| Step | Physical 2 GB RAM Android Test Scenario | Status | Measured Value / Notes (To Fill on Device) |
|---|---|---|---|
| 1 | Install PWA (`Add to Home screen`) over mobile data/Wi-Fi; record install size & cold startup time | **PENDING** | Device model, Android/Chrome version, cold start `ms` |
| 2 | Turn **OFF** Mobile Data and Wi-Fi (Airplane Mode ON) | **PENDING** | Confirm `Offline Mode Active` badge in Header |
| 3 | Force-close browser/PWA completely, relaunch from Home Screen icon, open a lesson (`States of Matter` / `Solar Circuits`) | **PENDING** | Confirm full SVG visual aid & interactive lab load offline |
| 4 | Complete 3 Smart Quiz items and 1 offline Reading Lab Word Check; verify BKT & WCPM save | **PENDING** | Record responsiveness & Android memory stability |
| 5 | Enrol teacher on `/teacher`, create assignment `SABI-PACK`, import on student view, return `SABI-DONE` receipt | **PENDING** | Test QR scan / `.sabipack.json` Nearby Share / code paste |
| 6 | Close and restart PWA again while still in Airplane Mode; verify BKT, ORF, assignment, and submission persist | **PENDING** | Confirm IndexedDB durability across cold restarts |
| 7 | Toggle Hausa / Yorùbá / Igbo / Pidgin ↔ English + Community Minority Pack; test local TTS voice availability & fallback notice | **PENDING** | Record which OS local TTS voices exist on target phone |
| 8 | Test low-storage / cache-pressure behavior and interrupted navigation | **PENDING** | Verify `Offline Storage` persistence prompt in `/teacher` |

---

## 6. Reproduction Instructions

```bash
# 1. Switch to the pre-pilot readiness branch
git checkout pre-pilot-readiness

# 2. Install dependencies and verify zero runtime vulnerabilities
npm install
npm audit --omit=dev

# 3. Run strict TypeScript check and all 29 automated regression tests
npm run typecheck
npm test

# 4. Build the offline PWA and start local production preview
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Then open `http://127.0.0.1:4173/` (Student Workspace) and `http://127.0.0.1:4173/teacher` (Teacher Portal).

---

## 7. Remaining Limitations & Pre-Pilot Blockers

1. **Physical 2 GB RAM Android Hardware Sign-Off (`Blocker for Classroom Launch`):** Must be completed using Table 5.3 before distributing devices to pupils.
2. **Certified Mother-Tongue Linguistic Review (`Blocker for Classroom Launch`):** Starter translations in `src/data/` require review by certified Hausa, Yorùbá, Igbo, Nigerian Pidgin, and community minority-language educators (`docs/PILOT_AND_LINGUISTIC_QA_KIT.md`).
3. **OS Local TTS Voice Coverage on Low-Cost Android Phones (`Known Platform Limitation`):** Many budget Android phones ship with an on-device English TTS voice (`localService: true`) and lack pre-installed offline Hausa, Yorùbá, or Igbo OS voices. Because cloud TTS is blocked for child privacy, SabiSTEM displays a clear fallback notice and relies on phonetic guides and teacher/peer read-aloud until a permissively licensed, quantized Nigerian offline TTS pack is developed.
4. **QR Payload Length & Camera Scanning (`Operational Note`):** Single-assignment `SABI-PACK` codes without large embedded custom lessons fit inside a single QR code (`≤ 1,850` chars); multi-lesson custom packs exceed single-QR density and automatically switch `QrCodeCard` to a manifest QR paired with `.sabipack.json` file transfer over Bluetooth / Nearby Share / USB OTG or copy-paste sync codes.
5. **Dev-Only Tooling Advisories (`Non-Runtime`):** `npm audit --omit=dev` reports **0** production runtime vulnerabilities; `npm audit` (including dev/build packages such as `vite`/`esbuild`) reports 6 dev-time advisories that do not ship in `dist/` and can be upgraded in a dedicated tooling bump after Vite/PWA peer compatibility verification.
