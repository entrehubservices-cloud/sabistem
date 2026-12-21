import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BKT_PARAMS,
  classifyMastery,
  recommendNextLesson,
  updateMastery,
} from '../bktEngine';
import { alignTranscript, scoreOralReading } from '../orfEngine';
import { askSocraticTutor, checkChildSafety } from '../socraticTutor';
import { translateStemOfflineInstant } from '../instantTranslator';
import { ALL_LESSONS, NERDC_CLASSES, getLessonsForClass } from '../../data/nerdcCurriculum';
import { STEM_LEXICON } from '../../data/stemLexicon';
import {
  COMMUNITY_MINORITY_PACKS,
  getMinorityTerm,
} from '../../data/minorityLanguagePacks';
import {
  NIGERIA_STATES,
  NIGERIA_ZONES,
  getDefaultLanguageForState,
} from '../../data/nigeriaRegions';
import { UI_DICT } from '../../data/uiTranslations';
import {
  SEED_ASSIGNMENTS,
  SEED_CUSTOM_LESSONS,
  SEED_STUDENTS,
  buildAnonymizedCsv,
  buildAnonymizedDpgJson,
} from '../../storage/localDb';
import {
  decodeCompletionReceipt,
  decodeOfflinePack,
  encodeCompletionReceipt,
  encodeOfflinePack,
} from '../../sync/offlinePackCodec';
import { ClassId, LanguageCode } from '../../types/curriculum';

describe('Bayesian Knowledge Tracing (BKT) Engine', () => {
  it('increases mastery probability on correct responses and stays bounded', () => {
    let p = DEFAULT_BKT_PARAMS.pInit;
    for (let i = 0; i < 4; i++) {
      const next = updateMastery(p, true);
      expect(next).toBeGreaterThan(p);
      expect(next).toBeLessThan(1);
      p = next;
    }
    expect(classifyMastery(p, 4)).toBe('mastered');
  });

  it('reduces posterior on incorrect responses while keeping bounds', () => {
    const highPrior = 0.8;
    const afterWrong = updateMastery(highPrior, false);
    expect(afterWrong).toBeLessThan(highPrior);
    expect(afterWrong).toBeGreaterThan(0);
  });

  it('recommends unmastered lessons for the active NERDC class', () => {
    const rec = recommendNextLesson('p5', ALL_LESSONS, {
      'p5-math-ratios': {
        lessonId: 'p5-math-ratios',
        probability: 0.92,
        attempts: 3,
        correctCount: 3,
        lastPracticedAt: new Date().toISOString(),
      },
    });
    expect(rec).not.toBeNull();
    expect(rec?.lesson.classId).toBe('p5');
    expect(rec?.lesson.id).toBe('p5-sci-energy');
  });
});

describe('Oral Reading Fluency (ORF) Engine', () => {
  it('detects matched, substituted, and omitted words accurately', () => {
    const ref = 'Solar panels collect bright sunlight and energy';
    const spoken = 'Solar panels collect sunlight and power';
    const tokens = alignTranscript(ref, spoken);

    expect(tokens.some((t) => t.status === 'correct')).toBe(true);
    expect(tokens.some((t) => t.status === 'omitted' && t.expected === 'bright')).toBe(true);
    expect(tokens.some((t) => t.status === 'substituted' && t.expected === 'energy')).toBe(true);
  });

  it('computes WCPM and accuracy percentage cleanly', () => {
    const ref = 'Clean water keeps children healthy';
    const spoken = 'Clean water keeps children healthy';
    const res = scoreOralReading(ref, spoken, 30, 45, 'en');
    expect(res.correctWords).toBe(5);
    expect(res.accuracyPercent).toBe(100);
    expect(res.wcpm).toBe(10);
  });
});

describe('Nigeria NERDC 9-Class Curriculum, Visual Aids & UI Dictionary', () => {
  const expectedClasses: ClassId[] = [
    'p1',
    'p2',
    'p3',
    'p4',
    'p5',
    'p6',
    'jss1',
    'jss2',
    'jss3',
  ];
  const langs: LanguageCode[] = ['en', 'ha', 'yo', 'ig'];

  it('covers all 9 NERDC classes and includes JSS3 Robotics', () => {
    expect(NERDC_CLASSES.map((c) => c.id)).toEqual(expectedClasses);
    for (const cid of expectedClasses) {
      const lessons = getLessonsForClass(cid);
      expect(lessons.length).toBeGreaterThanOrEqual(2);
    }
    const robotics = ALL_LESSONS.find((l) => l.id === 'jss3-dig-robotics');
    expect(robotics).toBeDefined();
    expect(robotics?.labType).toBe('robotics-rover');
    expect(robotics?.visualAid).toBe('robotics-rover');
  });

  it('ensures every lesson has a visualAid and complete EN, HA, YO, IG translations', () => {
    expect(ALL_LESSONS.length).toBe(19);
    for (const lesson of ALL_LESSONS) {
      expect(lesson.visualAid.length).toBeGreaterThan(3);
      for (const lang of langs) {
        expect((lesson.title[lang] ?? '').trim().length).toBeGreaterThan(2);
        expect((lesson.objective[lang] ?? '').trim().length).toBeGreaterThan(5);
        expect((lesson.readingPassage.text[lang] ?? '').trim().length).toBeGreaterThan(10);
      }
      expect(lesson.quiz.length).toBeGreaterThanOrEqual(3);
    }
    expect(STEM_LEXICON.length).toBeGreaterThanOrEqual(33);
  });

  it('ensures every UI_DICT key has non-empty strings across EN, HA, YO, IG, and PCM', () => {
    const allUiLangs: LanguageCode[] = ['en', 'ha', 'yo', 'ig', 'pcm'];
    for (const [, val] of Object.entries(UI_DICT)) {
      for (const lang of allUiLangs) {
        expect((val[lang] ?? '').trim().length).toBeGreaterThan(0);
      }
    }
  });
});

describe('Child-Safe Socratic Tutor & English-Hausa Offline Translator', () => {
  it('blocks unsafe or PII-seeking queries per UNICEF AI v3.0', () => {
    expect(checkChildSafety('What is your home address and phone number?').safe).toBe(false);
    const blockedReply = askSocraticTutor('Give me your home address', 'yo', 'p4');
    expect(blockedReply.blocked).toBe(true);
    expect(blockedReply.disclosure).toContain('AI');
  });

  it('retrieves relevant NERDC lessons across Hausa, Yoruba, Igbo, and English', () => {
    const yoRes = askSocraticTutor('agbara oorun solar', 'yo', 'p5');
    expect(yoRes.blocked).toBe(false);
    expect(yoRes.matchedLesson).toBeDefined();

    const haRes = askSocraticTutor('robot sensor', 'ha', 'jss3');
    expect(haRes.blocked).toBe(false);
    expect(haRes.matchedLesson?.id).toBe('jss3-dig-robotics');
  });

  it('translates full English <-> Hausa STEM sentences offline cleanly', () => {
    const enToHa = translateStemOfflineInstant(
      'A robot uses sensors and motors to avoid obstacles and water crops.',
      'en',
      'ha'
    );
    expect(enToHa.method).toBe('sentence-match');
    expect(enToHa.translatedText.toLowerCase()).toContain('robot');
    expect(enToHa.translatedText.toLowerCase()).toContain('cikas');

    const haToEn = translateStemOfflineInstant(enToHa.translatedText, 'ha', 'en');
    expect(haToEn.method).toBe('sentence-match');
    expect(haToEn.translatedText.toLowerCase()).toContain('sensors');
  });
});

describe('DPG Zero-PII Telemetry Export', () => {
  it('exports valid CSV and JSON without PII', () => {
    const csv = buildAnonymizedCsv(SEED_STUDENTS);
    expect(csv).toContain('pseudonym_id');
    expect(csv).toContain('ANON-NG-001');
    expect(csv).not.toContain('Amina');

    const json = JSON.parse(buildAnonymizedDpgJson(SEED_STUDENTS));
    expect(json.piiIncluded).toBe(false);
    expect(json.records.length).toBe(SEED_STUDENTS.length);
  });
});

describe('Offline Teacher-to-Student Pack & Receipt Sync Codec', () => {
  it('encodes and decodes classroom packs with Nigerian diacritics and rejects tampered codes', () => {
    const encoded = encodeOfflinePack({
      version: 1,
      kind: 'SABI-PACK',
      exportedAt: '2026-12-13T10:00:00.000Z',
      schoolLocation: 'Dawakin Tofa Primary School, Kano',
      customLessons: SEED_CUSTOM_LESSONS,
      assignments: SEED_ASSIGNMENTS,
    });
    expect(encoded.startsWith('SABI-PACK:')).toBe(true);

    const decoded = decodeOfflinePack(encoded);
    expect(decoded.schoolLocation).toBe('Dawakin Tofa Primary School, Kano');
    expect(decoded.customLessons[0].title.yo).toContain('Pọ́ọ̀ǹpù');
    expect(decoded.assignments[0].classId).toBe('p6');

    const tampered = encoded.slice(0, -4) + 'zzzz';
    expect(() => decodeOfflinePack(tampered)).toThrow();
  });

  it('encodes and decodes student homework completion receipts cleanly', () => {
    const encoded = encodeCompletionReceipt({
      version: 1,
      kind: 'SABI-DONE',
      exportedAt: '2026-12-13T18:00:00.000Z',
      submission: {
        id: 'sub-test-1',
        assignmentId: 'assign-kano-p6-01',
        studentId: 'learner-kano-01',
        studentAlias: 'Learner-KN-01 (Amina)',
        classId: 'p6',
        completedLessonIds: ['custom-kano-p6-solar-pump'],
        avgQuizMasteryPct: 88,
        bestWcpm: 72,
        practicedInEnglish: true,
        submittedAt: '2026-12-13T18:00:00.000Z',
      },
    });
    expect(encoded.startsWith('SABI-DONE:')).toBe(true);

    const decoded = decodeCompletionReceipt(encoded);
    expect(decoded.submission.avgQuizMasteryPct).toBe(88);
    expect(decoded.submission.bestWcpm).toBe(72);
    expect(decoded.submission.practicedInEnglish).toBe(true);
  });
});

describe('Nigeria State Regional Scoping, Pidgin (pcm) & Community Minority Packs', () => {
  it('covers all 6 geopolitical zones and 37 Nigerian states (36 + FCT)', () => {
    expect(NIGERIA_ZONES.length).toBe(6);
    expect(NIGERIA_STATES.length).toBe(37);
    expect(getDefaultLanguageForState('Kano')).toBe('ha');
    expect(getDefaultLanguageForState('Sokoto')).toBe('ha');
    expect(getDefaultLanguageForState('Delta')).toBe('pcm');
    expect(getDefaultLanguageForState('Rivers')).toBe('pcm');
    expect(getDefaultLanguageForState('Oyo')).toBe('yo');
    expect(getDefaultLanguageForState('Enugu')).toBe('ig');
  });

  it('includes 6 Community Minority Language Packs and supports custom teacher terms', () => {
    expect(COMMUNITY_MINORITY_PACKS.map((p) => p.id)).toEqual([
      'urhobo',
      'ibibio',
      'edo',
      'fulfulde',
      'kanuri',
      'tiv',
    ]);
    for (const pack of COMMUNITY_MINORITY_PACKS) {
      const resolved = getMinorityTerm(pack.id, 'water');
      expect(resolved).not.toBeNull();
      expect(resolved?.term.length).toBeGreaterThan(1);
    }

    const overridden = getMinorityTerm('urhobo', 'water', [
      {
        id: 'custom-urh-1',
        packId: 'urhobo',
        lexiconId: 'water',
        englishTerm: 'Water',
        localTerm: 'Ame rẹ Oyibo',
        phonetic: 'ah-meh',
      },
    ]);
    expect(overridden?.term).toBe('Ame rẹ Oyibo');
  });

  it('translates English <-> Nigerian Pidgin (pcm) STEM sentences offline cleanly', () => {
    const enToPcm = translateStemOfflineInstant(
      'Solar panels convert sunlight into electrical energy for clean water and learning.',
      'en',
      'pcm'
    );
    expect(enToPcm.method).toBe('sentence-match');
    expect(enToPcm.translatedText.toLowerCase()).toContain('solar panel');
    expect(enToPcm.translatedText.toLowerCase()).toContain('wota');

    const pcmToEn = translateStemOfflineInstant(enToPcm.translatedText, 'pcm', 'en');
    expect(pcmToEn.method).toBe('sentence-match');
    expect(pcmToEn.translatedText.toLowerCase()).toContain('electrical energy');
  });
});
