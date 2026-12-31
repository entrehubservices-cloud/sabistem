import React, { useState } from 'react';
import { Award, CheckCircle2, ClipboardCheck } from 'lucide-react';
import { CLASS_BY_ID } from '../../data/nerdcCurriculum';
import { pickText } from '../../data/languages';
import { SUBJECT_DISPLAY } from '../../data/teacherGuides';
import {
  getActiveAssignmentsForClass,
  getAssignedLessonsForStudent,
} from '../../data/accessControl';
import { encodeCompletionReceipt } from '../../sync/offlinePackCodec';
import { QrCodeCard } from '../QrCodeCard';
import {
  AssignmentSubmission,
  LanguageCode,
  Lesson,
  OfflineCompletionReceipt,
  PracticeAssignment,
  StudentProfile,
} from '../../types/curriculum';

interface StudentProgressViewProps {
  student: StudentProfile;
  language: LanguageCode;
  allLessons: Lesson[];
  assignments: PracticeAssignment[];
  submissions: AssignmentSubmission[];
  onSubmitAssignment: (sub: AssignmentSubmission) => void;
}

export const StudentProgressView: React.FC<StudentProgressViewProps> = ({
  student,
  language,
  allLessons,
  assignments,
  submissions,
  onSubmitAssignment,
}) => {
  const [activeReceipt, setActiveReceipt] =
    useState<OfflineCompletionReceipt | null>(null);

  const classDef = CLASS_BY_ID[student.classId];
  const assignedLessons = getAssignedLessonsForStudent(
    student,
    assignments,
    allLessons
  );
  const activeAssignments = getActiveAssignmentsForClass(
    assignments,
    student.classId
  );
  const progressMap = student.lessonProgressMap ?? {};
  const studentSubs = submissions.filter((s) => s.studentId === student.id);

  const handleGenerateReceipt = (assignment: PracticeAssignment) => {
    const attemptedMasteries = assignment.lessonIds
      .map((id) => student.masteryMap[id])
      .filter((m): m is NonNullable<typeof m> => Boolean(m && m.attempts > 0));

    const avgPct =
      attemptedMasteries.length > 0
        ? Math.round(
            (attemptedMasteries.reduce((sum, m) => sum + m.probability, 0) /
              attemptedMasteries.length) *
              100
          )
        : 0;

    const latestOrf = student.orfHistory[student.orfHistory.length - 1];
    const submission: AssignmentSubmission = {
      id: `sub-${assignment.id}-${student.id}-${Date.now().toString(36)}`,
      assignmentId: assignment.id,
      studentId: student.id,
      studentAlias: student.alias,
      classId: assignment.classId,
      completedLessonIds: assignment.lessonIds.filter(
        (id) => progressMap[id]?.completed || (student.masteryMap[id]?.attempts ?? 0) > 0
      ),
      avgQuizMasteryPct: avgPct,
      bestWcpm: latestOrf?.wcpm,
      practicedInEnglish: assignment.requireEnglishPractice,
      submittedAt: new Date().toISOString(),
    };

    onSubmitAssignment(submission);
    setActiveReceipt({
      version: 1,
      kind: 'SABI-DONE',
      exportedAt: new Date().toISOString(),
      submission,
    });
  };

  return (
    <div className="space-y-5">
      <section className="sabi-surface p-5">
        <h1 className="text-xl font-bold text-[#0F172A]">My Progress</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Real progress saved offline on this device for {student.alias} ({classDef.label}).
        </p>
      </section>

      {/* Assigned Lesson Progress */}
      <section className="sabi-surface p-5 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">
          Assigned Lesson Progress
        </h2>
        {assignedLessons.length === 0 ? (
          <p className="text-sm text-[#475569]">
            No assigned lessons recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {assignedLessons.map((lesson) => {
              const prog = progressMap[lesson.id];
              const mastery = student.masteryMap[lesson.id];
              const hasAttempt = Boolean(mastery && mastery.attempts > 0);
              const pct = hasAttempt
                ? Math.round((mastery?.probability ?? 0) * 100)
                : prog?.completed
                  ? 100
                  : 0;

              return (
                <div
                  key={lesson.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#0F766E]">
                        {SUBJECT_DISPLAY[lesson.subject]}
                      </div>
                      <div className="text-sm font-bold text-[#0F172A]">
                        {pickText(lesson.title, language)}
                      </div>
                    </div>
                    <span className="tabular text-xs font-bold text-[#0F172A]">
                      {hasAttempt
                        ? `${pct}% mastery (${mastery?.correctCount}/${mastery?.attempts} correct)`
                        : prog?.completed
                          ? 'Completed (no quiz yet)'
                          : 'Not started'}
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${lesson.title.en} mastery`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
                  >
                    <div
                      className="h-full rounded-full bg-[#0F766E]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Assignment Completion & Offline Transfer Receipts */}
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">
            Assignment Transfer Receipts (SABI-DONE)
          </h2>
        </div>

        {activeAssignments.length === 0 ? (
          <p className="text-sm text-[#475569]">No active assignments for your class.</p>
        ) : (
          <div className="space-y-3">
            {activeAssignments.map((assignment) => {
              const latestSub = studentSubs.find(
                (s) => s.assignmentId === assignment.id
              );
              return (
                <div
                  key={assignment.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="text-sm font-bold text-[#0F172A]">
                      {pickText(assignment.title, language)}
                    </div>
                    <div className="mt-0.5 text-xs text-[#475569]">
                      Status:{' '}
                      {latestSub ? (
                        <span className="font-semibold text-[#15803D]">
                          Saved Offline ({latestSub.avgQuizMasteryPct}% quiz mastery)
                        </span>
                      ) : (
                        <span className="font-semibold text-[#B45309]">
                          Pending Completion
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleGenerateReceipt(assignment)}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-bold text-white hover:bg-[#1E40AF]"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{latestSub ? 'Create Updated Receipt' : 'Generate Teacher Receipt'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeReceipt && (
          <QrCodeCard
            title={`Completion Receipt (${activeReceipt.submission.studentAlias})`}
            subtitle="Share this QR code or .sabidone.json file with your teacher offline."
            codeString={encodeCompletionReceipt(activeReceipt)}
            jsonContent={JSON.stringify(activeReceipt, null, 2)}
            filename={`sabistem-receipt-${activeReceipt.submission.classId}.sabidone.json`}
          />
        )}
      </section>

      {/* Reading Fluency History */}
      <section className="sabi-surface p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[#B45309]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">
            Reading Fluency History
          </h2>
        </div>
        {student.orfHistory.length === 0 ? (
          <p className="text-sm text-[#475569]">
            No reading checks saved yet. Open My Lessons → Reading Practice to record one offline.
          </p>
        ) : (
          <ul className="space-y-2">
            {student.orfHistory
              .slice()
              .reverse()
              .map((attempt) => (
                <li
                  key={attempt.id}
                  className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                >
                  <span className="font-semibold text-[#0F172A]">
                    {attempt.classId.toUpperCase()} · {attempt.language.toUpperCase()} ·{' '}
                    {attempt.fluencyBand}
                  </span>
                  <span className="tabular font-bold text-[#0F766E]">
                    {attempt.wcpm} WCPM ({attempt.accuracyPercent}%)
                  </span>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
};
