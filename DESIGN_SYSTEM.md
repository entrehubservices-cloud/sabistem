# SabiSTEM Design System & Accessibility Specification

**Version:** 2.0 (Mobile-First Basic Education Redesign)  
**Target Devices:** Low-cost Android phones (2 GB RAM, 360×800px), iPhones, 7–10" classroom tablets, and desktop monitors.  
**Accessibility Target:** WCAG 2.2 Level AA.

---

## 1. Design Principles

1. **Clarity Over Decoration:** Every screen serves one clear educational or classroom-management purpose. Zero decorative gradients, zero glass/blur chrome overhead on low-RAM mobile GPUs, zero emoji clutter, and zero generic marketing filler copy.
2. **Thumb-First Mobile Navigation:** Bottom navigation bar (`64px` height) on mobile (`<768px`) with 4 items for Students and 5 items for Teachers; clean fixed left sidebar (`240px`) on tablet/desktop (`≥768px`). Zero horizontal scrolling.
3. **One Activity at a Time (Student Flow):** Lessons progress through discrete, focused steps (`Overview & Visual` → `Interactive Lab` → `Reading Practice` → `Quiz` → `Summary`) with explicit `Previous`, `Next`, `Resume`, and `Complete` controls.
4. **Honest Offline & Record State:** Always distinguish **Downloaded / Ready Offline**, **Pending Transfer**, **Transferred / Submitted**, and **No Record Yet**. Never imply cloud real-time sync when offline.

---

## 2. Color Tokens (WCAG 2.2 AA Verified Contrast)

| Token | Hex | Usage | Contrast vs `#FFFFFF` |
|---|---|---|---|
| `--sabi-bg` | `#F7F8FA` | App ground canvas | — |
| `--sabi-surface` | `#FFFFFF` | Primary cards, panels, sheets | — |
| `--sabi-surface-subtle` | `#F1F5F9` | Secondary tinted surfaces, table headers | — |
| `--sabi-border` | `#CBD5E1` | Interactive input borders | — |
| `--sabi-border-subtle` | `#E2E8F0` | Structural dividers & card borders | — |
| `--sabi-ink` | `#0F172A` | Primary headings & body text | **17.9 : 1** (AAA) |
| `--sabi-ink-muted` | `#475569` | Secondary descriptions & metadata | **7.6 : 1** (AAA) |
| `--sabi-brand` | `#0F766E` | SabiSTEM primary brand accent (Teal-700) | **5.4 : 1** (AA) |
| `--sabi-brand-hover` | `#115E59` | Brand hover/active state | **7.6 : 1** (AAA) |
| `--sabi-brand-soft` | `#F0FDFA` | Selected learning state surface | — |
| `--sabi-action` | `#1D4ED8` | Primary interactive CTA / links (Blue-700) | **6.7 : 1** (AA+) |
| `--sabi-action-hover` | `#1E40AF` | Primary CTA hover | **8.6 : 1** (AAA) |
| `--sabi-success` | `#15803D` | Completed / fluent / offline ready | **5.1 : 1** (AA) |
| `--sabi-warning` | `#B45309` | Pending transfer / needs attention | **5.0 : 1** (AA) |
| `--sabi-danger` | `#B91C1C` | Error / destructive action / locked | **6.5 : 1** (AA+) |

---

## 3. Typography & Spacing Scale

- **Font Stack:** System UI sans-serif (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif`) and `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`. **Zero external webfont downloads.**
- **Type Scale:**
  - Page Title (`h1`): `22px` mobile / `26px` desktop, `font-bold`, `leading-tight`
  - Section Heading (`h2`): `18px`, `font-bold`, `leading-snug`
  - Card Heading (`h3`): `15px–16px`, `font-semibold`
  - Body Text: `15px` (lessons & reading passages `16px`, `leading-[1.7]`), never below `12px` for metadata
  - Numeric Metrics: `font-variant-numeric: tabular-nums`
- **Spacing:** `4px` base unit (`p-4` = `16px` mobile cards, `p-5` = `20px` desktop panels, `gap-4` = `16px` stack rhythm).
- **Border Radius:** `12px` cards/panels, `10px` inputs/buttons, `9999px` status badges.

---

## 4. Accessibility & Interaction Rules (WCAG 2.2 AA)

- **Touch Targets:** Every interactive button, nav item, tab, and selectable control has `min-height: 44px` and `min-width: 44px` (`min-h-[44px]`).
- **Keyboard & Focus:** Visible `2px solid #1D4ED8` `outline-offset: 2px` focus ring (`:focus-visible`) on all interactive controls; Skip-to-main-content link (`<a href="#main-content">`).
- **Semantic Landmarks & ARIA:** Proper `<header>`, `<nav aria-label="...">`, `<main id="main-content">`, `role="progressbar"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax`, and `aria-live="polite"` status announcements.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` disables all CSS transitions and SVG animations cleanly.
- **Zero Backdrop Blur on Mobile Shell:** Replaces `backdrop-filter: blur(20px)` with solid crisp `#FFFFFF` headers/bars for smooth scrolling on 2 GB RAM Android GPUs.

---

## 5. Role-Separated Navigation Architecture

### Student App (`/`)
- **4 Primary Tabs:** `Home` · `My Lessons` · `Progress` · `Profile`
- **Strict Scope:** Students see ONLY lessons assigned to their class by their teacher, their own local progress, and offline transfer tools (`SABI-PACK` / `SABI-DONE`). No admin controls or other classes' records.

### Teacher App (`/teacher`, PBKDF2-SHA256 Authenticated)
- **5 Primary Tabs:** `Dashboard` · `Classes` · `Lesson Library` · `Reports` · `Settings`
- **Strict Scope:** Teachers manage ONLY their authorized classes, browse & preview the NERDC curriculum with separate Teacher Guides, assign/modify/withdraw lessons without deleting completed student submissions, and inspect real-record reports with offline status clarity.
