# Third-Party Licenses, Content Attribution & AI Model Inventory

This document distinguishes SabiSTEM's original first-party software and educational content from all third-party libraries, runtime dependencies, browser APIs, and evaluated AI/ML models.

---

## 1. First-Party Licensing Boundaries

| Component Scope | Path(s) | SPDX License | Commercial Use | Notes |
|---|---|---|---|---|
| **SabiSTEM Application Source Code** | `src/**` (excluding `src/data/**`), `vite.config.ts`, `index.html`, `public/**` | `MIT` ([LICENSE](./LICENSE)) | Yes | Original TypeScript/React PWA, BKT probabilistic engine, ORF DP alignment engine, PBKDF2 teacher auth, offline QR sync codec, and SVG STEM labs. |
| **SabiSTEM Original Curriculum & Multilingual STEM Lexicon** | `src/data/**`, `docs/**` | `CC-BY-4.0` ([DATA_LICENSE.md](./DATA_LICENSE.md)) | Yes (with attribution) | Original 19-module NERDC-aligned P1–JSS3 lesson explanations, reading passages, 5-language STEM glossary (`en`, `ha`, `yo`, `ig`, `pcm`), and 6 Community Minority Language Packs (`urhobo`, `ibibio`, `edo`, `fulfulde`, `kanuri`, `tiv`). *Not official NERDC government publications; syllabus topic alignment only.* |

---

## 2. Runtime & Build-Time Software Dependencies

All direct npm dependencies bundled into or used to build SabiSTEM carry OSI-approved permissive open-source licenses (`MIT`, `ISC`, or `Apache-2.0`) compatible with commercial and Digital Public Good (DPG) distribution.

### 2.1 Production Runtime Dependencies (`dependencies`)

| Package | Installed Version | SPDX License | Upstream Repository | Role in SabiSTEM |
|---|---|---|---|---|
| `react` | `19.3.1` | `MIT` | https://github.com/facebook/react | Core UI component tree |
| `react-dom` | `19.3.1` | `MIT` | https://github.com/facebook/react | DOM rendering |
| `idb` | `8.0.4` | `ISC` | https://github.com/jakearchibald/idb | Promise wrapper over browser IndexedDB |
| `lucide-react` | `0.475.0` | `ISC` | https://github.com/lucide-icons/lucide | Clean SVG line iconography |
| `qrcode` | `1.5.4` | `MIT` | https://github.com/soldair/node-qrcode | Local SVG QR generation for `SABI-PACK` & `SABI-DONE` |

### 2.2 Development, Build & PWA Tooling (`devDependencies`)

| Package | Installed Version | SPDX License | Upstream Repository | Role in SabiSTEM |
|---|---|---|---|---|
| `vite` | `6.4.6` | `MIT` | https://github.com/vitejs/vite | ES module bundler and dev/preview server |
| `@vitejs/plugin-react` | `4.3.4` | `MIT` | https://github.com/vitejs/vite-plugin-react | React Fast Refresh & JSX transform |
| `tailwindcss` / `@tailwindcss/vite` | `4.3.5` | `MIT` | https://github.com/tailwindlabs/tailwindcss | Utility CSS compilation (bundled locally; zero CDN) |
| `vite-plugin-pwa` | `0.21.2` | `MIT` | https://github.com/vite-pwa/vite-plugin-pwa | PWA manifest & Service Worker generation |
| `workbox-build` / `workbox-window` | `7.4.1` | `MIT` | https://github.com/GoogleChrome/workbox | Offline Service Worker precaching (`dist/sw.js`) |
| `typescript` | `5.9.3` | `Apache-2.0` | https://github.com/microsoft/TypeScript | Static type checking |
| `vitest` | `3.2.7` | `MIT` | https://github.com/vitest-dev/vitest | Automated unit & regression test runner |

### 2.3 Fonts, Icons & Static Assets

- **Typography:** System UI font stack (`-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Helvetica Neue', system-ui, sans-serif` and `ui-monospace`). **Zero external Google Fonts CDN requests or third-party font files.**
- **App Icons & Visual Aids:** `public/favicon.svg`, `public/icon.svg`, and `src/components/visuals/LessonVisualAid.tsx` are 100% first-party inline/static SVGs created for SabiSTEM (`MIT` / `CC-BY-4.0`).

---

## 3. AI / ML Model & Speech Engine Audit Inventory

During the Pre-Pilot Readiness Audit, every AI/ML model and browser speech capability was audited across **model weights license**, **tokenizer license**, **training dataset provenance**, **Nigerian language coverage (`en`, `ha`, `yo`, `ig`, `pcm`)**, **commercial-use permission**, and **2 GB RAM Android offline feasibility**.

| Model / Engine | Upstream Source | Code License | Weights & Tokenizer License | Training Data & Provenance | Commercial Use Permitted? | SabiSTEM Production Status |
|---|---|---|---|---|---|---|
| **Curated STEM Glossary & Compositional Phrase Engine** (`src/ai/instantTranslator.ts`) | First-party SabiSTEM | `MIT` | `CC-BY-4.0` dataset (0 MB extra download) | Original NERDC-aligned parallel sentences + curated glossary (`en`, `ha`, `yo`, `ig`, `pcm` + 6 minority packs) | **Yes** | **ACTIVE DEFAULT (Bundled Offline)** |
| **Bayesian Knowledge Tracing (BKT)** (`src/ai/bktEngine.ts`) | First-party analytical model (Corbett & Anderson, 1995 equations) | `MIT` | Analytical parameters (`pInit`, `pTransit`, `pSlip`, `pGuess`) — `MIT` | No child training corpus; deterministic probabilistic math | **Yes** | **ACTIVE DEFAULT (Bundled Offline)** |
| **ORF Sequence Alignment Engine** (`src/ai/orfEngine.ts`) | First-party dynamic-programming word alignment | `MIT` | N/A (algorithmic) | No child speech corpus | **Yes** | **ACTIVE DEFAULT (Bundled Offline)** |
| **Child-Safe Socratic Tutor** (`src/ai/socraticTutor.ts`) | First-party TF-IDF retrieval + safety regex guardrails | `MIT` | First-party `CC-BY-4.0` curriculum index | SabiSTEM lesson & lexicon corpus only | **Yes** | **ACTIVE DEFAULT (Bundled Offline)** |
| **`Xenova/nllb-200-distilled-600M`** (`facebook/nllb-200-distilled-600M`) | Meta AI / Xenova ONNX | Transformers.js: `Apache-2.0` | **Weights: `CC-BY-NC-4.0` (Non-Commercial)**; SentencePiece tokenizer | NLLB-Seed, Flores-200, mined web data | **NO (`NC` restriction)** | **REMOVED** from codebase, dependencies, worker, and UI. |
| **`Helsinki-NLP/opus-mt-en-{ha,yo,ig}`** | University of Helsinki (MarianNMT / OPUS-MT) | `MIT` / `Apache-2.0` | Model cards: `CC-BY-4.0` / `Apache-2.0` | Heavily reliant on **JW300** (crawled religious publications with restrictive underlying copyright) + OPUS; lacks `pcm` | **Ambiguous dataset provenance** | **NOT SELECTED** — rejected for child-facing bundling due to JW300 provenance risk, religious domain register bias on STEM prompts, ~500 MB multi-pair size, and missing `pcm`. |
| **`facebook/m2m100_418M`** (`Xenova/m2m100_418M`) | Meta AI Fairseq | `MIT` | **Weights & SentencePiece tokenizer: `MIT`** | CCMatrix & CCAligned CommonCrawl web bitext; covers `en`, `ha`, `yo`, `ig` (lacks `pcm`) | **Yes (`MIT`)** | **NOT BUNDLED BY DEFAULT** — ~480 MB quantized download and >750 MB WASM RAM exceed 2 GB Android offline budget and risk unverified STEM translations for children. Documented as candidate base model for future offline teacher-workstation authoring after NERDC fine-tuning. |
| **`Xenova/whisper-tiny`** (`openai/whisper-tiny`) | OpenAI | `MIT` | **Weights & BPE tokenizer: `MIT` / `Apache-2.0`** | 680k hrs multilingual audio (weak zero-shot accuracy on Nigerian child speech in `ha`/`yo`/`ig`) | **Yes** | **NOT BUNDLED IN CORE PWA** — removed unused `@huggingface/transformers` worker from core bundle (saving 878 KB JS + 21.6 MB WASM) pending Nigerian child-speech fine-tuning & evaluation. |
| **Browser Web Speech API (`SpeechRecognition` / `speechSynthesis`)** | Host OS / Browser Vendor | W3C Web API | Proprietary OS/Browser vendor runtime | Vendor-specific | Platform API | **STRICTLY GATED** — `SpeechRecognition` is **blocked** unless verified on-device (`processLocally === true`); TTS selects `voice.localService === true` voices only. |
