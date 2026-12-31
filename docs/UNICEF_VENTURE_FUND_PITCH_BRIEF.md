# UNICEF Venture Fund Application Brief — SabiSTEM

**Deadline:** 11:59 PM (CET), 31st January 2027  
**Track:** Open Source Frontier Technology Solutions (Up to US$100,000 Equity-Free Seed Funding)

---

## 1. Expression of Interest (EOI) Core Answers

### Problem Statement
Nigeria faces one of the world's most acute learning poverty crises: roughly **10.5 million+ children** are out of school (over 66% in Northern Nigeria) and only **~25%** of schoolchildren achieve foundational literacy and numeracy by age 14 (with Grade 5 functional literacy dropping from ~89% in Lagos to ~14% in Sokoto). In 2025, Nigeria reinstated **English as the sole official medium of instruction from Primary 1 upward**, creating a severe language-transition barrier for tens of millions of **Hausa, Yorùbá, and Igbo**-speaking children trying to grasp foundational **STEM** (Science, Technology, Engineering, and Mathematics) concepts—especially in classrooms with 1:60+ teacher-student ratios and unreliable internet.

### Proposed Solution & Frontier Technology
**SabiSTEM** is a **100% offline-first Progressive Web App (PWA)** combining **three frontier Edge-AI engines** inside the browser/device:
1. **Bayesian Knowledge Tracing (BKT)** over Nigeria's **Revised 2024/2025 NERDC 9-Year Basic Education Curriculum (Primary 1–6 & JSS 1–3)**, dynamically modeling each child's STEM mastery $P(L_t)$ across prerequisites.
2. **Offline Oral Reading Fluency (ORF) & Privacy-First Assessment Engine** calculating Words Correct Per Minute (WCPM) and dynamic-programming word-level error diagnostics via offline Teacher-Assisted Word Check, Typed Reading, and verified-only on-device speech APIs (`processLocally === true` / `localService === true`, zero cloud voice transmission, zero audio retention).
3. **State-Scoped North–South Translanguaging Bridge (English ↔ Hausa / Yorùbá / Igbo / Nigerian Pidgin + 6 Community Minority Packs)** across all **36 Nigerian states + FCT Abuja**, powered by a zero-MB deterministic CC-BY-4.0 STEM Phrase & Lexicon Engine (`Urhobo`, `Ibibio / Efik`, `Edo`, `Fulfulde`, `Kanuri`, `Tiv` community packs) + a **Child-Safe Socratic AI Tutor** aligned to **UNICEF Guidance on AI and Children v3.0 (Dec 2025)**.
4. **Teacher Studio & Offline Classroom Sync (`SABI-PACK` / `SABI-DONE`):** Teachers author localized village STEM lessons with animated SVG visual aids and 8 interactive STEM labs (including a live **JSS 3 Autonomous Solar Agri-Bot Robotics Lab**), push practice assignments via QR code or `.sabipack.json` to student tablets without internet, and collect offline homework completion receipts.

### Open Source & DPG Commitment
- **Software License:** MIT (`LICENSE`)
- **Curriculum & Lexicon Dataset License:** Creative Commons Attribution 4.0 (`DATA_LICENSE.md`)
- **Zero-PII Architecture:** Local IndexedDB persistence with one-click anonymized EMIS CSV/DPG JSON export.

---

## 2. 2-Minute Pitch Video Script

- **0:00–0:25 (The Hook & Nigerian Reality):** Show split reality of Nigerian classrooms—a Primary 4 learner in Kano speaking Hausa, a Primary 5 learner in Ibadan speaking Yorùbá, and a JSS 1 learner in Enugu speaking Igbo—all facing English-only STEM textbooks without internet. Cite UNICEF's Nigeria learning poverty stats.
- **0:25–0:55 (Live Product Demo — Bilingual Bridge & STEM Labs):** Switch live in SabiSTEM between **Hausa, Yorùbá, Igbo, and English** with **Bilingual Bridge Mode ON**. Open Primary 5 Solar Circuits and drag sunlight intensity to light the classroom bulb; switch to JSS 2 Pythagoras and show live visual triangle math.
- **0:55–1:25 (Frontier Edge-AI Under the Hood):** Demonstrate **Oral Reading Fluency Lab** scoring a simulated learner's WCPM & highlighting omitted/substituted words offline; answer a quiz question to show **Bayesian Knowledge Tracing** updating mastery probability live; ask the **Child-Safe AI Tutor** a question showing UNICEF AI v3.0 transparency.
- **1:25–1:45 (Teacher Impact & DPG Open Source):** Show the **Teacher & Impact Hub** exporting anonymized Non-PII CSV/JSON for SUBEB/UNICEF pilots.
- **1:45–2:00 (The Ask & Vision):** "$100K from the UNICEF Venture Fund enables us to fine-tune child-speech ASR & offline Nigerian TTS for Hausa, Yorùbá, and Igbo, validate WCPM & STEM gains across 30 North–South pilot schools, and graduate SabiSTEM as a certified Digital Public Good."

---

## 3. Sustainable Open-Core Business Model
While the core PWA, NERDC curriculum, and STEM lexicon remain **100% free and open source (MIT / CC-BY-4.0)**, our registered Nigerian for-profit startup generates sustainable revenue via:
1. **B2G / NGO Institutional Deployments:** Paid customization, SUBEB/UBEC EMIS dashboard integration, teacher training workshops, and ruggedized pre-loaded offline tablet/Raspberry Pi classroom kits.
2. **Private School & EdTech Licensing:** Premium WAEC/BECE exam-prep analytics packs and managed school-cluster sync services for low-fee private schools across Nigeria.

---

## 4. 12-Month $100,000 Venture Fund Milestone Plan
- **Months 1–3 ($25K):** Co-design & curriculum audit with NERDC-aligned Nigerian teachers and Hausa/Yorùbá/Igbo/Pidgin/community linguists; expand from 19 core modules to full 9-class coverage (100+ STEM modules) and expand community minority packs.
- **Months 4–6 ($30K):** Fine-tune quantized child-speech ASR/TTS models for Nigerian accents, Hausa, Yorùbá, and Igbo; achieve full **DPGA Digital Public Good** listing & UNICEF AI v3.0 audit.
- **Months 7–9 ($25K):** 3-state field pilot across Northern & Southern Nigeria (e.g., Kano, Oyo, Enugu — 30 schools, 1,500+ learners) measuring WCPM and STEM BKT mastery lift.
- **Months 10–12 ($20K):** Publish open-source Nigerian Child-Speech & STEM Benchmarks, finalize Android offline wrapper + B2G/private-school commercial sustainability contracts.
