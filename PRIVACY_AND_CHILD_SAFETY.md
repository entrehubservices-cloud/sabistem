# Child Safety, Privacy & UNICEF AI v3.0 Alignment

SabiSTEM is architected from the ground up to comply with the **UNICEF Guidance on AI and Children (Version 3.0, December 2025)** and the **Digital Public Goods Standard**.

## Mapping to the 10 UNICEF Child-Centred AI Requirements

1. **Regulatory Frameworks & Oversight:** Built to support Nigerian school/SUBEB oversight with inspectable open-source logic (`src/ai/`) and transparent NERDC syllabus codes.
2. **Ensure Safety for Children:** Local guardrail (`checkChildSafety` in `src/ai/socraticTutor.ts`) blocks harmful, violent, abusive, or exploitative queries offline. Socratic scaffolding encourages critical thinking rather than cheating.
3. **Protect Children's Data & Privacy:** **Zero PII collected or transmitted.** Learner profiles in `src/storage/localDb.ts` use pseudonymous classroom aliases stored exclusively on-device in IndexedDB. No telemetry leaves the device unless a teacher exports anonymized CSV/JSON.
4. **Non-Discrimination & Fairness:** Directly closes the multilingual AI fairness gap by supporting **Hausa, Yorùbá, and Igbo** alongside **English**, with diacritic-tolerant matching so learners without specialized keyboards are never penalized.
5. **Transparency, Explainability & Accountability:** The AI Tutor displays a persistent disclosure banner in all 4 languages clarifying that it is software—not a human teacher or friend—and never simulates deceptive emotional attachment.
6. **Responsible AI Practice:** Uses open-weights models (`NLLB-200`, `Whisper-tiny`) and open-licensed CC-BY-4.0 curriculum datasets.
7. **Support Children's Best Interests & Development:** Interactive STEM labs promote active discovery and bilingual conceptual mastery rather than passive screen consumption.
8. **Inclusion of and for Children:** Works offline on low-cost devices, includes audio read-aloud (`speakTextOffline`), and supports simulation/keyboard alternatives to microphones.
9. **Prepare & Skill Children for AI:** JSS 3 module `jss3-dig-ai` explicitly teaches Nigerian adolescents how algorithms, binary logic, and child-safe AI work.
10. **Enabling Environment:** MIT + CC-BY-4.0 licensing invites Nigerian EdTech builders, NGOs, and state Ministries of Education to co-own and adapt the platform.
