# Child Safety, Privacy & UNICEF AI v3.0 Alignment

SabiSTEM is architected from the ground up to comply with the **UNICEF Guidance on AI and Children (Version 3.0, December 2025)** and the **Digital Public Goods Standard**.

## Mapping to the 10 UNICEF Child-Centred AI Requirements

1. **Regulatory Frameworks & Oversight:** Built to support Nigerian school/SUBEB oversight with inspectable open-source logic (`src/ai/`) and transparent NERDC syllabus codes.
2. **Ensure Safety for Children:** Local guardrail (`checkChildSafety` in `src/ai/socraticTutor.ts`) blocks harmful, violent, abusive, or exploitative queries offline. Socratic scaffolding encourages critical thinking rather than cheating.
3. **Protect Children's Data & Privacy:** **Zero PII collected or transmitted.** Learner profiles in `src/storage/localDb.ts` use pseudonymous classroom aliases stored exclusively on-device in IndexedDB. No telemetry leaves the device unless a teacher exports anonymized CSV/JSON.
4. **Non-Discrimination & Fairness:** Directly closes the multilingual AI fairness gap by supporting **Hausa, Yorùbá, Igbo, and Nigerian Pidgin** alongside **English** (plus 6 Community Minority Language Packs), with diacritic-tolerant matching so learners without specialized keyboards are never penalized.
5. **Transparency, Explainability & Accountability:** The AI Tutor displays a persistent disclosure banner in all 5 languages clarifying that it is software—not a human teacher or friend—and never simulates deceptive emotional attachment.
6. **Responsible AI & Open Licensing Practice:** Uses 100% inspectable first-party MIT algorithms (`bktEngine.ts`, `orfEngine.ts`, `instantTranslator.ts`, `socraticTutor.ts`) and open-licensed `CC-BY-4.0` curriculum datasets—with zero non-commercial (`CC-BY-NC`) model dependencies and zero external cloud telemetry.
7. **Support Children's Best Interests & Development:** Interactive STEM labs promote active discovery and bilingual conceptual mastery rather than passive screen consumption.
8. **Inclusion & Speech Data Protection for Children:** Works 100% offline on low-cost devices; blocks unverified cloud `SpeechRecognition` and cloud TTS voices (`speechPrivacy.ts` enforces `processLocally === true` and `voice.localService === true`), retains zero audio recordings, and provides first-class offline **Teacher-Assisted Word Check** and **Typed Reading** fallbacks.
9. **Prepare & Skill Children for AI:** JSS 3 module `jss3-dig-ai` explicitly teaches Nigerian adolescents how algorithms, binary logic, and child-safe AI work.
10. **Shared-Device Security & Enabling Environment:** Teacher access (`/teacher`) uses local PBKDF2-SHA256 hashing (210,000 iterations), progressive lockouts, 15-minute inactivity auto-lock, and destructive re-enrolment wipes, paired with honest shared-device disclosures. MIT + CC-BY-4.0 licensing invites Nigerian EdTech builders, NGOs, and state Ministries of Education to co-own and adapt the platform.
