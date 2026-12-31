import React, { useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { CLASS_BY_ID } from '../../data/nerdcCurriculum';
import { SUBJECT_DISPLAY } from '../../data/teacherGuides';
import {
  getAuthorizedAssignmentsForTeacher,
  getAuthorizedClassesForTeacher,
  getAuthorizedStudentsForTeacher,
} from '../../data/accessControl';
import {
  buildAnonymizedCsv,
  buildAnonymizedDpgJson,
  triggerFileDownload,
} from '../../storage/localDb';
import {
  AssignmentSubmission,
  ClassId,
  ClassroomEnvironmentConfig,
  Lesson,
  PracticeAssignment,
  StudentProfile,
  SubjectId,
} from '../../types/curriculum';

interface TeacherReportsViewProps {
  classroomEnv: ClassroomEnvironmentConfig;
  profiles: StudentProfile[];
  allLessons: Lesson[];
  assignments: PracticeAssignment[];
  submissions: AssignmentSubmission[];
  onVerifySession?: () => boolean;
}

export const TeacherReportsView: React.FC<TeacherReportsViewProps> = ({
  classroomEnv,
  profiles,
  allLessons,
  assignments,
  submissions,
  onVerifySession,
}) => {
  const authorizedClasses = getAuthorizedClassesForTeacher(classroomEnv);
  const authorizedStudents = getAuthorizedStudentsForTeacher(
    profiles,
    classroomEnv
  );
  const authorizedAssignments = getAuthorizedAssignmentsForTeacher(
    assignments,
    classroomEnv
  );

  const [classFilter, setClassFilter] = useState<'all' | ClassId>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [lessonFilter, setLessonFilter] = useState<string>('all');
  const [studentFilter, setStudentFilter] = useState<string>('all');

  const filteredStudents = useMemo(
    () =>
      authorizedStudents.filter((p) => {
        if (classFilter !== 'all' && p.classId !== classFilter) return false;
        if (studentFilter !== 'all' && p.id !== studentFilter) return false;
        return true;
      }),
    [authorizedStudents, classFilter, studentFilter]
  );

  const assignedLessonPool = useMemo(() => {
    const ids = new Set<string>();
    for (const a of authorizedAssignments) {
      if (classFilter !== 'all' && a.classId !== classFilter) continue;
      for (const lid of a.lessonIds) ids.add(lid);
    }
    return allLessons.filter((l) => {
      if (!ids.has(l.id)) return false;
      if (subjectFilter !== 'all' && l.subject !== subjectFilter) return false;
      return true;
    });
  }, [authorizedAssignments, allLessons, classFilter, subjectFilter]);

  const targetLessons =
    lessonFilter === 'all'
      ? assignedLessonPool
      : assignedLessonPool.filter((l) => l.id === lessonFilter);

  const lessonChartRows = useMemo(() => {
    return targetLessons.map((lesson) => {
      const relevant = filteredStudents.filter((s) => s.classId === lesson.classId);
      const attempted = relevant
        .map((s) => s.masteryMap[lesson.id])
        .filter((m): m is NonNullable<typeof m> => Boolean(m && m.attempts > 0));
      const avgPct =
        attempted.length > 0
          ? Math.round(
              (attempted.reduce((sum, m) => sum + m.probability, 0) /
                attempted.length) *
                100
            )
          : null;
      return {
        lesson,
        attemptedCount: attempted.length,
        totalLearners: relevant.length,
        avgPct,
      };
    });
  }, [targetLessons, filteredStudents]);

  return (
    <div className="space-y-5">
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Reports</h1>
            <p className="text-sm text-[#475569]">
              Real offline learner records for your authorized classes only. Missing records are labeled clearly.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                if (onVerifySession && !onVerifySession()) return;
                triggerFileDownload(
                  'sabistem-anonymized-emis.csv',
                  buildAnonymizedCsv(filteredStudents),
                  'text/csv;charset=utf-8'
                );
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 text-xs font-bold text-white hover:bg-[#115E59]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Non-PII CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (onVerifySession && !onVerifySession()) return;
                triggerFileDownload(
                  'sabistem-dpg-telemetry.json',
                  buildAnonymizedDpgJson(filteredStudents),
                  'application/json'
                );
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {/* Filters: Class, Subject, Lesson, Student */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter report by class"
            value={classFilter}
            onChange={(e) => {
              setClassFilter(e.target.value as 'all' | ClassId);
              setLessonFilter('all');
            }}
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="all">All Authorized Classes</option>
            {authorizedClasses.map((cid) => (
              <option key={cid} value={cid}>
                {CLASS_BY_ID[cid].label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter report by subject"
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value as 'all' | SubjectId);
              setLessonFilter('all');
            }}
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="all">All Subjects</option>
            {(Object.keys(SUBJECT_DISPLAY) as SubjectId[]).map((s) => (
              <option key={s} value={s}>
                {SUBJECT_DISPLAY[s]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter report by lesson"
            value={lessonFilter}
            onChange={(e) => setLessonFilter(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="all">All Assigned Lessons</option>
            {assignedLessonPool.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title.en}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter report by student"
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold"
          >
            <option value="all">All Students</option>
            {authorizedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.alias} ({s.classId.toUpperCase()})
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Accessible Lesson Mastery Bar Chart */}
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">
            Lesson Mastery Overview (Real Recorded Attempts)
          </h2>
        </div>

        {lessonChartRows.length === 0 ? (
          <p className="text-sm text-[#475569]">
            No assigned lessons match the current filter.
          </p>
        ) : (
          <figure
            aria-label="Average mastery percentage by assigned lesson"
            className="space-y-3"
          >
            {lessonChartRows.map((row) => (
              <div key={row.lesson.id} className="space-y-1">
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0F172A]">
                    {row.lesson.title.en} ({row.lesson.classId.toUpperCase()})
                  </span>
                  <span className="tabular font-bold text-[#475569]">
                    {row.avgPct !== null
                      ? `${row.avgPct}% avg (${row.attemptedCount}/${row.totalLearners} attempted)`
                      : 'Unavailable — no attempts yet'}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${row.lesson.title.en} average mastery`}
                  aria-valuenow={row.avgPct ?? 0}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-3 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
                >
                  <div
                    className="h-full rounded-full bg-[#0F766E]"
                    style={{ width: `${row.avgPct ?? 0}%` }}
                  />
                </div>
              </div>
            ))}
          </figure>
        )}
      </section>

      {/* Student Participation & Submission Status Table */}
      <section className="sabi-surface p-5 space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">
          Learner Records &amp; Submission Status
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
                <th className="px-3 py-2.5 font-semibold">Learner</th>
                <th className="px-3 py-2.5 font-semibold">Class</th>
                <th className="px-3 py-2.5 font-semibold">Quiz Mastery</th>
                <th className="px-3 py-2.5 font-semibold">Reading (ORF)</th>
                <th className="px-3 py-2.5 font-semibold">Assignment Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {filteredStudents.map((student) => {
                const attempts = Object.values(student.masteryMap).filter(
                  (m) => m.attempts > 0
                );
                const avgPct =
                  attempts.length > 0
                    ? `${Math.round((attempts.reduce((s, m) => s + m.probability, 0) / attempts.length) * 100)}%`
                    : 'No record';
                const latestOrf =
                  student.orfHistory[student.orfHistory.length - 1];
                const studentSubs = submissions.filter(
                  (s) => s.studentId === student.id
                );
                const classHasAssign = authorizedAssignments.some(
                  (a) => a.classId === student.classId
                );

                const statusLabel =
                  studentSubs.length > 0
                    ? `Submitted (${studentSubs.length})`
                    : classHasAssign
                      ? 'Pending'
                      : 'Unavailable';
                const statusClass =
                  studentSubs.length > 0
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : classHasAssign
                      ? 'bg-[#FFFBEB] text-[#B45309]'
                      : 'bg-[#F1F5F9] text-[#475569]';

                return (
                  <tr key={student.id}>
                    <td className="px-3 py-3 font-bold text-[#0F172A]">
                      {student.alias}
                    </td>
                    <td className="px-3 py-3 font-semibold text-[#334155]">
                      {student.classId.toUpperCase()}
                    </td>
                    <td className="tabular px-3 py-3 font-semibold text-[#0F766E]">
                      {avgPct}
                    </td>
                    <td className="tabular px-3 py-3 text-[#334155]">
                      {latestOrf
                        ? `${latestOrf.wcpm} WCPM (${latestOrf.accuracyPercent}%)`
                        : 'Unavailable'}
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 font-semibold ${statusClass}`}
                      >
                        {statusLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
