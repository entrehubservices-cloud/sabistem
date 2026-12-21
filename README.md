# SabiSTEM — Offline Open-Source Multilingual Edge-AI STEM & Literacy Bridge

**SabiSTEM** is an open-source, 100% offline-first Progressive Web App (PWA) built to close Nigeria's foundational literacy and STEM learning gap from **North to South** (**Hausa, Yorùbá, Igbo, Nigerian Pidgin, and English** plus **6 extensible Community Minority Language Packs**) across all **9 classes of Nigeria's Revised NERDC Basic Education Curriculum (Primary 1–6 & JSS 1–3)** and all **36 states + FCT Abuja**.

> Built as a candidate **Digital Public Good (DPG)** for the **UNICEF Venture Fund (Call for Open Source Frontier Tech Solutions)**.

---

## The Problem We Solve in Nigeria
1. **Learning Poverty & North–South Divide:** According to UNICEF Nigeria assessments, only ~25% of Nigerian children attain foundational literacy and numeracy by age 14, with Grade 5 functional literacy ranging from ~89% in Lagos to ~14% in northern states like Sokoto, and ~10.5M+ out-of-school children concentrated heavily in Northern Nigeria.
2. **The 2025 English-Medium Policy Transition Gap:** Following Nigeria's 2025 reinstatement of English as the official medium of instruction from Primary 1 upward, millions of children who speak **Hausa, Yorùbá, or Igbo** at home face a steep comprehension barrier in STEM classrooms—turning Science, Mathematics, and Digital Technologies into rote memorization.
3. **Connectivity & Cost Barriers:** Rural schools and low-cost Android devices lack reliable internet or cloud budgets for commercial AI tutors.

---

## How SabiSTEM Works (100% Offline Edge-AI)
- **9-Class NERDC Curriculum Graph (P1–JSS3, 19 Core Modules):** Covers Lower Basic (P1–P3), Middle Basic (P4–P6), and Upper Basic (JSS1–JSS3) across Mathematics, Basic/Intermediate Science, Digital Technologies, Green STEM Trade Foundations (Solar PV), and **JSS 3 Robotics & Autonomous Systems**.
- **State-Scoped Translanguaging Bridge (37 States / 6 Geopolitical Zones):** Registers each student tablet to its Nigerian state (e.g., Kano → **Hausa | English**, Delta/Rivers → **Nigerian Pidgin | English**, Oyo → **Yorùbá | English**, Enugu → **Igbo | English**) so learners see only their local language + English without unrelated tribal clutter, plus optional **Community Minority Language Packs** (`Urhobo`, `Ibibio / Efik`, `Edo`, `Fulfulde`, `Kanuri`, `Tiv`).
- **Teacher Studio & 3-Channel Offline Tablet Sync:** Teachers author localized village STEM lessons, assign homework, and distribute **QR codes (`SABI-PACK:...`)** or `.sabipack.json` files offline to student tablets; students practice at home and return **offline completion receipts (`SABI-DONE:...` / `.sabidone.json`)**.
- **Animated SVG Visual Aids + 8 Interactive Visual STEM Labs:** Every lesson ships with an animated SVG diagram (`LessonVisualAid`) and hands-on lab—including the live **Autonomous Solar Agri-Bot Robotics Demo Lab**, Naira & Fraction Slicer, Solar PV & Electric Circuit Simulator, States of Matter Particle Lab, 8-Bit Binary & Logic Gate Explorer, Geometry & Pythagoras Triangle Lab, Clickable Plant & Living Cell Explorer, and Community Rainfall Bar Chart Lab.
- **On-Device Frontier AI / ML Engines:**
  1. **Bayesian Knowledge Tracing (`src/ai/bktEngine.ts`):** Tracks per-topic mastery $P(L_t)$ and prerequisite readiness across the NERDC graph.
  2. **Oral Reading Fluency Engine (`src/ai/orfEngine.ts`):** Measures Words Correct Per Minute (WCPM), accuracy %, and word-by-word substitutions/omissions via dynamic programming alignment.
  3. **Edge-AI Web Worker (`src/ai/edgeAiWorker.ts`):** Runs quantized ONNX models (`Xenova/nllb-200-distilled-600M` and `Xenova/whisper-tiny`) via `@huggingface/transformers` (WebGPU → WASM fallback) + an instant **0 MB** curated STEM glossary translator across EN, HA, YO, IG, and PCM.
  4. **Child-Safe Socratic AI Tutor (`src/ai/socraticTutor.ts`):** Offline TF-IDF semantic retrieval + strict **UNICEF Guidance on AI and Children v3.0 (Dec 2025)** safety guardrails.

---

## Digital Public Goods (DPG) 9-Indicator Alignment
| DPG Indicator | SabiSTEM Implementation |
|---|---|
| 1. Relevance to SDGs | Directly advances **SDG 4** (Quality Education) & **SDG 10** (Reduced Inequalities). |
| 2. Use of Approved Open Licenses | **MIT** (`LICENSE`) for software; **CC-BY-4.0** (`DATA_LICENSE.md`) for STEM lexicon & curriculum data. |
| 3. Clear Ownership | Open-source stewardship documented in repo & `CONTRIBUTING.md`. |
| 4. Platform Independence | Standard web PWA + ONNX Runtime Web; runs on low-end Android, Linux, Windows, macOS with zero cloud lock-in. |
| 5. Documentation | Complete architecture, setup, curriculum mapping, and API docs. |
| 6. Mechanism for Extracting Non-PII Data | One-click **Non-PII CSV** & **DPG JSON** export in Teacher & Impact Hub. |
| 7. Adherence to Privacy & Laws | Zero-PII local IndexedDB storage; aligns with Nigeria Data Protection Act (NDPA). |
| 8. Adherence to Standards & Best Practices | NERDC 9-Year Basic Education Curriculum + EGRA ORF benchmarks + Principles for Digital Development. |
| 9. Do No Harm by Design | Explicitly implements **UNICEF Guidance on AI and Children v3.0 (Dec 2025)** (`PRIVACY_AND_CHILD_SAFETY.md`). |

---

## Quickstart (Local Development)
```bash
npm install
npm run typecheck
npm test
npm run build
npm run preview
```
*(On Windows PowerShell with restricted script policy, run `npm.cmd` instead of `npm`.)*
