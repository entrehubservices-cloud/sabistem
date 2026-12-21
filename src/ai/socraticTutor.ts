import { LANGUAGES, normalizeDiacritics, pickText } from '../data/languages';
import { ALL_LESSONS } from '../data/nerdcCurriculum';
import { STEM_LEXICON } from '../data/stemLexicon';
import { ClassId, LanguageCode, Lesson, StemLexiconEntry } from '../types/curriculum';

export interface SafetyCheckResult {
  safe: boolean;
  reason?: string;
}

const UNSAFE_PATTERNS = [
  /\b(kill|suicide|self-harm|bomb|weapon|gun|knife attack|exploit|abuse|porn|nude|sex|csam)\b/i,
  /\b(phone number|home address|bank account|bvn|nin number|password)\b/i,
];

/**
 * Child-safety guardrail aligned to UNICEF Guidance on AI and Children v3.0 (Dec 2025).
 * Blocks harmful, exploitative, or PII-soliciting prompts locally on-device.
 */
export function checkChildSafety(query: string): SafetyCheckResult {
  const trimmed = query.trim();
  if (!trimmed) {
    return { safe: false, reason: 'empty' };
  }
  for (const pattern of UNSAFE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return {
        safe: false,
        reason:
          'This topic is outside safe STEM & school learning boundaries, or asks about private personal data.',
      };
    }
  }
  return { safe: true };
}

function tokenize(text: string): string[] {
  return normalizeDiacritics(text)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
}

interface IndexedDoc {
  kind: 'lesson' | 'lexicon';
  id: string;
  tokens: string[];
  lesson?: Lesson;
  lexicon?: StemLexiconEntry;
}

const CORPUS: IndexedDoc[] = [
  ...ALL_LESSONS.map((lesson) => ({
    kind: 'lesson' as const,
    id: lesson.id,
    lesson,
    tokens: tokenize(
      [
        lesson.title.en,
        lesson.title.ha,
        lesson.title.yo,
        lesson.title.ig,
        lesson.objective.en,
        ...lesson.sections.flatMap((s) => [
          s.heading.en,
          s.explanation.en,
          s.explanation.ha,
          s.explanation.yo,
          s.explanation.ig,
        ]),
      ].join(' ')
    ),
  })),
  ...STEM_LEXICON.map((entry) => ({
    kind: 'lexicon' as const,
    id: entry.id,
    lexicon: entry,
    tokens: tokenize(
      [
        entry.terms.en,
        entry.terms.ha,
        entry.terms.yo,
        entry.terms.ig,
        entry.example.en,
        entry.example.ha,
        entry.example.yo,
        entry.example.ig,
      ].join(' ')
    ),
  })),
];

function scoreOverlap(queryTokens: string[], docTokens: string[]): number {
  if (queryTokens.length === 0 || docTokens.length === 0) return 0;
  const docSet = new Set(docTokens);
  let hits = 0;
  for (const qt of queryTokens) {
    if (docSet.has(qt)) {
      hits += 2;
    } else {
      for (const dt of docSet) {
        if (dt.startsWith(qt) || qt.startsWith(dt)) {
          hits += 1;
          break;
        }
      }
    }
  }
  return hits / Math.sqrt(docTokens.length);
}

export interface TutorResponse {
  blocked: boolean;
  reply: string;
  bridgeTerm?: string;
  matchedLesson?: Lesson;
  followUpQuestion?: string;
  disclosure: string;
}

const AI_DISCLOSURE: Record<LanguageCode, string> = {
  en: 'SabiSTEM Offline AI Tutor (not a human • zero personal data stored)',
  ha: 'Malamin AI na SabiSTEM (ba mutum ba ne • babu bayanan sirri)',
  yo: 'Olùkọ́ AI SabiSTEM (kì í ṣe ènìyàn • kò sí ìpamọ́ lórí íńtánẹ́ẹ̀tì)',
  ig: 'Onye Nkuzi AI SabiSTEM (ọ bụghị mmadụ • enweghị ozi nzuzo echekwara)',
  pcm: 'SabiSTEM Offline AI Teacher (no be human being • e no dey save personal data)',
};

export function askSocraticTutor(
  query: string,
  lang: LanguageCode,
  activeClassId: ClassId
): TutorResponse {
  const safety = checkChildSafety(query);
  if (!safety.safe) {
    const refusal: Record<LanguageCode, string> = {
      en: 'I can only help with safe NERDC school STEM and literacy topics, and I never ask for or process personal information like addresses or phone numbers. What math, science, or digital skill would you like to explore?',
      ha: 'Ina taimakawa ne kawai da darussan STEM da karatu na makaranta cikin aminci, kuma ba na karɓar bayanan sirri. Wane darasin lissafi ko kimiyya kake son koyo?',
      yo: 'Mo lè ràn ọ́ lọ́wọ́ pẹ̀lú ẹ̀kọ́ sáyẹ́ǹsì àti ìṣirò ilé-ìwé nìkan, mi ò sì gba àlàyé ìpamọ́ rẹ. Kí ni o fẹ́ kọ́ lónìí?',
      ig: 'Enwere m ike inyere gị aka naanị n’ihe ọmụmụ STEM na ọgụgụ ụlọ akwụkwọ dị nchebe. Kedu isiokwu mgbakọ ma ọ bụ sayensị ị ga-achọ ịmụ?',
      pcm: 'I fit only help with safe school Maths, Science and Reading topics—I no dey ask for phone number or house address. Which STEM topic you wan learn today?',
    };
    return {
      blocked: true,
      reply: refusal[lang],
      disclosure: AI_DISCLOSURE[lang],
    };
  }

  const qTokens = tokenize(query);
  let bestLesson: Lesson | undefined;
  let bestLessonScore = 0;
  let bestLexicon: StemLexiconEntry | undefined;
  let bestLexiconScore = 0;

  for (const doc of CORPUS) {
    let score = scoreOverlap(qTokens, doc.tokens);
    if (doc.lesson && doc.lesson.classId === activeClassId) {
      score *= 1.25;
    }
    if (doc.kind === 'lesson' && score > bestLessonScore) {
      bestLessonScore = score;
      bestLesson = doc.lesson;
    }
    if (doc.kind === 'lexicon' && score > bestLexiconScore) {
      bestLexiconScore = score;
      bestLexicon = doc.lexicon;
    }
  }

  if (bestLesson && (bestLessonScore > 0.12 || bestLessonScore >= bestLexiconScore) && bestLessonScore > 0.08) {
    const section = bestLesson.sections[0];
    const englishBridge =
      lang !== 'en'
        ? `English NERDC Term: "${bestLesson.title.en}"`
        : `Multilingual Bridge: HA "${bestLesson.title.ha}" | YO "${bestLesson.title.yo}" | IG "${bestLesson.title.ig}"`;

    const socraticPrompt: Record<LanguageCode, string> = {
      en: `Think step-by-step: Based on "${section.heading.en}", how would you test or explain this using an example from your home or market?`,
      ha: `Yi tunani mataki-mataki: Ta yaya za ka gwada "${section.heading.ha}" ta amfani da misalin gida ko kasuwa?`,
      yo: `Ronú ní ìgbésẹ̀-ní-ìgbésẹ̀: Báwo ni o ṣe lè ṣàlàyé "${section.heading.yo}" pẹ̀lú àpẹẹrẹ ilé tàbí ọjà?`,
      ig: `Chee echiche nzọụkwụ n’otu n’otu: Kedu ka ị ga-esi kọwaa "${section.heading.ig}" site n’iji ihe atụ nke ụlọ ma ọ bụ ahịa?`,
      pcm: `Think small-small: How you fit explain "${pickText(section.heading, 'pcm')}" using wetin dey your house or market?`,
    };

    return {
      blocked: false,
      reply: `${pickText(section.explanation, lang)}\n\n🇳🇬 ${pickText(section.nigerianContext, lang)}`,
      bridgeTerm: englishBridge,
      matchedLesson: bestLesson,
      followUpQuestion: socraticPrompt[lang],
      disclosure: AI_DISCLOSURE[lang],
    };
  }

  if (bestLexicon && bestLexiconScore > 0.05) {
    const term = pickText(bestLexicon.terms, lang);
    const enTerm = bestLexicon.terms.en;
    const bridge =
      lang !== 'en'
        ? `${LANGUAGES[lang].name}: ${term}  ↔  English Exam Term: ${enTerm}`
        : `EN: ${enTerm} | HA: ${bestLexicon.terms.ha} | YO: ${bestLexicon.terms.yo} | IG: ${bestLexicon.terms.ig}`;

    return {
      blocked: false,
      reply: `${term} — ${pickText(bestLexicon.example, lang)}`,
      bridgeTerm: bridge,
      matchedLesson: bestLessonScore > 0.08 ? bestLesson : undefined,
      followUpQuestion:
        lang === 'ha'
          ? 'Shin za ka iya yin amfani da wannan kalmar a cikin jimla ɗaya?'
          : lang === 'yo'
            ? 'Ṣé o lè lo ọ̀rọ̀ yìí nínú gbólóhùn kan fúnra rẹ?'
            : lang === 'ig'
              ? 'Ị nwere ike iji okwu a mee otu ahịrịokwu nke gị?'
              : lang === 'pcm'
                ? 'You fit use dis STEM word make one sentence about your area?'
                : 'Can you use this STEM term in one sentence about your community?',
      disclosure: AI_DISCLOSURE[lang],
    };
  }

  const fallback: Record<LanguageCode, string> = {
    en: 'Great question! Try asking about fractions, Nigerian Naira change, living cells, solar PV circuits, states of matter, binary numbers, Pythagoras theorem, or AI safety.',
    ha: 'Tambaya mai kyau! Ka gwada tambaya kan kashi (fractions), kuɗin Naira, ƙwayar halitta (cell), makamashin rana (solar), ko lambobin Binary.',
    yo: 'Ìbéèrè tó dára! Gbìyànjú láti béèrè nípa ìdá (fractions), owó Náírà, sẹ́ẹ̀lì, agbára oòrùn (solar), binary, tàbí òfin Pythagoras.',
    ig: 'Ajụjụ dị mma! Nwaa ịjụ maka nkebi (fractions), ego Naịra, selụ, ike anyanwụ (solar), binary, ma ọ bụ iwu Pythagoras.',
    pcm: 'Better question! Try ask about fractions, Naira change, living cells, solar power, robotics, binary 0 and 1, or clean water.',
  };

  return {
    blocked: false,
    reply: fallback[lang],
    disclosure: AI_DISCLOSURE[lang],
  };
}
