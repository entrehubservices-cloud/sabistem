# SabiSTEM — Native-Speaker Linguistic Review & Classroom Mini-Pilot Kit

Use this lightweight 5-day protocol to validate **linguistic accuracy** and collect **real, Zero-PII Nigerian learner traction data** before submitting the UNICEF Venture Fund application (deadline: 31 January 2027).

---

## Part 1: Native-Speaker Linguistic Accuracy Review (1–2 Hours per Language)

Because SabiSTEM's starter translations were drafted with AI assistance, ask **1 certified Nigerian primary/JSS teacher or native linguist** per language (`Hausa`, `Yorùbá`, `Igbo`, `Nigerian Pidgin`, and optional community minority packs `Urhobo`, `Ibibio / Efik`, `Edo`, `Fulfulde`, `Kanuri`, `Tiv`) to review:

1. **Core UI Labels:** [src/data/uiTranslations.ts](../src/data/uiTranslations.ts) — verify natural classroom phrasing and diacritics (`ƙ`, `ɗ`, `ɓ`, `ẹ`, `ọ`, `ṣ`, `ị`, `ụ`, `ṅ`).
2. **36 STEM Lexicon Terms & Phonetics:** [src/data/stemLexicon.ts](../src/data/stemLexicon.ts) — confirm every math/science term matches NERDC/SUBEB classroom usage.
3. **Demo Lessons (`P4 States of Matter`, `P5 Solar Circuits`, `JSS3 Robotics`):** Check explanations, Nigerian contexts, reading passages, and quiz options for grade-appropriate clarity.
4. **Community Minority Packs:** Teachers can directly enter verified local STEM terms inside **Teacher Side → 3. Class Analytics & Minority Packs** and export the `CC-BY-4.0` `.json` pack.

Record reviewer sign-off (Name, State, School/Role, Date, Language Verified) to cite in the UNICEF Venture Fund EOI.

---

## Part 2: 5-Day Offline Classroom Mini-Pilot Protocol (10–30 Pupils)

### Goal
Capture real, anonymized **before/after Oral Reading Fluency (WCPM)** and **Bayesian Knowledge Tracing (BKT)** mastery metrics across 1–2 partner schools (even 10–30 pupils on shared tablets/laptops makes your application dramatically stronger than demo data alone).

### Zero-PII Safeguards (UNICEF AI v3.0 & NDPA)
- **Never enter real student names.** Use pseudonyms such as `Learner-KN-01`, `Learner-DT-01`, `Learner-OY-01`.
- Obtain verbal/written headteacher & parent consent before any classroom session.

### Daily Workflow
1. **Day 1 (Setup & Baseline):**
   - Open `https://sabistem.ng` (or `https://sabistem.vercel.app`) once on Wi-Fi/4G to cache the PWA offline, then turn **Airplane Mode ON** to prove 100% offline operation.
   - Register each learner's Nigerian State in the header (`Kano`, `Delta`, `Oyo`, `Enugu`, etc.) so they see ONLY their state language + English.
   - Run a **baseline Reading Lab (ORF)** assessment and record initial WCPM + Accuracy %.
2. **Days 2–4 (Bilingual STEM Practice + Offline Teacher Sync):**
   - Teacher creates 1 localized lesson in **Teacher Side → 1. Lesson Studio**, generates an offline `SABI-PACK` QR / `.sabipack.json` in **2. Assign & Sync Tablets**, and loads it onto student tablets.
   - Pupils complete the animated visual aid, interactive STEM lab, **Practice in English** quiz, and Reading Lab.
3. **Day 5 (Export Evidence for UNICEF EOI):**
   - Collect `SABI-DONE` receipts on the Teacher tablet.
   - Click **Download Anonymized CSV** and **Download DPG JSON** in **Teacher Side → 3. Class Analytics & Minority Packs**.
   - Record 3 key numbers for your UNICEF EOI:
     - Number of pupils & teachers tested (plus gender split and state/zone)
     - Median **BKT Mastery** gain (e.g., `25% → 82%`)
     - Median **ORF WCPM & Accuracy** gain across local language vs English bridge
   - Record a **2-minute screen + classroom demo video** following [UNICEF_VENTURE_FUND_PITCH_BRIEF.md](./UNICEF_VENTURE_FUND_PITCH_BRIEF.md).
