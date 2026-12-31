import {
  ClassId,
  EducationTier,
  Lesson,
  SubjectId,
  TeacherGuide,
} from '../types/curriculum';

export interface LessonHierarchyMeta {
  term: 1 | 2 | 3;
  topic: string;
  sequenceOrder: number;
}

export const SUBJECT_DISPLAY: Record<SubjectId, string> = {
  math: 'Mathematics',
  'basic-science': 'Basic Science & Tech',
  'digital-tech': 'Digital Technologies',
  'stem-literacy': 'STEM Literacy',
};

export const EDUCATION_TIER_DISPLAY: Record<EducationTier, string> = {
  'lower-basic': 'Lower Basic (Primary 1–3)',
  'middle-basic': 'Middle Basic (Primary 4–6)',
  'upper-basic': 'Upper Basic (JSS 1–3)',
};

export function getEducationTierForClass(classId: ClassId): EducationTier {
  if (classId === 'p1' || classId === 'p2' || classId === 'p3') {
    return 'lower-basic';
  }
  if (classId === 'p4' || classId === 'p5' || classId === 'p6') {
    return 'middle-basic';
  }
  return 'upper-basic';
}

export const LESSON_HIERARCHY_META: Record<string, LessonHierarchyMeta> = {
  'p1-math-counting': { term: 1, topic: 'Whole Numbers & Place Value', sequenceOrder: 1 },
  'p1-sci-living': { term: 1, topic: 'Living & Non-Living Things', sequenceOrder: 2 },
  'p2-math-naira': { term: 2, topic: 'Money, Naira & Change', sequenceOrder: 1 },
  'p2-sci-plants': { term: 2, topic: 'Plants, Soil & Roots', sequenceOrder: 2 },
  'p3-math-fractions': { term: 1, topic: 'Fractions & Equal Parts', sequenceOrder: 1 },
  'p3-sci-water': { term: 2, topic: 'Water Cycle & Sanitation', sequenceOrder: 2 },
  'p4-math-area': { term: 1, topic: 'Measurement: Area & Perimeter', sequenceOrder: 1 },
  'p4-sci-matter': { term: 2, topic: 'States of Matter & Heat', sequenceOrder: 2 },
  'p5-math-ratios': { term: 1, topic: 'Ratios & Proportions', sequenceOrder: 1 },
  'p5-sci-energy': { term: 2, topic: 'Solar Energy & Simple Circuits', sequenceOrder: 2 },
  'p6-math-equations': { term: 1, topic: 'Simple Equations & Volume', sequenceOrder: 1 },
  'p6-dig-hardware': { term: 2, topic: 'Computer Hardware & Safety', sequenceOrder: 2 },
  'jss1-math-binary': { term: 1, topic: 'Number Bases & Binary', sequenceOrder: 1 },
  'jss1-sci-cells': { term: 2, topic: 'Living Cells & Microscopes', sequenceOrder: 2 },
  'jss2-math-pythagoras': { term: 1, topic: 'Geometry & Pythagoras Theorem', sequenceOrder: 1 },
  'jss2-sci-solar': { term: 2, topic: 'Renewable Solar PV Systems', sequenceOrder: 2 },
  'jss3-math-stats': { term: 1, topic: 'Statistics & Data Analysis', sequenceOrder: 1 },
  'jss3-dig-ai': { term: 2, topic: 'Logic Gates & Safe AI', sequenceOrder: 2 },
  'jss3-dig-robotics': { term: 3, topic: 'Robotics & Autonomous Systems', sequenceOrder: 3 },
  'custom-kano-p6-solar-pump': { term: 2, topic: 'Community Solar Borehole', sequenceOrder: 3 },
};

export function getLessonHierarchyMeta(lesson: Lesson): LessonHierarchyMeta {
  if (lesson.term && lesson.topic && lesson.sequenceOrder) {
    return {
      term: lesson.term,
      topic: lesson.topic,
      sequenceOrder: lesson.sequenceOrder,
    };
  }
  return (
    LESSON_HIERARCHY_META[lesson.id] ?? {
      term: 2,
      topic: SUBJECT_DISPLAY[lesson.subject] ?? 'General STEM',
      sequenceOrder: 9,
    }
  );
}

const CUSTOM_GUIDES: Record<string, Partial<TeacherGuide>> = {
  'p4-sci-matter': {
    materialsNeeded: ['Clean cup of water', 'Ice cube or stone', 'Chalkboard diagram'],
    teachingSteps: [
      'Ask pupils to name one solid, one liquid, and one gas from their home kitchen in their mother tongue.',
      'Walk through the SabiSTEM States of Matter visual aid and let pupils adjust temperature in the interactive lab.',
      'Bridge key exam terms (Solid, Liquid, Gas, Evaporation) into English before starting the 3-item quiz.',
    ],
    bilingualTip:
      'Let learners explain particle spacing in their local language first, then repeat the official English keyword aloud twice.',
    commonMisconception:
      'Pupils often think steam disappears permanently rather than changing into invisible water vapour gas.',
    differentiationNote:
      'Pair developing readers with a peer during the Reading Practice step and use the offline Word Check mode.',
  },
  'p4-math-area': {
    materialsNeeded: ['Ruler or 1-metre string', 'Notebook grid paper'],
    teachingSteps: [
      'Have pupils trace the border (perimeter) vs the inside surface (area) of their desk with a finger.',
      'Model Length × Width on the grid visual aid and compare two rectangles with different shapes.',
      'Assign the quiz in English practice mode to build familiarity with NERDC exam wording.',
    ],
    bilingualTip:
      'Distinguish "border around" (perimeter) from "space inside" (area) using familiar farm plot fencing examples.',
    commonMisconception:
      'Learners frequently add length + width instead of multiplying when asked for area.',
    differentiationNote:
      'Start with small whole-number grids (2×3, 3×4) before larger classroom dimensions.',
  },
  'p5-sci-energy': {
    materialsNeeded: ['Torch battery (1.5V)', 'Small bulb or LED', 'Two short copper wires (optional)'],
    teachingSteps: [
      'Ask how solar streetlights or borehole pumps work in the community.',
      'Demonstrate open vs closed switch states in the Solar Circuit lab and observe bulb brightness.',
      'Connect solar panel sunlight intensity to electrical energy before the quiz.',
    ],
    bilingualTip:
      'Contrast "open switch" (broken loop, no light) vs "closed switch" (complete loop, light ON) carefully, as "open" can mean "turn on" in everyday speech.',
    commonMisconception:
      'Many learners assume "open switch" means electricity flows freely—reinforce that a closed bridge lets current cross.',
    differentiationNote:
      'Allow learners who master P5 Solar Circuits early to preview the JSS 2 Solar PV sizing concepts.',
  },
};

export function getTeacherGuide(lesson: Lesson): TeacherGuide {
  const specific = CUSTOM_GUIDES[lesson.id];
  return {
    lessonId: lesson.id,
    durationMinutes: specific?.durationMinutes ?? Math.max(25, lesson.estimatedMinutes + 15),
    materialsNeeded: specific?.materialsNeeded ?? [
      'Student tablet/phone with SabiSTEM cached offline',
      'Chalkboard or exercise book for worked examples',
    ],
    teachingSteps: specific?.teachingSteps ?? [
      `Introduce "${lesson.title.en}" using the local-language context before showing the English exam title.`,
      'Explore the visual illustration and interactive STEM activity together as one focused step.',
      'Guide learners through the Reading Practice passage and end with the short mastery check.',
    ],
    bilingualTip:
      specific?.bilingualTip ??
      'Keep Bilingual Bridge enabled while introducing new concepts, then switch to Practice in English for exam readiness.',
    commonMisconception:
      specific?.commonMisconception ??
      'Learners may memorize English definitions without linking them to real community examples—ask them to explain the idea in their home language first.',
    differentiationNote:
      specific?.differentiationNote ??
      'Use offline Word Check in Reading Practice for learners who need extra decoding support, and review BKT mastery scores in Reports.',
  };
}
