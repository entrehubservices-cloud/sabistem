import React from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  ClipboardList,
  PlusCircle,
  Users,
} from 'lucide-react';
import { CLASS_BY_ID } from '../../data/nerdcCurriculum';
import {
  getAuthorizedAssignmentsForTeacher,
  getAuthorizedClassesForTeacher,
  getAuthorizedStudentsForTeacher,
} from '../../data/accessControl';
import {
  AssignmentSubmission,
  ClassroomEnvironmentConfig,
  PracticeAssignment,
  StudentProfile,
} from '../../types/curriculum';

interface TeacherDashboardViewProps {
  classroomEnv: ClassroomEnvironmentConfig;
  profiles: StudentProfile[];
  assignments: PracticeAssignment[];
  submissions: AssignmentSubmission[];
  onQuickAssignLesson: () => void;
  onQuickViewProgress: () => void;
  onQuickManageClass: () => void;
}

export const TeacherDashboardView: React.FC<TeacherDashboardViewProps> = ({
  classroomEnv,
  profiles,
  assignments,
  submissions,
  onQuickAssignLesson,
  onQuickViewProgress,
  onQuickManageClass,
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
  const activeAssignments = authorizedAssignments.filter(
    (a) => a.status !== 'withdrawn'
  );
  const authorizedStudentIds = new Set(authorizedStudents.map((s) => s.id));
  const authorizedSubmissions = submissions.filter(
    (s) =>
      authorizedClasses.includes(s.classId) ||
      authorizedStudentIds.has(s.studentId)
  );

  const studentsNeedingAttention = authorizedStudents.filter((p) => {
    const latestOrf = p.orfHistory[p.orfHistory.length - 1];
    const masteries = Object.values(p.masteryMap);
    const lowMastery = masteries.some((m) => m.attempts > 0 && m.probability < 0.6);
    return (latestOrf && latestOrf.wcpm < 35) || lowMastery;
  });

  const recentActivity = [
    ...authorizedSubmissions.map((s) => ({
      id: s.id,
      label: `${s.studentAlias} (${s.classId.toUpperCase()}) submitted assignment · ${s.avgQuizMasteryPct}% mastery`,
      timestamp: s.submittedAt,
    })),
    ...authorizedStudents.flatMap((p) =>
      p.orfHistory.map((o) => ({
        id: o.id,
        label: `${p.alias} (${o.classId.toUpperCase()}) completed Reading Check · ${o.wcpm} WCPM (${o.accuracyPercent}%)`,
        timestamp: o.createdAt,
      }))
    ),
  ]
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 6);

  return (
    <div className="space-y-5">
      {/* Header & Quick Actions */}
      <section className="sabi-surface p-5 space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#0F766E]">
            {classroomEnv.schoolName} · {classroomEnv.regionLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
            Teacher Dashboard — {classroomEnv.teacherName}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Manage your authorized classes, assign NERDC lessons, and review offline learner progress.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onQuickAssignLesson}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#115E59]"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Assign Lesson</span>
          </button>
          <button
            type="button"
            onClick={onQuickViewProgress}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1E40AF]"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            <span>View Progress</span>
          </button>
          <button
            type="button"
            onClick={onQuickManageClass}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            <span>Manage Class</span>
          </button>
        </div>
      </section>

      {/* Summary KPIs */}
      <section aria-label="Classroom overview" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="sabi-surface p-4">
          <div className="text-xs font-medium text-[#475569]">My Classes</div>
          <div className="tabular mt-1 text-2xl font-bold text-[#0F172A]">
            {authorizedClasses.length}
          </div>
          <div className="mt-0.5 text-xs text-[#475569]">
            {authorizedClasses.map((c) => c.toUpperCase()).join(', ')}
          </div>
        </div>
        <div className="sabi-surface p-4">
          <div className="text-xs font-medium text-[#475569]">Active Assignments</div>
          <div className="tabular mt-1 text-2xl font-bold text-[#0F766E]">
            {activeAssignments.length}
          </div>
          <div className="mt-0.5 text-xs text-[#475569]">
            Assigned to your classes
          </div>
        </div>
        <div className="sabi-surface p-4">
          <div className="text-xs font-medium text-[#475569]">Learners (Authorized)</div>
          <div className="tabular mt-1 text-2xl font-bold text-[#0F172A]">
            {authorizedStudents.length}
          </div>
          <div className="mt-0.5 text-xs text-[#475569]">
            Pseudonymous local records
          </div>
        </div>
        <div className="sabi-surface p-4">
          <div className="text-xs font-medium text-[#475569]">Need Attention</div>
          <div className="tabular mt-1 text-2xl font-bold text-[#B45309]">
            {studentsNeedingAttention.length}
          </div>
          <div className="mt-0.5 text-xs text-[#475569]">
            Mastery &lt;60% or ORF &lt;35
          </div>
        </div>
      </section>

      {/* My Classes + Students Needing Attention */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="sabi-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
              <BookOpen className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <span>My Classes</span>
            </h2>
            <button
              type="button"
              onClick={onQuickManageClass}
              className="min-h-[44px] px-2 text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Open Classes
            </button>
          </div>
          <ul className="space-y-2.5">
            {authorizedClasses.map((cid) => {
              const clsLearners = authorizedStudents.filter((p) => p.classId === cid);
              const clsAssigns = activeAssignments.filter((a) => a.classId === cid);
              return (
                <li
                  key={cid}
                  className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-bold text-[#0F172A]">
                      {CLASS_BY_ID[cid].label}
                    </div>
                    <div className="text-xs text-[#475569]">
                      {clsLearners.length} learner{clsLearners.length === 1 ? '' : 's'} ·{' '}
                      {clsAssigns.length} active assignment{clsAssigns.length === 1 ? '' : 's'}
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F0FDFA] px-2.5 py-1 text-xs font-semibold text-[#0F766E]">
                    Authorized
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="sabi-surface p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
            <AlertCircle className="h-4 w-4 text-[#B45309]" aria-hidden="true" />
            <span>Students Needing Attention</span>
          </h2>
          {studentsNeedingAttention.length === 0 ? (
            <p className="text-sm text-[#475569]">
              No learners in your authorized classes are currently flagged below mastery or reading thresholds.
            </p>
          ) : (
            <ul className="space-y-2">
              {studentsNeedingAttention.map((p) => {
                const latestOrf = p.orfHistory[p.orfHistory.length - 1];
                return (
                  <li
                    key={p.id}
                    className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs"
                  >
                    <div className="font-bold text-[#0F172A]">
                      {p.alias} ({p.classId.toUpperCase()})
                    </div>
                    <div className="text-[#92400E]">
                      {latestOrf && latestOrf.wcpm < 35
                        ? `Reading fluency: ${latestOrf.wcpm} WCPM (${latestOrf.accuracyPercent}%)`
                        : 'One or more assigned STEM topics below 60% mastery'}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Activity */}
      <section className="sabi-surface p-5 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
          <ClipboardList className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          <span>Recent Activity (Offline Local Records)</span>
        </h2>
        {recentActivity.length === 0 ? (
          <p className="text-sm text-[#475569]">
            No recent learner submissions or reading checks recorded yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {recentActivity.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
              >
                <span className="font-medium text-[#0F172A]">{item.label}</span>
                <span className="tabular text-[#475569]">
                  {item.timestamp.slice(0, 10)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
