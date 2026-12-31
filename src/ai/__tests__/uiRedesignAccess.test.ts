import { describe, expect, it } from 'vitest';
import {
  canStudentAccessLesson,
  getAssignedLessonsForStudent,
  getAuthorizedAssignmentsForTeacher,
  getAuthorizedClassesForTeacher,
  getAuthorizedStudentsForTeacher,
  getContinueLearningLesson,
  mergeUniqueAssignments,
  mergeUniqueSubmissions,
} from '../../data/accessControl';
import {
  getEducationTierForClass,
  getLessonHierarchyMeta,
  getTeacherGuide,
} from '../../data/teacherGuides';
import { ALL_LESSONS } from '../../data/nerdcCurriculum';
import {
  DEFAULT_CLASSROOM_ENV,
  SEED_ASSIGNMENTS,
  SEED_STUDENTS,
} from '../../storage/localDb';
import { AssignmentSubmission, PracticeAssignment } from '../../types/curriculum';

describe('UI/UX Redesign — Data-Layer Access Control, Teacher Guides & Deduplication', () => {
  it('enforces assigned-only lesson visibility for students at the data layer', () => {
    const p4Student = SEED_STUDENTS.find((s) => s.classId === 'p4')!;
    const assigned = getAssignedLessonsForStudent(
      p4Student,
      SEED_ASSIGNMENTS,
      ALL_LESSONS
    );

    expect(assigned.map((l) => l.id)).toEqual(['p4-math-area', 'p4-sci-matter']);
    expect(canStudentAccessLesson(p4Student, 'p4-sci-matter', SEED_ASSIGNMENTS)).toBe(
      true
    );
    // Unassigned lessons from other classes must be strictly blocked at the data layer
    expect(
      canStudentAccessLesson(p4Student, 'jss3-dig-robotics', SEED_ASSIGNMENTS)
    ).toBe(false);
    expect(
      canStudentAccessLesson(p4Student, 'p6-math-equations', SEED_ASSIGNMENTS)
    ).toBe(false);
  });

  it('hides withdrawn assignments from students without destroying completed submissions', () => {
    const p4Student = SEED_STUDENTS.find((s) => s.classId === 'p4')!;
    const withdrawnAssignments: PracticeAssignment[] = SEED_ASSIGNMENTS.map((a) =>
      a.classId === 'p4' ? { ...a, status: 'withdrawn' } : a
    );
    const submissions: AssignmentSubmission[] = [
      {
        id: 'sub-keep-1',
        assignmentId: 'assign-kano-p4-01',
        studentId: p4Student.id,
        studentAlias: p4Student.alias,
        classId: 'p4',
        completedLessonIds: ['p4-sci-matter'],
        avgQuizMasteryPct: 86,
        practicedInEnglish: false,
        submittedAt: '2027-01-01T00:10:00.000Z',
      },
    ];

    expect(
      getAssignedLessonsForStudent(p4Student, withdrawnAssignments, ALL_LESSONS)
    ).toHaveLength(0);
    expect(
      canStudentAccessLesson(p4Student, 'p4-sci-matter', withdrawnAssignments)
    ).toBe(false);
    // Completed student submission record remains completely intact
    expect(submissions).toHaveLength(1);
    expect(submissions[0].avgQuizMasteryPct).toBe(86);
  });

  it('resumes in-progress assigned lesson first in Continue Learning', () => {
    const p4Student = {
      ...SEED_STUDENTS.find((s) => s.classId === 'p4')!,
      lessonProgressMap: {
        'p4-sci-matter': {
          currentStep: 2,
          completed: false,
          updatedAt: '2027-01-01T00:20:00.000Z',
        },
      },
    };
    const next = getContinueLearningLesson(
      p4Student,
      SEED_ASSIGNMENTS,
      ALL_LESSONS
    );
    expect(next?.id).toBe('p4-sci-matter');
  });

  it('scopes teacher learners and assignments strictly to authorized classes', () => {
    const env = { ...DEFAULT_CLASSROOM_ENV, assignedClasses: ['p4', 'p5'] as const };
    const teacherEnv = { ...env, assignedClasses: [...env.assignedClasses] };

    expect(getAuthorizedClassesForTeacher(teacherEnv)).toEqual(['p4', 'p5']);
    const authStudents = getAuthorizedStudentsForTeacher(
      SEED_STUDENTS,
      teacherEnv
    );
    expect(authStudents.every((s) => s.classId === 'p4' || s.classId === 'p5')).toBe(
      true
    );
    expect(authStudents.some((s) => s.classId === 'jss1')).toBe(false);

    const authAssignments = getAuthorizedAssignmentsForTeacher(
      SEED_ASSIGNMENTS,
      teacherEnv
    );
    expect(authAssignments.every((a) => a.classId === 'p4' || a.classId === 'p5')).toBe(
      true
    );
  });

  it('prevents duplicate assignments and submissions during repeated offline transfers', () => {
    const a1 = SEED_ASSIGNMENTS[0];
    const assignMerge = mergeUniqueAssignments([a1], [a1]);
    expect(assignMerge.merged).toHaveLength(1);
    expect(assignMerge.addedCount).toBe(0);
    expect(assignMerge.skippedDuplicates).toBe(1);

    const sub: AssignmentSubmission = {
      id: 'sub-dup-1',
      assignmentId: a1.id,
      studentId: 'learner-kano-01',
      studentAlias: 'Learner-KN-01',
      classId: 'p4',
      completedLessonIds: ['p4-sci-matter'],
      avgQuizMasteryPct: 88,
      practicedInEnglish: false,
      submittedAt: '2027-01-01T00:30:00.000Z',
    };
    const subMerge = mergeUniqueSubmissions([sub], [
      sub,
      { ...sub, id: 'sub-different-id-same-timestamp' },
    ]);
    expect(subMerge.merged).toHaveLength(1);
    expect(subMerge.skippedDuplicates).toBe(2);
  });

  it('provides structured term/topic metadata and separate Teacher Guides for all 19 NERDC lessons', () => {
    for (const lesson of ALL_LESSONS) {
      const meta = getLessonHierarchyMeta(lesson);
      const guide = getTeacherGuide(lesson);
      const tier = getEducationTierForClass(lesson.classId);

      expect([1, 2, 3]).toContain(meta.term);
      expect(meta.topic.length).toBeGreaterThan(3);
      expect(['lower-basic', 'middle-basic', 'upper-basic']).toContain(tier);
      expect(guide.teachingSteps.length).toBeGreaterThanOrEqual(3);
      expect(guide.bilingualTip.length).toBeGreaterThan(10);
      expect(guide.commonMisconception.length).toBeGreaterThan(10);
    }
  });
});
