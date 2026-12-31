import React from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Play,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { CLASS_BY_ID } from '../../data/nerdcCurriculum';
import { pickText } from '../../data/languages';
import {
  SUBJECT_DISPLAY,
  getLessonHierarchyMeta,
} from '../../data/teacherGuides';
import {
  getActiveAssignmentsForClass,
  getAssignedLessonsForStudent,
  getContinueLearningLesson,
} from '../../data/accessControl';
import {
  AssignmentSubmission,
  ClassroomEnvironmentConfig,
  LanguageCode,
  Lesson,
  PracticeAssignment,
  StudentProfile,
} from '../../types/curriculum';

interface StudentHomeViewProps {
  student: StudentProfile;
  classroomEnv: ClassroomEnvironmentConfig;
  language: LanguageCode;
  bridgeMode: boolean;
  isOnline: boolean;
  allLessons: Lesson[];
  assignments: PracticeAssignment[];
  submissions: AssignmentSubmission[];
  onOpenLesson: (lessonId: string, requireEnglish?: boolean) => void;
  onGoToLessons: () => void;
  onGoToProgress: () => void;
  onGoToProfile: () => void;
}

export const StudentHomeView: React.FC<StudentHomeViewProps> = ({
  student,
  classroomEnv,
  language,
  bridgeMode,
  isOnline,
  allLessons,
  assignments,
  submissions,
  onOpenLesson,
  onGoToLessons,
  onGoToProgress,
  onGoToProfile,
}) => {
  const classDef = CLASS_BY_ID[student.classId];
  const activeAssignments = getActiveAssignmentsForClass(
    assignments,
    student.classId
  );
  const assignedLessons = getAssignedLessonsForStudent(
    student,
    assignments,
    allLessons
  );
  const continueLesson = getContinueLearningLesson(
    student,
    assignments,
    allLessons
  );

  const progressMap = student.lessonProgressMap ?? {};
  const completedCount = assignedLessons.filter(
    (l) => progressMap[l.id]?.completed || (student.masteryMap[l.id]?.probability ?? 0) >= 0.85
  ).length;

  const attemptedAssigned = assignedLessons
    .map((l) => student.masteryMap[l.id])
    .filter((m): m is NonNullable<typeof m> => Boolean(m && m.attempts > 0));
  const realAvgMasteryPct =
    attemptedAssigned.length > 0
      ? Math.round(
          (attemptedAssigned.reduce((sum, m) => sum + m.probability, 0) /
            attemptedAssigned.length) *
            100
        )
      : null;

  const studentSubmissions = submissions.filter(
    (s) => s.studentId === student.id
  );
  const continueProg = continueLesson ? progressMap[continueLesson.id] : undefined;

  return (
    <div className="space-y-5">
      {/* Greeting & Offline Availability Banner */}
      <section className="sabi-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0F766E]">
              {pickText(classDef.labelByLang, language)} · {classroomEnv.schoolName}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
              Welcome, {student.alias}
            </h1>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              isOnline
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
            }`}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {isOnline
                ? `${assignedLessons.length} Assigned Lesson${assignedLessons.length === 1 ? '' : 's'} Ready Offline`
                : 'Working Offline · Progress Saved on Device'}
            </span>
          </span>
        </div>

        {/* Continue Learning Primary CTA */}
        {continueLesson ? (
          <div className="mt-4 flex flex-col justify-between gap-4 rounded-xl border border-[#0F766E]/20 bg-[#F0FDFA] p-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#0F766E]">
                {continueProg && !continueProg.completed && continueProg.currentStep > 0
                  ? `Resume Lesson · Step ${continueProg.currentStep + 1} of 4`
                  : continueProg?.completed
                    ? 'Review Completed Lesson'
                    : 'Up Next for Your Class'}
              </div>
              <h2 className="text-base font-bold text-[#0F172A]">
                {pickText(continueLesson.title, language)}
              </h2>
              {bridgeMode && language !== 'en' && (
                <p className="text-xs text-[#475569]">
                  English: {continueLesson.title.en}
                </p>
              )}
              <p className="text-xs text-[#475569]">
                {SUBJECT_DISPLAY[continueLesson.subject]} · Term{' '}
                {getLessonHierarchyMeta(continueLesson).term} ·{' '}
                {continueLesson.estimatedMinutes} min
              </p>
            </div>

            <button
              type="button"
              onClick={() => onOpenLesson(continueLesson.id, false)}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-[#115E59]"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>
                {continueProg && !continueProg.completed && continueProg.currentStep > 0
                  ? 'Continue Learning'
                  : 'Start Learning'}
              </span>
            </button>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-sm text-[#475569]">
            <p className="font-semibold text-[#0F172A]">
              No lessons assigned to {classDef.label} yet.
            </p>
            <p className="mt-1 text-xs">
              Ask your teacher for a class pack (`SABI-PACK`) and import it in your Profile to download lessons offline.
            </p>
            <button
              type="button"
              onClick={onGoToProfile}
              className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Import Teacher Pack</span>
            </button>
          </div>
        )}
      </section>

      {/* Actual Progress & Achievements (Strictly real records, never invented) */}
      <section aria-label="Your learning progress" className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onGoToProgress}
          className="sabi-surface flex min-h-[88px] flex-col justify-between p-4 text-left hover:border-[#0F766E]/40"
        >
          <span className="text-xs font-medium text-[#475569]">Lessons Done</span>
          <div className="tabular text-xl font-bold text-[#0F172A]">
            {completedCount} / {assignedLessons.length}
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToProgress}
          className="sabi-surface flex min-h-[88px] flex-col justify-between p-4 text-left hover:border-[#0F766E]/40"
        >
          <span className="text-xs font-medium text-[#475569]">Quiz Mastery</span>
          <div className="tabular text-xl font-bold text-[#0F766E]">
            {realAvgMasteryPct !== null ? `${realAvgMasteryPct}%` : '—'}
          </div>
        </button>

        <button
          type="button"
          onClick={onGoToProgress}
          className="sabi-surface flex min-h-[88px] flex-col justify-between p-4 text-left hover:border-[#0F766E]/40"
        >
          <span className="flex items-center gap-1 text-xs font-medium text-[#475569]">
            <Award className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
            <span>Reading Checks</span>
          </span>
          <div className="tabular text-xl font-bold text-[#0F172A]">
            {student.orfHistory.length}
          </div>
        </button>
      </section>

      {/* Assigned Lessons & Upcoming Activities */}
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              Assigned Lessons &amp; Activities
            </h2>
            <p className="text-xs text-[#475569]">
              Showing only lessons assigned to {classDef.label} by your teacher.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToLessons}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF]"
          >
            <span>All Assigned</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {activeAssignments.length === 0 ? (
          <p className="text-sm text-[#475569]">
            No active assignments for {classDef.label} right now.
          </p>
        ) : (
          <div className="space-y-3">
            {activeAssignments.map((assignment) => {
              const isSubmitted = studentSubmissions.some(
                (s) => s.assignmentId === assignment.id
              );
              const items = assignment.lessonIds
                .map((id) => allLessons.find((l) => l.id === id))
                .filter((x): x is Lesson => Boolean(x));

              return (
                <article
                  key={assignment.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A]">
                        {pickText(assignment.title, language)}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {assignment.teacherAlias} ·{' '}
                        {pickText(assignment.teacherNote, language)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-white px-2.5 py-0.5 font-medium text-[#475569]">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        Due {assignment.dueDate}
                      </span>
                      {isSubmitted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-semibold text-[#15803D]">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Submitted
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {items.map((lesson) => {
                      const prog = progressMap[lesson.id];
                      const mastery = student.masteryMap[lesson.id];
                      const done = prog?.completed || (mastery?.probability ?? 0) >= 0.85;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() =>
                            onOpenLesson(lesson.id, assignment.requireEnglishPractice)
                          }
                          className="flex min-h-[56px] items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#0F766E]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                              <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {SUBJECT_DISPLAY[lesson.subject]}
                              </span>
                            </div>
                            <div className="truncate text-sm font-semibold text-[#0F172A]">
                              {pickText(lesson.title, language)}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              done
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : prog && prog.currentStep > 0
                                  ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                                  : 'bg-[#F1F5F9] text-[#475569]'
                            }`}
                          >
                            {done
                              ? 'Done'
                              : prog && prog.currentStep > 0
                                ? `Step ${prog.currentStep + 1}`
                                : 'Start'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Encouraging real-progress footer note */}
      {completedCount > 0 && (
        <div
          className="flex items-center gap-2.5 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs font-medium text-[#15803D]"
          role="status"
        >
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Great effort! You have completed {completedCount} of{' '}
            {assignedLessons.length} assigned lesson
            {assignedLessons.length === 1 ? '' : 's'} — saved offline on this device.
          </span>
        </div>
      )}
    </div>
  );
};
