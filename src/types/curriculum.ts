export type RegionalLanguageCode = 'ha' | 'yo' | 'ig' | 'pcm';

export type LanguageCode = 'en' | RegionalLanguageCode;

export type LocalizedText = Record<'en' | 'ha' | 'yo' | 'ig', string> & {
  pcm?: string;
};

export type EducationTier = 'lower-basic' | 'middle-basic' | 'upper-basic';

export type AppRole = 'student' | 'teacher';

export type GeopoliticalZone =
  | 'north-west'
  | 'north-east'
  | 'north-central'
  | 'south-west'
  | 'south-east'
  | 'south-south';

export type MinorityPackId =
  | 'none'
  | 'urhobo'
  | 'ibibio'
  | 'edo'
  | 'fulfulde'
  | 'kanuri'
  | 'tiv';

export type ClassId =
  | 'p1'
  | 'p2'
  | 'p3'
  | 'p4'
  | 'p5'
  | 'p6'
  | 'jss1'
  | 'jss2'
  | 'jss3';

export type SubjectId =
  | 'math'
  | 'basic-science'
  | 'digital-tech'
  | 'stem-literacy';

export type InteractiveLabType =
  | 'naira-fractions'
  | 'circuit-solar'
  | 'water-matter'
  | 'binary-logic'
  | 'geometry-pythagoras'
  | 'plant-cell'
  | 'data-chart'
  | 'robotics-rover';

export type VisualAidType =
  | 'counting-bundles'
  | 'living-vs-nonliving'
  | 'naira-market'
  | 'plant-roots-soil'
  | 'fraction-melon'
  | 'water-cycle'
  | 'area-perimeter-grid'
  | 'states-of-matter'
  | 'ratios-rainfall'
  | 'solar-circuit-flow'
  | 'equations-tank'
  | 'computer-hardware-flow'
  | 'binary-switches'
  | 'plant-animal-cell'
  | 'pythagoras-squares'
  | 'solar-pv-system'
  | 'stats-probability'
  | 'ai-logic-gates'
  | 'robotics-rover';

export interface ClassDefinition {
  id: ClassId;
  tier: EducationTier;
  tierLabel: LocalizedText;
  label: string;
  labelByLang: LocalizedText;
  shortLabel: string;
  ageRange: string;
  nerdcFocus: LocalizedText;
  targetWcpmBenchmark: number;
}

export interface LessonSection {
  id: string;
  heading: LocalizedText;
  explanation: LocalizedText;
  nigerianContext: LocalizedText;
  formulaOrRule?: string;
}

export interface QuizQuestion {
  id: string;
  prompt: LocalizedText;
  options: LocalizedText[];
  correctIndex: number;
  hint: LocalizedText;
  explanation: LocalizedText;
}

export interface ReadingPassage {
  id: string;
  title: LocalizedText;
  text: LocalizedText;
  targetWcpm: number;
  keyFocusWords: string[];
}

export interface Lesson {
  id: string;
  classId: ClassId;
  subject: SubjectId;
  nerdcCode: string;
  term?: 1 | 2 | 3;
  topic?: string;
  sequenceOrder?: number;
  estimatedMinutes: number;
  prerequisiteIds: string[];
  labType: InteractiveLabType;
  visualAid: VisualAidType;
  isCustom?: boolean;
  schoolLocation?: string;
  authorName?: string;
  title: LocalizedText;
  objective: LocalizedText;
  sections: LessonSection[];
  keyTermIds: string[];
  readingPassage: ReadingPassage;
  quiz: QuizQuestion[];
}

export interface TeacherGuide {
  lessonId: string;
  durationMinutes: number;
  materialsNeeded: string[];
  teachingSteps: string[];
  bilingualTip: string;
  commonMisconception: string;
  differentiationNote: string;
}

export interface LessonProgressRecord {
  currentStep: number;
  completed: boolean;
  completedAt?: string;
  updatedAt: string;
}

export interface StemLexiconEntry {
  id: string;
  category:
    | 'Numbers & Operations'
    | 'Geometry & Measurement'
    | 'Matter & Environment'
    | 'Energy & Solar'
    | 'Life & Agriculture'
    | 'Digital & AI';
  tier: EducationTier;
  terms: LocalizedText;
  phonetic: Record<'ha' | 'yo' | 'ig' | 'pcm', string>;
  example: LocalizedText;
}

export type MasteryBand =
  | 'not-started'
  | 'developing'
  | 'approaching'
  | 'mastered';

export interface TopicMasteryState {
  lessonId: string;
  probability: number;
  attempts: number;
  correctCount: number;
  lastPracticedAt: string;
}

export type FluencyBand = 'Emerging' | 'Developing' | 'Fluent' | 'Advanced';

export interface OrfAttempt {
  id: string;
  studentId: string;
  lessonId: string;
  classId: ClassId;
  language: LanguageCode;
  wcpm: number;
  accuracyPercent: number;
  fluencyBand: FluencyBand;
  durationSeconds: number;
  correctWords: number;
  totalWords: number;
  createdAt: string;
}

export interface StudentProfile {
  id: string;
  alias: string;
  regionLabel: string;
  stateName: string;
  geopoliticalZone: GeopoliticalZone;
  registeredLocalLanguage: RegionalLanguageCode;
  minorityPackId?: MinorityPackId;
  classId: ClassId;
  preferredLanguage: LanguageCode;
  bridgeMode: boolean;
  masteryMap: Record<string, TopicMasteryState>;
  lessonProgressMap?: Record<string, LessonProgressRecord>;
  orfHistory: OrfAttempt[];
  createdAt: string;
}

export type SyncStatus = 'local-only' | 'queued-for-sync' | 'synced';
export type AssignmentStatus = 'active' | 'withdrawn';

export interface PracticeAssignment {
  id: string;
  title: LocalizedText;
  teacherNote: LocalizedText;
  schoolLocation: string;
  teacherAlias: string;
  classId: ClassId;
  lessonIds: string[];
  requireEnglishPractice: boolean;
  requireReadingLab: boolean;
  dueDate: string;
  createdAt: string;
  updatedAt?: string;
  status?: AssignmentStatus;
  syncStatus: SyncStatus;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentAlias: string;
  classId: ClassId;
  completedLessonIds: string[];
  avgQuizMasteryPct: number;
  bestWcpm?: number;
  practicedInEnglish: boolean;
  submittedAt: string;
}

export interface ClassroomEnvironmentConfig {
  teacherName: string;
  schoolName: string;
  stateName: string;
  geopoliticalZone: GeopoliticalZone;
  regionLabel: string;
  registeredLocalLanguage: RegionalLanguageCode;
  minorityPackId: MinorityPackId;
  assignedClasses: ClassId[];
  activeLessonIds: string[];
  updatedAt: string;
}

export interface OfflineClassroomPack {
  version: 1;
  kind: 'SABI-PACK';
  exportedAt: string;
  schoolLocation: string;
  environment?: ClassroomEnvironmentConfig;
  customLessons: Lesson[];
  assignments: PracticeAssignment[];
}

export interface OfflineCompletionReceipt {
  version: 1;
  kind: 'SABI-DONE';
  exportedAt: string;
  submission: AssignmentSubmission;
}

export interface CustomMinorityTerm {
  id: string;
  packId: Exclude<MinorityPackId, 'none'>;
  lexiconId: string;
  englishTerm: string;
  localTerm: string;
  phonetic?: string;
}
