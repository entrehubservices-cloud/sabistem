# Contributing to SabiSTEM

Thank you for helping expand **SabiSTEM** as an open-source Digital Public Good for Nigerian and African learners!

## How You Can Contribute

### 1. Linguists & Native Nigerian Language Educators
Help verify, refine, and expand our **CC-BY-4.0 STEM Lexicon** (`src/data/stemLexicon.ts`) and curriculum passages (`src/data/lessons*.ts`):
- Improve tonal markings and dialectal clarity for **Hausa**, **Yorùbá**, and **Igbo**.
- Propose new regional Nigerian language packs (e.g., **Nigerian Pidgin, Fulfulde, Kanuri, Tiv, Ibibio, Edo**).
- Record open-licensed native child/adult pronunciation audio clips for offline TTS/ASR fine-tuning.

### 2. Nigerian Basic Education Teachers (P1–JSS3)
- Map additional NERDC topics (e.g., Basic Technology workshop safety, Livestock & Horticulture Trade, Civic & Climate Literacy) into `src/data/`.
- Validate Oral Reading Fluency (ORF) WCPM benchmarks across urban and rural classrooms.

### 3. Software & Edge-AI Engineers
- Optimize quantized ONNX speech & translation pipelines in `src/ai/edgeAiWorker.ts`.
- Add new interactive visual STEM labs under `src/components/labs/`.
- Ensure every UI change preserves **100% offline PWA readiness**, **zero-PII storage**, and **UNICEF AI v3.0 safety guardrails**.

## Verification Before Opening a Pull Request
```bash
npm run typecheck
npm test
npm run build
```
