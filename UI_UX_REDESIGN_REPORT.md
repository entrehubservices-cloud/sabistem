# SabiSTEM — UI/UX Redesign Readiness & Rollback Report

**Date:** 2027-01-01  
**Baseline Production Commit (`main`):** `039a29dd5a962a57ff3a830d4272380f553e9bf1` (`039a29d`)  
**Redesign Branch:** `ui-ux-redesign`  
**Design System Specification:** [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)  
**Project Context:** [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md)  

> *Note on Mockups:* No mockup image files were attached in the session workspace (`.user_uploaded` contained only the previously submitted pitch video). The redesign follows the exact functional, structural, accessibility, and mobile-first specifications defined in the UI/UX Redesign Master Prompt.

---

## 1. Before-and-After UI/UX Comparison

| Area | Before (`039a29d`) | After (`ui-ux-redesign`) |
|---|---|---|
| **Mobile Navigation (`<768px`)** | Top sticky header with multi-row wrapped controls and horizontally scrolling nav tabs. | Thumb-friendly fixed **Bottom Navigation Bar** (`64px`, `44×44px+` touch targets): 4 tabs for Students (`Home`, `My Lessons`, `Progress`, `Profile`), 5 tabs for Teachers (`Dashboard`, `Classes`, `Library`, `Reports`, `Settings`). Zero horizontal scrolling. |
| **Desktop / Tablet Navigation (`>=768px`)** | Top header bar only with wide multi-widget row. | Calm fixed left sidebar (`240px`) + uncluttered content canvas (`max-w-4xl`) + offline status pill. |
| **Visual Surfaces & Low-RAM Performance** | Heavy `backdrop-filter: blur(20px)` glass nav & layered shadows. | Flat crisp `#F7F8FA` ground + `#FFFFFF` surfaces with `#E2E8F0` hairline borders, `#0F766E` SabiSTEM brand teal, `#1D4ED8` action blue, zero GPU blur overhead for 2 GB RAM Android phones, and full `@media (prefers-reduced-motion: reduce)`. |
| **Student Lesson Visibility** | Students could browse all 19 lessons across classes via a class picker on `/`. | **Data-layer enforced assigned-only access** (`src/data/accessControl.ts`): Students see ONLY active lessons assigned to their class by their teacher, organized by Subject → Topic → Sequence, with a prominent **Continue Learning** resume button. |
| **Lesson Player Flow** | Long single-scroll page mixing visual aid, explanation, lab, and quiz simultaneously. | **One focused activity at a time** (`Step 1: Learn` → `Step 2: Activity` → `Step 3: Quiz` → `Step 4: Finish`), with `Previous`, `Next`, `Resume` (persisted step index), `Complete`, and local offline save confirmation. |
| **Teacher Classroom Workflow** | 4 sub-tabs inside a single dense `TeacherHubView`; no dedicated Lesson Library preview, no separate Teacher Guides, no assignment withdrawal. | Dedicated 5-tab Teacher App: **Dashboard** (My Classes, Active Assignments, Students Needing Attention, Recent Activity, Quick Actions), **Classes** (authorized-class roster + `SABI-PACK`/`SABI-DONE` with duplicate prevention), **Lesson Library** (Lower/Middle/Upper Basic + Class/Subject/Term/Topic filters + **Separate Teacher Guides** + safe assignment withdrawal preserving completed student records), **Reports** (real-record filters, `Submitted`/`Pending`/`Unavailable` badges, accessible bar charts, Non-PII CSV/JSON), and **Settings**. |
| **Offline Transfer Integrity** | Repeated `SABI-PACK` or `SABI-DONE` imports could overwrite or duplicate records. | `mergeUniqueAssignments`, `mergeUniqueLessons`, and `mergeUniqueSubmissions` prevent duplicates by ID and semantic key (`assignmentId::studentId::submittedAt`) with clear UI feedback. |

---

## 2. Verification & Automated Regression Coverage

- **TypeScript Strict Check:** `npm run typecheck` (`tsc --noEmit`) — **0 errors**
- **Automated Vitest Regression Suites (`35/35` passing across 3 files):**
  - `src/ai/__tests__/coreEngines.test.ts` (`17/17`): BKT convergence, ORF alignment, 19 NERDC modules, 5-language `UI_DICT`, Socratic Tutor child safety, Non-PII exports, QR codecs, 37-state mapping.
  - `src/ai/__tests__/prePilotReadiness.test.ts` (`12/12`): Zero `CC-BY-NC` / `NLLB-200` / external CDN references, cloud `SpeechRecognition` block, `localService`-only TTS, `PBKDF2-SHA256` enrolment & 30s/60s/5m/15m lockouts, 15m/2h session expiry, `SABI-PACK` `teacherPin` stripping, destructive `RESET CLASSROOM` wipe, `QuotaExceededError` memory fallback.
  - `src/ai/__tests__/uiRedesignAccess.test.ts` (`6/6`): Assigned-only student access at the data layer, assignment withdrawal preserving completed student submissions, `Continue Learning` step resume, teacher authorized-class scoping, offline `SABI-PACK`/`SABI-DONE` duplicate prevention, and complete term/topic metadata + separate Teacher Guides across all 19 NERDC lessons.
- **Security & Licensing Preserved:** Zero `NLLB-200` (`CC-BY-NC-4.0`), zero cloud child-speech upload, PBKDF2-SHA256 teacher login gate intact, strict `connect-src 'self'` CSP in `vercel.json`.

---

## 3. Remaining Limitations

1. **Physical 2 GB RAM Android Phone Field Metrics:** Hardware-specific cold startup and memory telemetry should be verified on a physical ~2 GB RAM Android phone after deployment.
2. **Mother-Tongue Educator Linguistic QA:** Starter translations in `src/data/` still require native-speaker teacher sign-off (`docs/PILOT_AND_LINGUISTIC_QA_KIT.md`) before broad school rollout.
3. **OS Local TTS Voice Availability:** Budget Android devices often ship with local English voices only; Hausa, Yorùbá, and Igbo read-aloud gracefully display an offline notice rather than falling back to cloud TTS.

---

## 4. Safe Rollback Plan

If any issue is observed after deploying the redesigned UI/UX to production (`https://sabistem.ng`), roll back in under 60 seconds with zero data loss (IndexedDB schema `sabistem-offline-db` v3 is 100% backward-compatible with `039a29d`):

1. **Instant Vercel Production Rollback:**
   - In Vercel Dashboard (Project `sabistem`, `prj_Wx4ALmiHdrvkraJgBMqmqxiEcPde`) or via Vercel CLI/MCP, promote prior verified production deployment **`dpl_4KuUx4aDQZ7uFdqUxZf4axKwNrVx`** (commit `039a29d`).
2. **Git Rollback on `main`:**
   ```bash
   git checkout main
   git revert --no-edit <REDESIGN_MERGE_COMMIT_SHA>
   git push origin main
   ```
3. **Client Service Worker Recovery:** Because `vite.config.ts` uses Workbox `skipWaiting: true` and `clientsClaim: true` with `Cache-Control: public, max-age=0, must-revalidate` on `sw.js`, connected devices automatically receive the rolled-back bundle on next page reload without clearing IndexedDB learner progress.
