import { ClassId, Lesson, SubjectId } from '../types/curriculum';
import { NERDC_CLASSES, CLASS_BY_ID } from './nerdcClasses';
import { LOWER_BASIC_LESSONS } from './lessonsLowerBasic';
import { MIDDLE_BASIC_LESSONS } from './lessonsMiddleBasic';
import { UPPER_BASIC_LESSONS } from './lessonsUpperBasic';

export { NERDC_CLASSES, CLASS_BY_ID };

export const ALL_LESSONS: Lesson[] = [
  ...LOWER_BASIC_LESSONS,
  ...MIDDLE_BASIC_LESSONS,
  ...UPPER_BASIC_LESSONS,
];

export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.id, lesson])
);

export function getLessonsForClass(classId: ClassId): Lesson[] {
  return ALL_LESSONS.filter((lesson) => lesson.classId === classId);
}

export const SUBJECT_LABELS: Record<
  SubjectId,
  { en: string; ha: string; yo: string; ig: string; pcm: string; badgeClass: string }
> = {
  math: {
    en: 'Mathematics',
    ha: 'Lissafi',
    yo: 'Ìṣirò',
    ig: 'Mgbakọ na Mwepụ',
    pcm: 'Maths & Calculation',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  'basic-science': {
    en: 'Basic / Intermediate Science',
    ha: 'Kimiyya da Fasaha',
    yo: 'Sáyẹ́ǹsì Ìpìlẹ̀',
    ig: 'Sayensị Ntọala',
    pcm: 'Science & Nature',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  'digital-tech': {
    en: 'Digital Technologies',
    ha: 'Fasahar Zamani',
    yo: 'Ìmọ̀ Ẹ̀rọ Ayélujára',
    ig: 'Teknụzụ Dijitalụ',
    pcm: 'Computer, AI & Robotics',
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  'stem-literacy': {
    en: 'STEM Literacy',
    ha: 'Karatun Kimiyya',
    yo: 'Kíkà Sáyẹ́ǹsì',
    ig: 'Ọgụgụ Sayensị',
    pcm: 'Science Reading',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
};
