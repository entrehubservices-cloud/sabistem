import { normalizeDiacritics, pickText } from '../data/languages';
import { FluencyBand, LanguageCode, LocalizedText } from '../types/curriculum';
import { selectVerifiedLocalVoice } from './speechPrivacy';

export type WordMatchStatus = 'correct' | 'substituted' | 'omitted' | 'inserted';

export interface AlignedWordToken {
  expected?: string;
  spoken?: string;
  status: WordMatchStatus;
}

export interface OrfAssessmentResult {
  wcpm: number;
  accuracyPercent: number;
  totalExpectedWords: number;
  correctWords: number;
  substitutedWords: number;
  omittedWords: number;
  insertedWords: number;
  fluencyBand: FluencyBand;
  alignedTokens: AlignedWordToken[];
  coachingTip: string;
}

function tokenizeWords(text: string): string[] {
  return text
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean);
}

/**
 * Dynamic Programming (Levenshtein word-level alignment) between reference passage
 * and spoken transcript. Handles Hausa, Yorùbá, Igbo diacritics gracefully.
 */
export function alignTranscript(
  referenceText: string,
  spokenText: string
): AlignedWordToken[] {
  const refRaw = tokenizeWords(referenceText);
  const spkRaw = tokenizeWords(spokenText);
  const refNorm = refRaw.map(normalizeDiacritics);
  const spkNorm = spkRaw.map(normalizeDiacritics);

  const m = refNorm.length;
  const n = spkNorm.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (refNorm[i - 1] === spkNorm[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] =
          1 +
          Math.min(
            dp[i - 1][j - 1], // substitution
            dp[i - 1][j], // omission
            dp[i][j - 1] // insertion
          );
      }
    }
  }

  const aligned: AlignedWordToken[] = [];
  let i = m;
  let j = n;

  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      refNorm[i - 1] === spkNorm[j - 1] &&
      dp[i][j] === dp[i - 1][j - 1]
    ) {
      aligned.push({
        expected: refRaw[i - 1],
        spoken: spkRaw[j - 1],
        status: 'correct',
      });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      aligned.push({
        expected: refRaw[i - 1],
        spoken: spkRaw[j - 1],
        status: 'substituted',
      });
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      aligned.push({
        expected: refRaw[i - 1],
        status: 'omitted',
      });
      i--;
    } else {
      aligned.push({
        spoken: spkRaw[j - 1],
        status: 'inserted',
      });
      j--;
    }
  }

  return aligned.reverse();
}

export function classifyFluencyBand(
  wcpm: number,
  targetBenchmark: number,
  accuracyPercent: number
): FluencyBand {
  if (accuracyPercent < 65 || wcpm < targetBenchmark * 0.45) return 'Emerging';
  if (accuracyPercent < 85 || wcpm < targetBenchmark * 0.85) return 'Developing';
  if (wcpm >= targetBenchmark * 1.15 && accuracyPercent >= 94) return 'Advanced';
  return 'Fluent';
}

export function scoreOralReading(
  referenceText: string,
  spokenText: string,
  durationSeconds: number,
  targetBenchmark = 50,
  language: LanguageCode = 'en'
): OrfAssessmentResult {
  const alignedTokens = alignTranscript(referenceText, spokenText);
  const expectedTokens = alignedTokens.filter((t) => t.expected !== undefined);
  const totalExpectedWords = expectedTokens.length;

  const correctWords = alignedTokens.filter((t) => t.status === 'correct').length;
  const substitutedWords = alignedTokens.filter(
    (t) => t.status === 'substituted'
  ).length;
  const omittedWords = alignedTokens.filter((t) => t.status === 'omitted').length;
  const insertedWords = alignedTokens.filter(
    (t) => t.status === 'inserted'
  ).length;

  const safeMinutes = Math.max(durationSeconds, 3) / 60;
  const wcpm = Math.round(correctWords / safeMinutes);
  const accuracyPercent =
    totalExpectedWords > 0
      ? Math.round((correctWords / totalExpectedWords) * 100)
      : 0;

  const fluencyBand = classifyFluencyBand(
    wcpm,
    targetBenchmark,
    accuracyPercent
  );

  const coachingTips: Record<FluencyBand, LocalizedText> = {
    Emerging: {
      en: 'Tap highlighted words to hear pronunciation slowly, then read one short phrase at a time.',
      ha: 'Danna kalmomin da aka nuna don jin furuci a hankali, sannan ka karanta jimla ɗaya-ɗaya.',
      yo: 'Tẹ àwọn ọ̀rọ̀ tí a fà là láti gbọ́ bí a ṣe ń pè wọ́n, lẹ́yìn náà ka gbólóhùn kọ̀ọ̀kan.',
      ig: 'Pịa okwu e mere ka ọ pụta ìhè ka ị nụ mkpọpụta ya, wee gụọ otu ahịrịokwu n’otu oge.',
      pcm: 'Tap any coloured word to hear how dem dey talk am slowly, then read one small line at a time.',
    },
    Developing: {
      en: 'Good foundation! Practice the amber/red STEM keywords twice to boost reading confidence.',
      ha: 'Kyakkyawan farawa! Maimaita kalmomin kimiyya da aka nuna sau biyu don ƙara ƙwarewa.',
      yo: 'Ìbẹ̀rẹ̀ tó dára! Tún àwọn ọ̀rọ̀ sáyẹ́ǹsì tí a sàmì sí kà lẹ́ẹ̀mejì láti túbọ̀ mọ̀ ọ́n.',
      ig: 'Mbido dị mma! Gụgharịa okwu sayensị ndị ahụ ugboro abụọ iji mee ka ọgụgụ gị ka mma.',
      pcm: 'You dey try well! Practice the yellow and red words two times make your reading sharp.',
    },
    Fluent: {
      en: 'Strong NERDC grade-level fluency! Try reading in Bilingual Bridge mode next.',
      ha: 'Ƙwarewar karatu mai kyau! Gwada karatu a yanayin Hada Harshe na gaba.',
      yo: 'Ìkàwé rẹ dára púpọ̀! Gbìyànjú kíkà ní Èdè Àjùmọ̀lò ní ìgbà tó kàn.',
      ig: 'Ọgụgụ gị mara mma nke ukwuu! Nwaa ịgụ n’ụdị Njikọ Asụsụ ọzọ.',
      pcm: 'Your reading sweet well-well! Try practice inside English Bridge mode next.',
    },
    Advanced: {
      en: 'Outstanding accuracy and pace! You are ready for the next NERDC class STEM challenge.',
      ha: 'Gwaninta mai ban sha’awa! Kana shirye don ƙalubalen STEM na aji na gaba.',
      yo: 'Ìkàwé rẹ tayọ púpọ̀! O ti ṣetán fún ìpèníjà STEM kíláàsì tókàn.',
      ig: 'Ọgụgụ gị dị egwu! Ị dịla njikere maka nkuzi STEM nke klaasị na-abịa.',
      pcm: 'You too much! Speed and correctness dey 100 — you don ready for next class.',
    },
  };

  return {
    wcpm,
    accuracyPercent,
    totalExpectedWords,
    correctWords,
    substitutedWords,
    omittedWords,
    insertedWords,
    fluencyBand,
    alignedTokens,
    coachingTip: pickText(coachingTips[fluencyBand], language),
  };
}

export interface LocalTtsResult {
  ok: boolean;
  voiceName?: string;
  reason?: 'no-speech-synthesis' | 'no-local-voice' | 'error';
}

/**
 * Speaks text ONLY when a verified on-device (`localService === true`) OS voice
 * is available for the requested language. Never invokes network/cloud TTS voices.
 */
export function speakTextVerifiedLocal(
  text: string,
  langCode: LanguageCode = 'en'
): LocalTtsResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { ok: false, reason: 'no-speech-synthesis' };
  }
  try {
    const voices = window.speechSynthesis.getVoices();
    const matchingLocalVoice = selectVerifiedLocalVoice(voices, langCode);
    if (!matchingLocalVoice) {
      return { ok: false, reason: 'no-local-voice' };
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = matchingLocalVoice;
    utterance.lang = matchingLocalVoice.lang;
    utterance.rate = langCode === 'pcm' ? 0.88 : 0.92;
    window.speechSynthesis.speak(utterance);
    return { ok: true, voiceName: matchingLocalVoice.name };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export function speakTextOffline(
  text: string,
  langCode: LanguageCode = 'en'
): boolean {
  return speakTextVerifiedLocal(text, langCode).ok;
}
