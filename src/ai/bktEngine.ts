import {
  ClassId,
  Lesson,
  MasteryBand,
  TopicMasteryState,
} from '../types/curriculum';

export interface BktParams {
  pInit: number;
  pTransit: number;
  pSlip: number;
  pGuess: number;
}

export const DEFAULT_BKT_PARAMS: BktParams = {
  pInit: 0.25,
  pTransit: 0.20,
  pSlip: 0.10,
  pGuess: 0.25,
};

export const MASTERY_THRESHOLD = 0.85;

/**
 * Computes the updated Bayesian Knowledge Tracing mastery probability P(L_{t+1})
 * given prior mastery P(L_t) and whether the learner's response was correct.
 */
export function updateMastery(
  priorProbability: number,
  isCorrect: boolean,
  params: BktParams = DEFAULT_BKT_PARAMS
): number {
  const pL = Math.min(0.995, Math.max(0.01, priorProbability));
  const { pTransit, pSlip, pGuess } = params;

  let posterior: number;
  if (isCorrect) {
    const pCorrectGivenKnown = 1 - pSlip;
    const pCorrectGivenUnknown = pGuess;
    const numerator = pL * pCorrectGivenKnown;
    const denominator = numerator + (1 - pL) * pCorrectGivenUnknown;
    posterior = denominator > 0 ? numerator / denominator : pL;
  } else {
    const pWrongGivenKnown = pSlip;
    const pWrongGivenUnknown = 1 - pGuess;
    const numerator = pL * pWrongGivenKnown;
    const denominator = numerator + (1 - pL) * pWrongGivenUnknown;
    posterior = denominator > 0 ? numerator / denominator : pL;
  }

  // Learning transition: P(L_{t+1}) = P(L_t | obs) + (1 - P(L_t | obs)) * P(T)
  const nextProbability = posterior + (1 - posterior) * pTransit;
  return Number(Math.min(0.995, Math.max(0.01, nextProbability)).toFixed(4));
}

export function classifyMastery(
  probability: number | undefined,
  attempts = 0
): MasteryBand {
  if (probability === undefined || attempts === 0) return 'not-started';
  if (probability >= MASTERY_THRESHOLD) return 'mastered';
  if (probability >= 0.55) return 'approaching';
  return 'developing';
}

export function arePrerequisitesMet(
  lesson: Lesson,
  masteryMap: Record<string, TopicMasteryState>
): boolean {
  if (lesson.prerequisiteIds.length === 0) return true;
  return lesson.prerequisiteIds.every((prereqId) => {
    const state = masteryMap[prereqId];
    return state !== undefined && state.probability >= 0.65;
  });
}

export interface LessonRecommendation {
  lesson: Lesson;
  reason: string;
  currentMastery: number;
  prerequisitesMet: boolean;
}

/**
 * Recommends the highest-value next lesson for the learner's active class
 * using the NERDC prerequisite DAG and BKT mastery gap.
 */
export function recommendNextLesson(
  classId: ClassId,
  allLessons: Lesson[],
  masteryMap: Record<string, TopicMasteryState>
): LessonRecommendation | null {
  const classLessons = allLessons.filter((l) => l.classId === classId);
  const candidates = classLessons.length > 0 ? classLessons : allLessons;

  const scored = candidates.map((lesson) => {
    const state = masteryMap[lesson.id];
    const prob = state?.probability ?? DEFAULT_BKT_PARAMS.pInit;
    const prereqsMet = arePrerequisitesMet(lesson, masteryMap);
    const isMastered = prob >= MASTERY_THRESHOLD;

    // Prioritize unmastered lessons with prerequisites met and lowest mastery
    const priorityScore =
      (isMastered ? 10 : 0) + (prereqsMet ? 0 : 3) + prob;

    return {
      lesson,
      prob,
      prereqsMet,
      priorityScore,
    };
  });

  scored.sort((a, b) => a.priorityScore - b.priorityScore);
  const top = scored[0];
  if (!top) return null;

  let reason = 'Aligned to your active NERDC class level';
  if (top.prob >= MASTERY_THRESHOLD) {
    reason = 'All class topics mastered — ready for review or next class!';
  } else if (!top.prereqsMet) {
    reason = 'Foundation reinforcement suggested alongside prerequisite review';
  } else if ((masteryMap[top.lesson.id]?.attempts ?? 0) === 0) {
    reason = 'New unstarted NERDC topic with prerequisites satisfied';
  } else {
    reason = `BKT mastery at ${Math.round(top.prob * 100)}% — targeted practice boosts to 85%+`;
  }

  return {
    lesson: top.lesson,
    reason,
    currentMastery: top.prob,
    prerequisitesMet: top.prereqsMet,
  };
}

export function computeClassReadinessScore(
  classId: ClassId,
  allLessons: Lesson[],
  masteryMap: Record<string, TopicMasteryState>
): number {
  const classLessons = allLessons.filter((l) => l.classId === classId);
  if (classLessons.length === 0) return 0;
  const total = classLessons.reduce((sum, lesson) => {
    const state = masteryMap[lesson.id];
    return sum + (state ? state.probability : 0);
  }, 0);
  return Math.round((total / classLessons.length) * 100);
}
