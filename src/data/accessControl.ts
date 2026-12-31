import {
  AssignmentSubmission,
  ClassId,
  ClassroomEnvironmentConfig,
  Lesson,
  PracticeAssignment,
  StudentProfile,
} from '../types/curriculum';
import { getLessonHierarchyMeta } from './teacherGuides';

/**
 * Returns the exact list of classes a teacher is authorized to manage.
 */
export function getAuthorizedClassesForTeacher(
  env: ClassroomEnvironmentConfig
): ClassId[] {
  return Array.isArray(env.assignedClasses) ? [...env.assignedClasses] : [];
}

export function isClassAuthorizedForTeacher(
  classId: ClassId,
  env: ClassroomEnvironmentConfig
): boolean {
  return getAuthorizedClassesForTeacher(env).includes(classId);
}

/**
 * Enforces teacher class-scope authorization at the data layer:
 * teachers only view learner profiles belonging to their authorized classes.
 */
export function getAuthorizedStudentsForTeacher(
  profiles: StudentProfile[],
  env: ClassroomEnvironmentConfig
): StudentProfile[] {
  const allowed = new Set(getAuthorizedClassesForTeacher(env));
  return profiles.filter((p) => allowed.has(p.classId));
}

export function getAuthorizedAssignmentsForTeacher(
  assignments: PracticeAssignment[],
  env: ClassroomEnvironmentConfig
): PracticeAssignment[] {
  const allowed = new Set(getAuthorizedClassesForTeacher(env));
  return assignments.filter((a) => allowed.has(a.classId));
}

/**
 * Returns ONLY active (non-withdrawn) assignments targeting a specific class.
 */
export function getActiveAssignmentsForClass(
  assignments: PracticeAssignment[],
  classId: ClassId
): PracticeAssignment[] {
  return assignments.filter(
    (a) => a.classId === classId && a.status !== 'withdrawn'
  );
}

/**
 * Enforces assignment-based student access at the data layer:
 * a student can ONLY access lessons explicitly assigned to their class by a teacher.
 * Unassigned lessons and other classes' lessons are excluded at the data layer.
 */
export function getAssignedLessonsForStudent(
  student: StudentProfile,
  assignments: PracticeAssignment[],
  allLessons: Lesson[]
): Lesson[] {
  const activeAssignments = getActiveAssignmentsForClass(
    assignments,
    student.classId
  );
  const assignedIds = new Set<string>();
  for (const assignment of activeAssignments) {
    for (const lid of assignment.lessonIds) {
      assignedIds.add(lid);
    }
  }

  return allLessons
    .filter((lesson) => assignedIds.has(lesson.id))
    .sort((a, b) => {
      const ma = getLessonHierarchyMeta(a);
      const mb = getLessonHierarchyMeta(b);
      if (ma.term !== mb.term) return ma.term - mb.term;
      if (ma.sequenceOrder !== mb.sequenceOrder) {
        return ma.sequenceOrder - mb.sequenceOrder;
      }
      return a.title.en.localeCompare(b.title.en);
    });
}

export function canStudentAccessLesson(
  student: StudentProfile,
  lessonId: string,
  assignments: PracticeAssignment[]
): boolean {
  const activeAssignments = getActiveAssignmentsForClass(
    assignments,
    student.classId
  );
  return activeAssignments.some((a) => a.lessonIds.includes(lessonId));
}

/**
 * Picks the best assigned lesson for the Student Home "Continue Learning" action:
 * 1) Most recently in-progress (not yet completed) assigned lesson
 * 2) First not-yet-completed assigned lesson
 * 3) First assigned lesson if all are completed (for review)
 */
export function getContinueLearningLesson(
  student: StudentProfile,
  assignments: PracticeAssignment[],
  allLessons: Lesson[]
): Lesson | null {
  const assigned = getAssignedLessonsForStudent(student, assignments, allLessons);
  if (assigned.length === 0) return null;

  const progressMap = student.lessonProgressMap ?? {};
  const inProgress = assigned
    .filter((l) => {
      const p = progressMap[l.id];
      return p && !p.completed && p.currentStep > 0;
    })
    .sort((a, b) =>
      (progressMap[b.id]?.updatedAt ?? '').localeCompare(
        progressMap[a.id]?.updatedAt ?? ''
      )
    );
  if (inProgress[0]) return inProgress[0];

  const uncompleted = assigned.find((l) => !progressMap[l.id]?.completed);
  return uncompleted ?? assigned[0];
}

/**
 * Deduplicates assignments during offline SABI-PACK imports by ID (keeping latest updatedAt/createdAt).
 */
export function mergeUniqueAssignments(
  existing: PracticeAssignment[],
  incoming: PracticeAssignment[]
): { merged: PracticeAssignment[]; addedCount: number; skippedDuplicates: number } {
  const map = new Map<string, PracticeAssignment>();
  for (const a of existing) map.set(a.id, a);

  let addedCount = 0;
  let skippedDuplicates = 0;

  for (const item of incoming) {
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, item);
      addedCount++;
    } else {
      const prevTs = prev.updatedAt ?? prev.createdAt;
      const nextTs = item.updatedAt ?? item.createdAt;
      if (nextTs > prevTs) {
        map.set(item.id, item);
      } else {
        skippedDuplicates++;
      }
    }
  }

  const merged = Array.from(map.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return { merged, addedCount, skippedDuplicates };
}

/**
 * Deduplicates student completion receipts during offline SABI-DONE transfers
 * by ID and by semantic key (assignmentId + studentId + submittedAt).
 */
export function mergeUniqueSubmissions(
  existing: AssignmentSubmission[],
  incoming: AssignmentSubmission[]
): { merged: AssignmentSubmission[]; addedCount: number; skippedDuplicates: number } {
  const byId = new Map<string, AssignmentSubmission>();
  const semanticKeys = new Set<string>();

  const toKey = (s: AssignmentSubmission) =>
    `${s.assignmentId}::${s.studentId}::${s.submittedAt}`;

  for (const s of existing) {
    byId.set(s.id, s);
    semanticKeys.add(toKey(s));
  }

  let addedCount = 0;
  let skippedDuplicates = 0;

  for (const item of incoming) {
    const key = toKey(item);
    if (byId.has(item.id) || semanticKeys.has(key)) {
      skippedDuplicates++;
      continue;
    }
    byId.set(item.id, item);
    semanticKeys.add(key);
    addedCount++;
  }

  const merged = Array.from(byId.values()).sort((a, b) =>
    b.submittedAt.localeCompare(a.submittedAt)
  );
  return { merged, addedCount, skippedDuplicates };
}

export function mergeUniqueLessons(
  existing: Lesson[],
  incoming: Lesson[]
): { merged: Lesson[]; addedCount: number; skippedDuplicates: number } {
  const map = new Map<string, Lesson>();
  for (const l of existing) map.set(l.id, l);

  let addedCount = 0;
  let skippedDuplicates = 0;
  for (const item of incoming) {
    if (map.has(item.id)) {
      skippedDuplicates++;
    } else {
      map.set(item.id, item);
      addedCount++;
    }
  }
  return {
    merged: Array.from(map.values()),
    addedCount,
    skippedDuplicates,
  };
}
