# Changelog

All notable changes to **SabiSTEM** are documented in this file.

## [0.2.0-pre-pilot] — 2026-12-31 (Branch: `pre-pilot-readiness`)

### Licensing & Dependencies
- **Removed `CC-BY-NC-4.0` Model Dependency:** Eliminated `Xenova/nllb-200-distilled-600M` (`src/ai/edgeAiWorker.ts`, `src/ai/edgeAiClient.ts`, `LexiconTranslatorView.tsx`, and `vite.config.ts` `huggingface.co` runtime caching) and uninstalled `@huggingface/transformers` (-42 transitive npm packages; 0 runtime `npm audit` vulnerabilities).
- **Reduced Offline Install Size by >50%:** Cut Workbox PWA precache from `1,604.57 KiB` (+ `21.6 MB` external ONNX `.wasm`) down to **`790.88 KiB` (`~242 KiB` gzipped)** with zero `.wasm` runtime dependency and zero external network calls.
- **Strengthened Curated Local Translator (`src/ai/instantTranslator.ts`):** Expanded parallel NERDC STEM sentences, added 65+ classroom grammar/unit/question phrasebook entries, added multi-sentence splitting, fixed Unicode diacritic word-boundary matching for Hausa/Yorùbá/Igbo, and integrated Community Minority Language Pack concept breakdowns.
- **Added `THIRD_PARTY_LICENSES.md`:** Documented first-party `MIT` code vs `CC-BY-4.0` educational content, all npm dependency licenses, and the full multilingual AI model licensing evaluation (`NLLB-200`, `OPUS-MT` / JW300 provenance analysis, `M2M100-418M`, `Whisper-tiny`, and browser speech APIs).

### Child Speech Privacy (`src/ai/speechPrivacy.ts`, `src/ai/orfEngine.ts`, `src/components/ReadingLabView.tsx`)
- **Blocked Unverified Cloud Speech Recognition:** Browser `SpeechRecognition` / `webkitSpeechRecognition` is now disabled unless W3C on-device processing (`SpeechRecognition.available({ langs, processLocally: true }) === 'available'` with `rec.processLocally = true`) is explicitly verified, preventing silent transmission of children's voices to cloud servers.
- **Local-Only TTS Voices:** Restricted `speakTextVerifiedLocal` / `speakTextOffline` strictly to `voice.localService === true` voices and eliminated English-voice fallback on Hausa, Yorùbá, and Igbo passages.
- **Offline Accessible Assessment Fallbacks:** Added interactive **Teacher-Assisted / Self-Check Word Tap + Live Reading Timer** (new default offline mode) and **Offline Typed Reading** assessment, plus `sanitizeOrfAttemptForStorage` to guarantee zero audio recordings or raw child transcripts are persisted.

### Teacher Access Security (`src/auth/teacherAuth.ts`, `TeacherLoginView.tsx`, `App.tsx`)
- **Removed Hardcoded `1234` PIN & QR Credential Leak:** Removed universal `1234` bypass, removed `teacherPin` from `ClassroomEnvironmentConfig`, and added automatic `teacherPin` stripping on `loadClassroomEnvironment` and `SABI-PACK` encode/decode.
- **PBKDF2-SHA256 Teacher Enrolment & Lockouts:** Implemented per-device Teacher ID + strong 6+ character passcode hashing via Web Crypto `PBKDF2-HMAC-SHA256` (`210,000` iterations, 16-byte random salt, constant-time comparison), weak/common/name-based passcode rejection, and progressive retry lockouts (`30s` at 3 failures, `60s` at 4, `5m` at 5–7, `15m` at 8+).
- **Offline Recovery Key & Destructive Re-Enrolment:** Added one-time `SABI-XXXX-XXXX-XXXX` Offline Recovery Key rotation and destructive `RESET CLASSROOM` factory reset that wipes all local classroom records before allowing unauthenticated re-enrolment.
- **Session Auto-Lock & Route Guards:** Replaced static `sessionStorage` boolean with expiring session tokens (15-minute inactivity auto-lock + 2-hour max lifetime), `ensureActiveTeacherSession()` guards on every teacher mutation/export, URL query-param write protection on enrolled teacher devices, and honest shared-device security notices.

### Offline Resilience, CSP & Verification
- **Storage & Schema Hardening (`src/storage/localDb.ts`):** Added emergency in-memory fallback (`memoryFallbackStore`) on `QuotaExceededError` or blocked storage, corrupted-JSON recovery, enum normalization against stale schemas, and live `getStorageHealth()` diagnostics in `TeacherHubView`.
- **Strict CSP & Workbox Navigation Fallback:** Added `navigateFallback: '/index.html'` in `vite.config.ts` and `Content-Security-Policy` (`connect-src 'self'`) in `vercel.json`.
- **Automated Regression Suite:** Added `src/ai/__tests__/prePilotReadiness.test.ts` (29/29 total tests passing across 2 suites).

---

## [0.1.0] — 2026-12-26 (`330db27`)
- Initial public prototype with 19 NERDC P1–JSS3 STEM modules, 37-state regional language scoping (`en`, `ha`, `yo`, `ig`, `pcm` + 6 community minority packs), 8 interactive STEM labs, animated SVG visual aids, separate `/` and `/teacher` portals, Apple Liquid Glass UI, and offline `SABI-PACK` / `SABI-DONE` QR sync.
