import { openDB, IDBPDatabase } from 'idb';
import { getStateInfo } from '../data/nigeriaRegions';
import {
  AssignmentSubmission,
  ClassId,
  ClassroomEnvironmentConfig,
  CustomMinorityTerm,
  LanguageCode,
  Lesson,
  MinorityPackId,
  OfflineClassroomPack,
  OrfAttempt,
  PracticeAssignment,
  RegionalLanguageCode,
  StudentProfile,
} from '../types/curriculum';

const DB_NAME = 'sabistem-offline-db';
const DB_VERSION = 3;
const STORE_PROFILES = 'profiles';
const STORE_META = 'meta';
const STORE_CUSTOM_LESSONS = 'customLessons';
const STORE_ASSIGNMENTS = 'assignments';
const STORE_SUBMISSIONS = 'submissions';
const STORE_MINORITY_TERMS = 'minorityTerms';
const FALLBACK_KEY = 'sabistem_profiles_v1';
const FALLBACK_ACTIVE_KEY = 'sabistem_active_student_v1';
const FALLBACK_CUSTOM_LESSONS_KEY = 'sabistem_custom_lessons_v1';
const FALLBACK_ASSIGNMENTS_KEY = 'sabistem_assignments_v1';
const FALLBACK_SUBMISSIONS_KEY = 'sabistem_submissions_v1';
const FALLBACK_MINORITY_TERMS_KEY = 'sabistem_minority_terms_v1';
const FALLBACK_CLASSROOM_ENV_KEY = 'sabistem_classroom_env_v1';

export const DEFAULT_CLASSROOM_ENV: ClassroomEnvironmentConfig = {
  teacherName: 'Malama Zainab',
  teacherPin: '1234',
  schoolName: 'Kura Village Primary School',
  stateName: 'Kano',
  geopoliticalZone: 'north-west',
  regionLabel: 'Kano • North-West',
  registeredLocalLanguage: 'ha',
  minorityPackId: 'fulfulde',
  assignedClasses: ['p4', 'p5', 'p6'],
  activeLessonIds: ['p4-sci-matter', 'p5-sci-energy', 'p6-math-equations'],
  updatedAt: '2026-12-01T08:00:00.000Z',
};

export const SEED_STUDENTS: StudentProfile[] = [
  {
    id: 'learner-kano-01',
    alias: 'Learner-KN-01 (Amina)',
    regionLabel: 'Kano • North-West',
    stateName: 'Kano',
    geopoliticalZone: 'north-west',
    registeredLocalLanguage: 'ha',
    minorityPackId: 'fulfulde',
    classId: 'p4',
    preferredLanguage: 'ha',
    bridgeMode: true,
    masteryMap: {
      'p1-math-counting': {
        lessonId: 'p1-math-counting',
        probability: 0.91,
        attempts: 3,
        correctCount: 3,
        lastPracticedAt: '2026-12-10T09:15:00.000Z',
      },
      'p3-sci-water': {
        lessonId: 'p3-sci-water',
        probability: 0.87,
        attempts: 3,
        correctCount: 3,
        lastPracticedAt: '2026-12-11T10:20:00.000Z',
      },
      'p4-math-area': {
        lessonId: 'p4-math-area',
        probability: 0.58,
        attempts: 2,
        correctCount: 1,
        lastPracticedAt: '2026-12-12T11:05:00.000Z',
      },
    },
    orfHistory: [
      {
        id: 'orf-seed-1',
        studentId: 'learner-kano-01',
        lessonId: 'p4-sci-matter',
        classId: 'p4',
        language: 'en',
        wcpm: 52,
        accuracyPercent: 91,
        fluencyBand: 'Fluent',
        durationSeconds: 32,
        correctWords: 28,
        totalWords: 31,
        createdAt: '2026-12-12T11:20:00.000Z',
      },
    ],
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'learner-oyo-02',
    alias: 'Learner-OY-02 (Tunde)',
    regionLabel: 'Oyo • South-West',
    stateName: 'Oyo',
    geopoliticalZone: 'south-west',
    registeredLocalLanguage: 'yo',
    classId: 'p5',
    preferredLanguage: 'yo',
    bridgeMode: true,
    masteryMap: {
      'p4-math-area': {
        lessonId: 'p4-math-area',
        probability: 0.89,
        attempts: 3,
        correctCount: 3,
        lastPracticedAt: '2026-12-09T14:00:00.000Z',
      },
      'p5-sci-energy': {
        lessonId: 'p5-sci-energy',
        probability: 0.69,
        attempts: 2,
        correctCount: 2,
        lastPracticedAt: '2026-12-11T15:10:00.000Z',
      },
    },
    orfHistory: [
      {
        id: 'orf-seed-2',
        studentId: 'learner-oyo-02',
        lessonId: 'p5-sci-energy',
        classId: 'p5',
        language: 'en',
        wcpm: 63,
        accuracyPercent: 94,
        fluencyBand: 'Fluent',
        durationSeconds: 24,
        correctWords: 25,
        totalWords: 27,
        createdAt: '2026-12-11T15:30:00.000Z',
      },
    ],
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'learner-enugu-03',
    alias: 'Learner-EN-03 (Chidinma)',
    regionLabel: 'Enugu • South-East',
    stateName: 'Enugu',
    geopoliticalZone: 'south-east',
    registeredLocalLanguage: 'ig',
    classId: 'jss1',
    preferredLanguage: 'ig',
    bridgeMode: true,
    masteryMap: {
      'p6-math-equations': {
        lessonId: 'p6-math-equations',
        probability: 0.92,
        attempts: 3,
        correctCount: 3,
        lastPracticedAt: '2026-12-08T13:00:00.000Z',
      },
      'jss1-math-binary': {
        lessonId: 'jss1-math-binary',
        probability: 0.72,
        attempts: 2,
        correctCount: 2,
        lastPracticedAt: '2026-12-12T09:40:00.000Z',
      },
    },
    orfHistory: [
      {
        id: 'orf-seed-3',
        studentId: 'learner-enugu-03',
        lessonId: 'jss1-math-binary',
        classId: 'jss1',
        language: 'en',
        wcpm: 82,
        accuracyPercent: 95,
        fluencyBand: 'Fluent',
        durationSeconds: 20,
        correctWords: 27,
        totalWords: 28,
        createdAt: '2026-12-12T09:50:00.000Z',
      },
    ],
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'learner-delta-04',
    alias: 'Learner-DT-04 (Ejiro)',
    regionLabel: 'Delta • South-South',
    stateName: 'Delta',
    geopoliticalZone: 'south-south',
    registeredLocalLanguage: 'pcm',
    minorityPackId: 'urhobo',
    classId: 'p6',
    preferredLanguage: 'pcm',
    bridgeMode: true,
    masteryMap: {
      'p5-sci-energy': {
        lessonId: 'p5-sci-energy',
        probability: 0.78,
        attempts: 3,
        correctCount: 2,
        lastPracticedAt: '2026-12-11T16:15:00.000Z',
      },
    },
    orfHistory: [
      {
        id: 'orf-seed-delta',
        studentId: 'learner-delta-04',
        lessonId: 'p6-math-equations',
        classId: 'p6',
        language: 'pcm',
        wcpm: 48,
        accuracyPercent: 90,
        fluencyBand: 'Fluent',
        durationSeconds: 28,
        correctWords: 22,
        totalWords: 24,
        createdAt: '2026-12-11T16:30:00.000Z',
      },
    ],
    createdAt: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'learner-sokoto-04',
    alias: 'Learner-SK-04 (Musa)',
    regionLabel: 'Sokoto • North-West',
    stateName: 'Sokoto',
    geopoliticalZone: 'north-west',
    registeredLocalLanguage: 'ha',
    minorityPackId: 'fulfulde',
    classId: 'p2',
    preferredLanguage: 'ha',
    bridgeMode: true,
    masteryMap: {
      'p1-math-counting': {
        lessonId: 'p1-math-counting',
        probability: 0.54,
        attempts: 2,
        correctCount: 1,
        lastPracticedAt: '2026-12-11T08:30:00.000Z',
      },
    },
    orfHistory: [
      {
        id: 'orf-seed-4',
        studentId: 'learner-sokoto-04',
        lessonId: 'p2-math-naira',
        classId: 'p2',
        language: 'en',
        wcpm: 21,
        accuracyPercent: 68,
        fluencyBand: 'Developing',
        durationSeconds: 42,
        correctWords: 15,
        totalWords: 22,
        createdAt: '2026-12-11T08:45:00.000Z',
      },
    ],
    createdAt: '2026-12-01T08:00:00.000Z',
  },
];

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_PROFILES)) {
          db.createObjectStore(STORE_PROFILES, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
        if (!db.objectStoreNames.contains(STORE_CUSTOM_LESSONS)) {
          db.createObjectStore(STORE_CUSTOM_LESSONS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_ASSIGNMENTS)) {
          db.createObjectStore(STORE_ASSIGNMENTS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_SUBMISSIONS)) {
          db.createObjectStore(STORE_SUBMISSIONS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_MINORITY_TERMS)) {
          db.createObjectStore(STORE_MINORITY_TERMS, { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export function normalizeStudentProfile(raw: Partial<StudentProfile> & { id: string }): StudentProfile {
  const candidateState = (raw.stateName || raw.regionLabel || 'Kano').split('•')[0].trim();
  const inferred = getStateInfo(candidateState);
  const regLang: RegionalLanguageCode =
    raw.registeredLocalLanguage ??
    (raw.preferredLanguage && raw.preferredLanguage !== 'en'
      ? raw.preferredLanguage
      : inferred.defaultLang);
  return {
    id: raw.id,
    alias: raw.alias || 'Learner-NG',
    regionLabel: raw.regionLabel || `${inferred.state} • ${inferred.zoneLabel}`,
    stateName: raw.stateName || inferred.state,
    geopoliticalZone: raw.geopoliticalZone || inferred.zone,
    registeredLocalLanguage: regLang,
    minorityPackId: raw.minorityPackId,
    classId: raw.classId || 'p4',
    preferredLanguage: raw.preferredLanguage || regLang,
    bridgeMode: raw.bridgeMode ?? true,
    masteryMap: raw.masteryMap || {},
    orfHistory: raw.orfHistory || [],
    createdAt: raw.createdAt || new Date().toISOString(),
  };
}

export const SEED_CUSTOM_LESSONS: Lesson[] = [
  {
    id: 'custom-kano-p6-solar-pump',
    classId: 'p6',
    subject: 'basic-science',
    nerdcCode: 'KANO-P6-VILLAGE-01',
    estimatedMinutes: 15,
    prerequisiteIds: ['p5-sci-energy'],
    labType: 'circuit-solar',
    visualAid: 'solar-circuit-flow',
    isCustom: true,
    schoolLocation: 'Dawakin Tofa Primary School, Kano',
    authorName: 'Malam Ibrahim (P6 Teacher)',
    title: {
      en: 'Dawakin Tofa Village: Solar Borehole Pump & Tank Volume',
      ha: 'Ƙauyen Dawakin Tofa: Famfon Solar na Rijiyar Burtsatse da Girman Tanki',
      yo: 'Abúlé Dawakin Tofa: Pọ́ọ̀ǹpù Oòrùn àti Ìwọ̀n Àgbá Omi',
      ig: 'Obodo Dawakin Tofa: Pọmpụ Anyanwụ na Olu Tankị Mmiri',
    },
    objective: {
      en: 'Calculate how much water a village solar borehole stores and practice explaining solar circuits in English.',
      ha: 'Lissafa yawan ruwan da tankin solar na ƙauye yake ɗauka da koyon bayanin zagayen wutar rana da Turanci.',
      yo: 'Ṣírò iye omi tí àgbá solar abúlé lè gbà kí o sì kọ́ bí a ṣe ń ṣàlàyé rẹ̀ ní Gẹ̀ẹ́sì.',
      ig: 'Gụọ ole mmiri tankị anyanwụ obodo na-ebu ma mụta ịkọwa okirikiri anyanwụ na Bekee.',
    },
    sections: [
      {
        id: 'kano-p6-s1',
        heading: {
          en: 'Solar Energy + Tank Volume in Our Community',
          ha: 'Makamashin Rana da Girman Tankin Ruwa a Garinmu',
          yo: 'Agbára Oòrùn àti Ìwọ̀n Àgbá ní Àwùjọ Wa',
          ig: 'Ike Anyanwụ na Olu Tankị n’Obodo Anyị',
        },
        explanation: {
          en: 'Our school borehole uses solar panels to convert sunlight into electricity that pumps clean water into a rectangular tank (Volume = Length × Width × Height).',
          ha: 'Rijiyar burtsatse ta makarantarmu tana amfani da fanal na rana don mayar da hasken rana zuwa wuta mai tura ruwa cikin tanki (Girman ciki = Tsayi × Faɗi × Tsawo).',
          yo: 'Kànga ilé-ìwé wa ń lo pánẹ́lì oòrùn láti fa omi mímọ́ sínú àgbá onígun mẹ́rin (Ìwọ̀n ààyè = Gígùn × Fífẹ̀ × Gíga).',
          ig: 'Olulu mmiri ụlọ akwụkwọ anyị na-eji panelụ anyanwụ ebupụta mmiri dị ọcha n’ime tankị (Olu = Ogologo × Obosara × Ịdị elu).',
        },
        nigerianContext: {
          en: 'At Dawakin Tofa Primary 6, a 2m × 2m × 1m village tank holds 4 cubic meters (4,000 litres) of water for pupils.',
          ha: 'A Firamare 6 na Dawakin Tofa, tanki mai 2m × 2m × 1m yana ɗaukar lita 4,000 na ruwan sha ga ɗalibai.',
          yo: 'Ní Primary 6 Dawakin Tofa, àgbá 2m × 2m × 1m ń gbà lítà 4,000 omi fún àwọn akẹ́kọ̀ọ́.',
          ig: 'Na Pịraịmarị 6 Dawakin Tofa, tankị 2m × 2m × 1m na-ebu lita 4,000 nke mmiri maka ụmụ akwụkwọ.',
        },
        formulaOrRule: 'Volume = L × W × H  |  1 m³ = 1,000 Litres',
      },
    ],
    keyTermIds: ['solar-energy', 'volume', 'water', 'electricity-circuit'],
    readingPassage: {
      id: 'kano-p6-read',
      title: {
        en: 'Clean Solar Water for Dawakin Tofa',
        ha: 'Ruwan Solar Mai Tsafta a Dawakin Tofa',
        yo: 'Omi Solar Mímọ́ fún Dawakin Tofa',
        ig: 'Mmiri Anyanwụ Dị Ọcha maka Dawakin Tofa',
      },
      text: {
        en: 'Bright Kano sunlight powers the solar borehole pump at school. Clean water fills our tank so Primary 6 students stay healthy and ready to learn.',
        ha: 'Hasken rana mai ƙarfi a Kano yana kunna famfon solar a makaranta. Ruwa mai tsafta yana cika tankinmu don ɗaliban Firamare 6 su kasance lafiya.',
        yo: 'Ìmọ́lẹ̀ oòrùn Kano ń tan pọ́ọ̀ǹpù solar ilé-ìwé. Omi mímọ́ ń kún àgbá wa kí àwọn akẹ́kọ̀ọ́ Primary 6 lè wà ní ìlera.',
        ig: 'Ìhè anyanwụ Kano na-enye pọmpụ anyanwụ ike n’ụlọ akwụkwọ. Mmiri dị ọcha na-ejupụta tankị anyị maka ụmụ akwụkwọ Pịraịmarị 6.',
      },
      targetWcpm: 75,
      keyFocusWords: ['sunlight', 'solar', 'borehole', 'clean', 'volume'],
    },
    quiz: [
      {
        id: 'kano-p6-q1',
        prompt: {
          en: 'A village tank is 2 m long, 2 m wide, and 1 m high. What is its volume?',
          ha: 'Tankin ƙauye yana da tsayi 2 m, faɗi 2 m, tsawo 1 m. Menene girman cikinsa (volume)?',
          yo: 'Àgbá abúlé gùn ní 2 m, fẹ̀ ní 2 m, ga ní 1 m. Kí ni ìwọ̀n ààyè inú rẹ̀?',
          ig: 'Tankị obodo dị 2 m n’ogologo, 2 m n’obosara, na 1 m n’ịdị elu. Gịnị bụ olu ya?',
        },
        options: [
          { en: '4 m³ (4,000 litres)', ha: '4 m³ (lita 4,000)', yo: '4 m³ (lítà 4,000)', ig: '4 m³ (lita 4,000)' },
          { en: '5 m³', ha: '5 m³', yo: '5 m³', ig: '5 m³' },
          { en: '2 m³', ha: '2 m³', yo: '2 m³', ig: '2 m³' },
        ],
        correctIndex: 0,
        hint: { en: 'Multiply 2 × 2 × 1.', ha: 'Ninka 2 × 2 × 1.', yo: 'Sọ 2 × 2 × 1 di púpọ̀.', ig: 'Mụbaa 2 × 2 × 1.' },
        explanation: { en: '2 × 2 × 1 = 4 m³, which holds 4,000 litres.', ha: '2 × 2 × 1 = 4 m³ (lita 4,000).', yo: '2 × 2 × 1 = 4 m³ (lítà 4,000).', ig: '2 × 2 × 1 = 4 m³ (lita 4,000).' },
      },
      {
        id: 'kano-p6-q2',
        prompt: {
          en: 'What energy source drives the borehole solar panels during the day?',
          ha: 'Wane irin makamashi ne ke tafiyar da fanal na rana da rana?',
          yo: 'Orísun agbára wo ló ń ṣiṣẹ́ lórí pánẹ́lì oòrùn ní ọ̀sán?',
          ig: 'Kedu isi iyi ike na-arụ ọrụ na panelụ anyanwụ n’ehihie?',
        },
        options: [
          { en: 'Sunlight (Solar energy)', ha: 'Hasken rana (Makamashin rana)', yo: 'Ìmọ́lẹ̀ oòrùn (Agbára oòrùn)', ig: 'Ìhè anyanwụ (Ike anyanwụ)' },
          { en: 'Ice blocks', ha: 'Ƙanƙara', yo: 'Yìnyín', ig: 'Ice' },
          { en: 'Dry sand', ha: 'Busasshen yashi', yo: 'Yanrìn gbígbẹ', ig: 'Ájá kpọrọ nkụ' },
        ],
        correctIndex: 0,
        hint: { en: 'Solar panels collect energy from the sun.', ha: 'Fanal yana tattara hasken rana.', yo: 'Pánẹ́lì ń gba ìmọ́lẹ̀ láti oòrùn.', ig: 'Panelụ na-anakọta ìhè site n’anyanwụ.' },
        explanation: { en: 'Solar panels convert sunlight directly into electrical power.', ha: 'Fanal yana mayar da hasken rana zuwa wutar lantarki.', yo: 'Pánẹ́lì oòrùn ń yí ìmọ́lẹ̀ oòrùn di iná.', ig: 'Panelụ anyanwụ na-agbanwe ìhè ka ọ bụrụ ọkụ.' },
      },
      {
        id: 'kano-p6-q3',
        prompt: {
          en: 'Why must the solar pump circuit switch be CLOSED for water to pump?',
          ha: 'Me ya sa dole makunnin zagayen wutar famfo ya kasance a RUFE?',
          yo: 'Kí ló dé tí ìyípadà iná gbọ́dọ̀ wà ní PÍPA kí pọ́ọ̀ǹpù lè ṣiṣẹ́?',
          ig: 'Gịnị mere mgba ọkụ ga-eji mechie ka pọmpụ rụọ ọrụ?',
        },
        options: [
          { en: 'A closed circuit allows electric current to flow to the pump', ha: 'Rufaffen zagaye yana barin wuta ta gudana zuwa famfo', yo: 'Ìṣàn tó pé ń jẹ́ kí iná dé pọ́ọ̀ǹpù', ig: 'Okirikiri mechiri emechi na-eme ka ọkụ ruo pọmpụ' },
          { en: 'To stop water from flowing', ha: 'Don hana ruwa gudana', yo: 'Láti dá omi dúró', ig: 'Iji kwụsị mmiri' },
          { en: 'To cool down the sun', ha: 'Don sanyaya rana', yo: 'Láti tutù oòrùn', ig: 'Iji mee ka anyanwụ jụọ oyi' },
        ],
        correctIndex: 0,
        hint: { en: 'Electric current only travels along an unbroken loop.', ha: 'Wuta tana tafiya ne kawai a rufaffen zagaye.', yo: 'Iná ń ṣàn ní ọ̀nà tí kò já nìkan.', ig: 'Ọkụ na-eru naanị n’okirikiri na-egbajighị.' },
        explanation: { en: 'Closing the switch completes the electrical loop so current reaches the motor.', ha: 'Rufe makunni yana kammala hanyar wuta zuwa famfo.', yo: 'Pípa ìyípadà ń pari ọ̀nà iná.', ig: 'Imechi mgba ọkụ na-emecha okirikiri ọkụ.' },
      },
    ],
  },
];

export const SEED_ASSIGNMENTS: PracticeAssignment[] = [
  {
    id: 'assign-kano-p6-01',
    title: {
      en: 'Primary 6 Home Practice: Solar Borehole & Tank Volume',
      ha: 'Aikin Gida na Firamare 6: Famfon Solar da Girman Tanki',
      yo: 'Iṣẹ́ Ilé Primary 6: Pọ́ọ̀ǹpù Oòrùn àti Ìwọ̀n Àgbá',
      ig: 'Ọrụ Ụlọ Pịraịmarị 6: Pọmpụ Anyanwụ na Olu Tankị',
    },
    teacherNote: {
      en: 'Practice the Solar Borehole visual aid and answer all 3 quiz questions in English when you get home on your tablet.',
      ha: 'Kalli hoton Solar Borehole sannan ka amsa tambayoyin da Turanci idan ka koma gida da tablet ɗinka.',
      yo: 'Wo àwòrán Solar Borehole kí o sì dáhùn gbogbo ìbéèrè ní Gẹ̀ẹ́sì nígbà tí o bá dé ilé.',
      ig: 'Lee onyonyo Solar Borehole ma zaa ajụjụ 3 niile na Bekee mgbe ị lọtara ụlọ na tablẹtị gị.',
    },
    schoolLocation: 'Dawakin Tofa Primary School, Kano',
    teacherAlias: 'Malam Ibrahim (P6 Teacher)',
    classId: 'p6',
    lessonIds: ['custom-kano-p6-solar-pump', 'p6-math-equations'],
    requireEnglishPractice: true,
    requireReadingLab: true,
    dueDate: '2026-12-18',
    createdAt: '2026-12-13T08:00:00.000Z',
    syncStatus: 'queued-for-sync',
  },
];

export const SEED_SUBMISSIONS: AssignmentSubmission[] = [];

export async function loadProfiles(): Promise<{
  profiles: StudentProfile[];
  activeId: string;
}> {
  try {
    if (typeof indexedDB !== 'undefined') {
      const db = await getDb();
      let profiles = (await db.getAll(STORE_PROFILES)) as StudentProfile[];
      if (profiles.length === 0) {
        const tx = db.transaction(STORE_PROFILES, 'readwrite');
        for (const seed of SEED_STUDENTS) {
          await tx.store.put(seed);
        }
        await tx.done;
        profiles = [...SEED_STUDENTS];
        profiles = profiles.map((p) => normalizeStudentProfile(p));
      }
      const savedActive = (await db.get(STORE_META, 'activeStudentId')) as
        | string
        | undefined;
      const activeId =
        savedActive && profiles.some((p) => p.id === savedActive)
          ? savedActive
          : profiles[0].id;
      return { profiles, activeId };
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    const profiles: StudentProfile[] = (
      raw ? JSON.parse(raw) : [...SEED_STUDENTS]
    ).map((p: Partial<StudentProfile> & { id: string }) => normalizeStudentProfile(p));
    if (!raw) {
      localStorage.setItem(FALLBACK_KEY, JSON.stringify(profiles));
    }
    const savedActive = localStorage.getItem(FALLBACK_ACTIVE_KEY);
    const activeId =
      savedActive && profiles.some((p) => p.id === savedActive)
        ? savedActive
        : profiles[0].id;
    return { profiles, activeId };
  } catch {
    return { profiles: [...SEED_STUDENTS], activeId: SEED_STUDENTS[0].id };
  }
}

export async function saveProfile(profile: StudentProfile): Promise<void> {
  try {
    if (typeof indexedDB !== 'undefined') {
      const db = await getDb();
      await db.put(STORE_PROFILES, profile);
      return;
    }
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(FALLBACK_KEY);
    const list: StudentProfile[] = raw ? JSON.parse(raw) : [...SEED_STUDENTS];
    const idx = list.findIndex((p) => p.id === profile.id);
    if (idx >= 0) list[idx] = profile;
    else list.push(profile);
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota issues in private mode
  }
}

export async function saveActiveStudentId(studentId: string): Promise<void> {
  try {
    if (typeof indexedDB !== 'undefined') {
      const db = await getDb();
      await db.put(STORE_META, studentId, 'activeStudentId');
      return;
    }
  } catch {
    // Fallback
  }
  try {
    localStorage.setItem(FALLBACK_ACTIVE_KEY, studentId);
  } catch {
    // Ignore
  }
}

export function createPseudonymousProfile(params: {
  alias: string;
  stateName?: string;
  regionLabel?: string;
  classId: ClassId;
  registeredLocalLanguage?: RegionalLanguageCode;
  preferredLanguage?: LanguageCode;
  minorityPackId?: MinorityPackId;
}): StudentProfile {
  const stateCandidate = (params.stateName || params.regionLabel || 'Kano').split('•')[0].trim();
  const stateInfo = getStateInfo(stateCandidate);
  const regLang: RegionalLanguageCode =
    params.registeredLocalLanguage ??
    (params.preferredLanguage && params.preferredLanguage !== 'en'
      ? params.preferredLanguage
      : stateInfo.defaultLang);
  return {
    id: `learner-${Date.now().toString(36)}`,
    alias: params.alias.trim() || 'Learner-NG',
    regionLabel: params.regionLabel?.trim() || `${stateInfo.state} • ${stateInfo.zoneLabel}`,
    stateName: stateInfo.state,
    geopoliticalZone: stateInfo.zone,
    registeredLocalLanguage: regLang,
    minorityPackId: params.minorityPackId,
    classId: params.classId,
    preferredLanguage: params.preferredLanguage || regLang,
    bridgeMode: true,
    masteryMap: {},
    orfHistory: [],
    createdAt: new Date().toISOString(),
  };
}

/**
 * Generates DPG Indicator #6 compliant Non-PII anonymized CSV telemetry
 * for school/state EMIS reporting without exposing student names or personal data.
 */
export function buildAnonymizedCsv(profiles: StudentProfile[]): string {
  const header = [
    'pseudonym_id',
    'region',
    'nerdc_class',
    'preferred_lang',
    'topics_attempted',
    'topics_mastered_85pct',
    'avg_bkt_mastery_pct',
    'latest_orf_wcpm',
    'latest_orf_accuracy_pct',
    'latest_fluency_band',
  ].join(',');

  const rows = profiles.map((p, index) => {
    const states = Object.values(p.masteryMap);
    const mastered = states.filter((s) => s.probability >= 0.85).length;
    const avgMastery =
      states.length > 0
        ? Math.round(
            (states.reduce((s, x) => s + x.probability, 0) / states.length) *
              100
          )
        : 0;
    const latestOrf: OrfAttempt | undefined =
      p.orfHistory[p.orfHistory.length - 1];

    return [
      `ANON-NG-${String(index + 1).padStart(3, '0')}`,
      `"${p.regionLabel}"`,
      p.classId.toUpperCase(),
      p.preferredLanguage.toUpperCase(),
      states.length,
      mastered,
      avgMastery,
      latestOrf ? latestOrf.wcpm : '',
      latestOrf ? latestOrf.accuracyPercent : '',
      latestOrf ? latestOrf.fluencyBand : '',
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export function buildAnonymizedDpgJson(profiles: StudentProfile[]): string {
  const payload = {
    schema: 'sabistem-dpg-nonpii-v1',
    exportedAt: new Date().toISOString(),
    license: 'CC-BY-4.0',
    piiIncluded: false,
    learnersCount: profiles.length,
    records: profiles.map((p, idx) => ({
      pseudonymId: `ANON-NG-${String(idx + 1).padStart(3, '0')}`,
      region: p.regionLabel,
      classId: p.classId,
      preferredLanguage: p.preferredLanguage,
      bridgeMode: p.bridgeMode,
      bktMasteryStates: Object.values(p.masteryMap),
      orfMetrics: p.orfHistory.map((o) => ({
        classId: o.classId,
        lessonId: o.lessonId,
        language: o.language,
        wcpm: o.wcpm,
        accuracyPercent: o.accuracyPercent,
        fluencyBand: o.fluencyBand,
      })),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function readStoreOrFallback<T>(
  storeName: string,
  fallbackKey: string,
  seeds: T[]
): Promise<T[]> {
  try {
    if (typeof indexedDB !== 'undefined') {
      const db = await getDb();
      let items = (await db.getAll(storeName)) as T[];
      if (items.length === 0 && seeds.length > 0) {
        const tx = db.transaction(storeName, 'readwrite');
        for (const seed of seeds) {
          await tx.store.put(seed);
        }
        await tx.done;
        items = [...seeds];
      }
      return items;
    }
  } catch {
    // Fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(fallbackKey);
    if (raw) return JSON.parse(raw) as T[];
    localStorage.setItem(fallbackKey, JSON.stringify(seeds));
    return [...seeds];
  } catch {
    return [...seeds];
  }
}

async function putItemOrFallback<T extends { id: string }>(
  storeName: string,
  fallbackKey: string,
  item: T
): Promise<void> {
  try {
    if (typeof indexedDB !== 'undefined') {
      const db = await getDb();
      await db.put(storeName, item);
      return;
    }
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(fallbackKey);
    const list: T[] = raw ? JSON.parse(raw) : [];
    const idx = list.findIndex((x) => x.id === item.id);
    if (idx >= 0) list[idx] = item;
    else list.push(item);
    localStorage.setItem(fallbackKey, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
}

export async function loadClassroomData(): Promise<{
  customLessons: Lesson[];
  assignments: PracticeAssignment[];
  submissions: AssignmentSubmission[];
}> {
  const [customLessons, assignments, submissions] = await Promise.all([
    readStoreOrFallback<Lesson>(
      STORE_CUSTOM_LESSONS,
      FALLBACK_CUSTOM_LESSONS_KEY,
      SEED_CUSTOM_LESSONS
    ),
    readStoreOrFallback<PracticeAssignment>(
      STORE_ASSIGNMENTS,
      FALLBACK_ASSIGNMENTS_KEY,
      SEED_ASSIGNMENTS
    ),
    readStoreOrFallback<AssignmentSubmission>(
      STORE_SUBMISSIONS,
      FALLBACK_SUBMISSIONS_KEY,
      SEED_SUBMISSIONS
    ),
  ]);
  return { customLessons, assignments, submissions };
}

export async function saveCustomLesson(lesson: Lesson): Promise<void> {
  await putItemOrFallback(STORE_CUSTOM_LESSONS, FALLBACK_CUSTOM_LESSONS_KEY, lesson);
}

export async function saveAssignment(assignment: PracticeAssignment): Promise<void> {
  await putItemOrFallback(STORE_ASSIGNMENTS, FALLBACK_ASSIGNMENTS_KEY, assignment);
}

export async function saveSubmission(
  submission: AssignmentSubmission
): Promise<void> {
  await putItemOrFallback(STORE_SUBMISSIONS, FALLBACK_SUBMISSIONS_KEY, submission);
}

export async function importClassroomPackToDb(
  pack: OfflineClassroomPack
): Promise<void> {
  if (pack.environment) {
    await saveClassroomEnvironment(pack.environment);
  }
  for (const lesson of pack.customLessons) {
    await saveCustomLesson(lesson);
  }
  for (const assignment of pack.assignments) {
    await saveAssignment(assignment);
  }
}

export async function markAssignmentsSynced(
  assignments: PracticeAssignment[]
): Promise<PracticeAssignment[]> {
  const updated = assignments.map((a) => ({
    ...a,
    syncStatus: 'synced' as const,
  }));
  for (const a of updated) {
    await saveAssignment(a);
  }
  return updated;
}

export async function loadCustomMinorityTerms(): Promise<CustomMinorityTerm[]> {
  return readStoreOrFallback<CustomMinorityTerm>(
    STORE_MINORITY_TERMS,
    FALLBACK_MINORITY_TERMS_KEY,
    []
  );
}

export async function saveCustomMinorityTerm(
  term: CustomMinorityTerm
): Promise<void> {
  await putItemOrFallback(STORE_MINORITY_TERMS, FALLBACK_MINORITY_TERMS_KEY, term);
}

export async function loadClassroomEnvironment(): Promise<ClassroomEnvironmentConfig> {
  try {
    if (typeof indexedDB !== 'undefined') {
      const db = await getDb();
      const saved = (await db.get(STORE_META, 'classroomEnv')) as
        | ClassroomEnvironmentConfig
        | undefined;
      if (saved && Array.isArray(saved.assignedClasses) && saved.assignedClasses.length > 0) {
        return saved;
      }
    }
  } catch {
    // Fallback
  }
  try {
    const raw = localStorage.getItem(FALLBACK_CLASSROOM_ENV_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ClassroomEnvironmentConfig;
      if (parsed && Array.isArray(parsed.assignedClasses) && parsed.assignedClasses.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore
  }
  return { ...DEFAULT_CLASSROOM_ENV };
}

export async function saveClassroomEnvironment(
  env: ClassroomEnvironmentConfig
): Promise<void> {
  try {
    if (typeof indexedDB !== 'undefined') {
      const db = await getDb();
      await db.put(STORE_META, env, 'classroomEnv');
    }
  } catch {
    // Fallback
  }
  try {
    localStorage.setItem(FALLBACK_CLASSROOM_ENV_KEY, JSON.stringify(env));
  } catch {
    // Ignore
  }
}
