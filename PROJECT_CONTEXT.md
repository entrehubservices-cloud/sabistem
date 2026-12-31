# SabiSTEM — Project Context & Coding Agent Handover

## 1. Project Summary

- **Product:** SabiSTEM — Offline-first, mobile-first multilingual STEM & foundational literacy Progressive Web App (PWA) for Nigerian Basic Education (Primary 1–6 & JSS 1–3).
- **Maintainer:** Entrehub Services Ltd (Kaduna State, Nigeria).
- **Repository:** `https://github.com/entrehubservices-cloud/sabistem`
- **Production Domain (Approval-Gated):** `https://sabistem.ng` (`/` Student Workspace, `/teacher` Teacher Portal).
- **Active Redesign Branch:** `ui-ux-redesign` (branched from `main` commit `039a29dd5a962a57ff3a830d4272380f553e9bf1`).
- **Design System Spec:** [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) (WCAG 2.2 AA contrast tokens, 44×44px touch targets, reduced-motion support, bottom nav on mobile, sidebar on desktop).

---

## 2. Architecture & Key File Map

| Layer | File(s) | Responsibility |
|---|---|---|
| **Mobile-First App Shell** | `src/components/AppShell.tsx`, `src/index.css` | Unified responsive navigation: 4-tab Student / 5-tab Teacher bottom bar on mobile (`<768px`), fixed `240px` sidebar on tablet/desktop (`>=768px`), skip link, WCAG 2.2 AA focus rings, zero GPU blur overhead. |
| **Student Interface (`/`)** | `src/components/student/StudentHomeView.tsx`, `StudentLessonsView.tsx`, `StudentProgressView.tsx`, `StudentProfileView.tsx`, `src/components/LessonPlayer.tsx` | Assigned-only home & lesson list (`Continue Learning`, subject/topic sequence), focused 4-step `LessonPlayer` (`Learn` → `Activity` → `Quiz` → `Finish` with `Previous`, `Next`, `Resume`, `Complete` & local save), real progress + `SABI-DONE` receipts, and `SABI-PACK` offline import. |
| **Teacher Interface (`/teacher`)** | `src/components/teacher/TeacherDashboardView.tsx`, `TeacherClassesView.tsx`, `TeacherLessonLibraryView.tsx`, `TeacherReportsView.tsx`, `TeacherSettingsView.tsx` | Authorized-class Dashboard, Class roster & offline `SABI-PACK`/`SABI-DONE` transfer with duplicate prevention, NERDC Lesson Library (`Lower`/`Middle`/`Upper Basic` + Class/Subject/Term/Topic filters + separate Teacher Guides + safe assignment modification/withdrawal), real-record Reports with accessible charts, and Settings. |
| **Data-Layer Access Control & Guides** | `src/data/accessControl.ts`, `src/data/teacherGuides.ts` | Enforces assigned-only student lesson visibility (`canStudentAccessLesson`, `getAssignedLessonsForStudent`), teacher class-scope authorization (`getAuthorizedStudentsForTeacher`), assignment withdrawal without deleting student submissions, duplicate prevention (`mergeUniqueAssignments`, `mergeUniqueSubmissions`), and structured term/topic metadata + separate Teacher Guides. |
| **Teacher Auth & Lockout** | `src/auth/teacherAuth.ts`, `src/components/teacher/TeacherLoginView.tsx` | Web Crypto `PBKDF2-HMAC-SHA256` (`210,000` iterations, 16-byte random salts, constant-time comparison), weak-passcode rejection, progressive retry lockouts (`30s` / `60s` / `5m` / `15m`), one-time `SABI-XXXX-XXXX-XXXX` Offline Recovery Key, 15-minute inactivity auto-lock, and destructive `RESET CLASSROOM` re-enrolment wipe. |
| **Child Speech Privacy & ORF** | `src/ai/speechPrivacy.ts`, `src/ai/orfEngine.ts`, `src/components/ReadingLabView.tsx` | Blocks browser `SpeechRecognition` unless `processLocally === true` is verified; restricts TTS strictly to `voice.localService === true`; enforces data minimisation (`sanitizeOrfAttemptForStorage`); provides offline **Word Check** and **Typed Reading** fallbacks. |
| **Deterministic STEM Translator** | `src/ai/instantTranslator.ts`, `src/components/LexiconTranslatorView.tsx` | 0-MB Unicode-aware curated parallel NERDC STEM phrase & glossary translator across `en`, `ha`, `yo`, `ig`, `pcm` + 6 Community Minority Packs (`CC-BY-4.0`). Zero external model downloads. |
| **Offline Sync & Storage** | `src/storage/localDb.ts`, `src/sync/offlinePackCodec.ts` | IndexedDB -> `localStorage` -> emergency in-memory fallback (`memoryFallbackStore`), quota/health monitoring (`getStorageHealth`), FNV-1a checksummed `SABI-PACK` / `SABI-DONE` exchange (stripping legacy `teacherPin`), and Non-PII CSV/JSON export. |
| **Automated Test Suites** | `src/ai/__tests__/coreEngines.test.ts`, `prePilotReadiness.test.ts`, `uiRedesignAccess.test.ts` | 35 automated Vitest unit & regression tests covering curriculum integrity, licensing boundaries, PBKDF2 auth & lockouts, speech privacy, assigned-only student access, teacher class scoping, withdrawal preservation, deduplication, and offline storage resilience. |

---

## 3. Non-Negotiable Invariants

1. **Assigned-Only Student Access at the Data Layer:** Students must never access unassigned lessons or other classes' records; always gate via `canStudentAccessLesson` and `getAssignedLessonsForStudent`.
2. **Teacher Class-Scope & Safe Assignment Withdrawal:** Teachers only manage authorized classes (`classroomEnv.assignedClasses`), and withdrawing an assignment (`status: 'withdrawn'`) must never delete completed `AssignmentSubmission` records.
3. **Zero Non-Commercial Models & Zero Child Speech Cloud Egress:** Never re-introduce `NLLB-200` (`CC-BY-NC-4.0`), cloud `SpeechRecognition`, cloud TTS, or external CDN/font requests (`connect-src 'self'` CSP in `vercel.json`).
4. **No Hardcoded Teacher PINs:** Maintain PBKDF2-SHA256 enrolment, progressive lockouts, session auto-lock, and `teacherPin` stripping on `SABI-PACK`.
5. **Staging / Approval Gate:** Do **not** merge `ui-ux-redesign` into `main` or deploy to `https://sabistem.ng` without explicit project-owner approval after reviewing staging.

---

## 4. Handover Commands

```bash
git checkout ui-ux-redesign
npm run typecheck
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```
*(On Windows PowerShell with restricted execution policy, use `npm.cmd` and `;` instead of `&&`.)*
