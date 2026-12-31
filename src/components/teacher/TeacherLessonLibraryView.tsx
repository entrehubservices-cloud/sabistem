import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  BookPlus,
  CheckCircle2,
  Eye,
  PlusCircle,
  Search,
  Undo2,
  X,
} from 'lucide-react';
import { CLASS_BY_ID, NERDC_CLASSES } from '../../data/nerdcCurriculum';
import {
  EDUCATION_TIER_DISPLAY,
  SUBJECT_DISPLAY,
  getEducationTierForClass,
  getLessonHierarchyMeta,
  getTeacherGuide,
} from '../../data/teacherGuides';
import {
  getAuthorizedAssignmentsForTeacher,
  getAuthorizedClassesForTeacher,
} from '../../data/accessControl';
import { encodeOfflinePack } from '../../sync/offlinePackCodec';
import { QrCodeCard } from '../QrCodeCard';
import { TeacherLessonBuilder } from './TeacherLessonBuilder';
import {
  ClassId,
  ClassroomEnvironmentConfig,
  EducationTier,
  LanguageCode,
  Lesson,
  OfflineClassroomPack,
  PracticeAssignment,
  SubjectId,
} from '../../types/curriculum';

interface TeacherLessonLibraryViewProps {
  language: LanguageCode;
  classroomEnv: ClassroomEnvironmentConfig;
  allLessons: Lesson[];
  customLessons: Lesson[];
  assignments: PracticeAssignment[];
  onPublishLesson: (lesson: Lesson) => void;
  onCreateAssignment: (assignment: PracticeAssignment) => void;
  onUpdateAssignment: (assignment: PracticeAssignment) => void;
  onWithdrawAssignment: (assignmentId: string) => void;
}

export const TeacherLessonLibraryView: React.FC<
  TeacherLessonLibraryViewProps
> = ({
  language,
  classroomEnv,
  allLessons,
  customLessons,
  assignments,
  onPublishLesson,
  onCreateAssignment,
  onUpdateAssignment,
  onWithdrawAssignment,
}) => {
  const authorizedClasses = getAuthorizedClassesForTeacher(classroomEnv);
  const [tierFilter, setTierFilter] = useState<'all' | EducationTier>('all');
  const [classFilter, setClassFilter] = useState<'all' | ClassId>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [termFilter, setTermFilter] = useState<'all' | 1 | 2 | 3>('all');
  const [topicQuery, setTopicQuery] = useState('');
  const [showBuilder, setShowBuilder] = useState(false);

  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null);
  const [assignClassId, setAssignClassId] = useState<ClassId>(
    authorizedClasses[0] ?? 'p4'
  );
  const [assignNote, setAssignNote] = useState(
    'Read the visual lesson, try the interactive activity, and finish the quiz.'
  );
  const [assignDueDate, setAssignDueDate] = useState('2027-01-25');
  const [requireEnglish, setRequireEnglish] = useState(false);
  const [createdPack, setCreatedPack] = useState<OfflineClassroomPack | null>(
    null
  );
  const [statusNotice, setStatusNotice] = useState('');

  const filteredLessons = useMemo(() => {
    const q = topicQuery.trim().toLowerCase();
    return allLessons.filter((lesson) => {
      const tier = getEducationTierForClass(lesson.classId);
      const meta = getLessonHierarchyMeta(lesson);
      if (tierFilter !== 'all' && tier !== tierFilter) return false;
      if (classFilter !== 'all' && lesson.classId !== classFilter) return false;
      if (subjectFilter !== 'all' && lesson.subject !== subjectFilter) return false;
      if (termFilter !== 'all' && meta.term !== termFilter) return false;
      if (
        q &&
        !lesson.title.en.toLowerCase().includes(q) &&
        !meta.topic.toLowerCase().includes(q) &&
        !lesson.nerdcCode.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allLessons, tierFilter, classFilter, subjectFilter, termFilter, topicQuery]);

  const authorizedAssignments = getAuthorizedAssignmentsForTeacher(
    assignments,
    classroomEnv
  );

  const handleAssignPreviewLesson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewLesson) return;
    const assignment: PracticeAssignment = {
      id: `assign-${assignClassId}-${Date.now().toString(36)}`,
      title: {
        en: `${CLASS_BY_ID[assignClassId].label}: ${previewLesson.title.en}`,
        ha: `${CLASS_BY_ID[assignClassId].label}: ${previewLesson.title.ha}`,
        yo: `${CLASS_BY_ID[assignClassId].label}: ${previewLesson.title.yo}`,
        ig: `${CLASS_BY_ID[assignClassId].label}: ${previewLesson.title.ig}`,
        pcm: `${CLASS_BY_ID[assignClassId].label}: ${previewLesson.title.pcm ?? previewLesson.title.en}`,
      },
      teacherNote: {
        en: assignNote.trim() || 'Complete this lesson and quiz offline.',
        ha: assignNote.trim() || 'Kammala wannan darasi da gwaji.',
        yo: assignNote.trim() || 'Parí ẹ̀kọ́ yìí àti ìdánwò.',
        ig: assignNote.trim() || 'Mechaa nkuzi a na ajụjụ.',
        pcm: assignNote.trim() || 'Finish dis lesson and quiz offline.',
      },
      schoolLocation: classroomEnv.schoolName,
      teacherAlias: classroomEnv.teacherName,
      classId: assignClassId,
      lessonIds: [previewLesson.id],
      requireEnglishPractice: requireEnglish,
      requireReadingLab: true,
      dueDate: assignDueDate,
      createdAt: new Date().toISOString(),
      status: 'active',
      syncStatus: 'local-only',
    };

    onCreateAssignment(assignment);
    setCreatedPack({
      version: 1,
      kind: 'SABI-PACK',
      exportedAt: new Date().toISOString(),
      schoolLocation: classroomEnv.schoolName,
      environment: classroomEnv,
      customLessons: previewLesson.isCustom ? [previewLesson] : [],
      assignments: [assignment],
    });
    setStatusNotice(
      `Assigned "${previewLesson.title.en}" to ${CLASS_BY_ID[assignClassId].label}.`
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">Lesson Library</h1>
            <p className="text-sm text-[#475569]">
              Browse Lower, Middle, and Upper Basic NERDC lessons, preview Teacher Guides, and assign lessons to your authorized classes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <BookPlus className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <span>{showBuilder ? 'Hide Custom Builder' : 'Create Custom Lesson'}</span>
          </button>
        </div>

        {/* Education Level Tabs */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by education level">
          {(['all', 'lower-basic', 'middle-basic', 'upper-basic'] as const).map(
            (tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`min-h-[44px] rounded-lg border px-3.5 text-xs font-bold ${
                  tierFilter === tier
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#334155]'
                }`}
              >
                {tier === 'all' ? 'All Levels (P1–JSS3)' : EDUCATION_TIER_DISPLAY[tier]}
              </button>
            )
          )}
        </div>

        {/* Class, Subject, Term & Topic Filters */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <select
            aria-label="Filter by class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as 'all' | ClassId)}
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A]"
          >
            <option value="all">All Classes</option>
            {NERDC_CLASSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by subject"
            value={subjectFilter}
            onChange={(e) =>
              setSubjectFilter(e.target.value as 'all' | SubjectId)
            }
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A]"
          >
            <option value="all">All Subjects</option>
            {(Object.keys(SUBJECT_DISPLAY) as SubjectId[]).map((s) => (
              <option key={s} value={s}>
                {SUBJECT_DISPLAY[s]}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by term"
            value={termFilter}
            onChange={(e) =>
              setTermFilter(
                e.target.value === 'all'
                  ? 'all'
                  : (Number(e.target.value) as 1 | 2 | 3)
              )
            }
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A]"
          >
            <option value="all">All Terms</option>
            <option value="1">Term 1</option>
            <option value="2">Term 2</option>
            <option value="3">Term 3</option>
          </select>

          <div className="relative">
            <Search
              className="absolute top-3.5 left-3 h-4 w-4 text-[#475569]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search lessons by topic or title"
              value={topicQuery}
              onChange={(e) => setTopicQuery(e.target.value)}
              placeholder="Search topic or title..."
              className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white pr-3 pl-9 text-xs text-[#0F172A]"
            />
          </div>
        </div>
      </section>

      {showBuilder && (
        <TeacherLessonBuilder
          language={language}
          customLessons={customLessons}
          onPublishLesson={onPublishLesson}
        />
      )}

      {statusNotice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-xs font-semibold text-[#15803D]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      {/* Lesson Preview + Separate Teacher Guide + Assign Form */}
      {previewLesson && (
        <section
          aria-label="Lesson preview and teacher guide"
          className="sabi-surface border-[#0F766E] p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="text-xs font-semibold text-[#0F766E]">
                {CLASS_BY_ID[previewLesson.classId].label} ·{' '}
                {SUBJECT_DISPLAY[previewLesson.subject]} · Term{' '}
                {getLessonHierarchyMeta(previewLesson).term} ·{' '}
                {getLessonHierarchyMeta(previewLesson).topic}
              </span>
              <h2 className="mt-0.5 text-lg font-bold text-[#0F172A]">
                {previewLesson.title.en}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPreviewLesson(null)}
              aria-label="Close preview"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F8FAFC]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Separate Teacher Guide */}
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#0F766E]">
                Separate Teacher Guide ({getTeacherGuide(previewLesson).durationMinutes} min class)
              </div>
              <p className="text-[#0F172A]">
                <strong>Objective:</strong> {previewLesson.objective.en}
              </p>
              <div>
                <strong className="text-[#0F172A]">Materials:</strong>{' '}
                {getTeacherGuide(previewLesson).materialsNeeded.join(', ')}
              </div>
              <div>
                <strong className="text-[#0F172A]">Classroom Steps:</strong>
                <ol className="mt-1 list-decimal space-y-1 pl-4 text-[#334155]">
                  {getTeacherGuide(previewLesson).teachingSteps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
              <p className="text-[#334155]">
                <strong>Bilingual Tip:</strong>{' '}
                {getTeacherGuide(previewLesson).bilingualTip}
              </p>
              <p className="text-[#92400E]">
                <strong>Watch for Misconception:</strong>{' '}
                {getTeacherGuide(previewLesson).commonMisconception}
              </p>
            </div>

            {/* Assign to Authorized Class Form */}
            <form
              onSubmit={handleAssignPreviewLesson}
              className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3 text-xs"
            >
              <div className="font-bold text-[#0F172A]">
                Assign This Lesson to Your Class
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="assign-class-select"
                    className="mb-1 block font-semibold text-[#334155]"
                  >
                    Authorized Class
                  </label>
                  <select
                    id="assign-class-select"
                    value={assignClassId}
                    onChange={(e) => setAssignClassId(e.target.value as ClassId)}
                    className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] bg-white px-2.5 font-semibold"
                  >
                    {authorizedClasses.map((cid) => (
                      <option key={cid} value={cid}>
                        {CLASS_BY_ID[cid].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="assign-due-date"
                    className="mb-1 block font-semibold text-[#334155]"
                  >
                    Due Date (Optional)
                  </label>
                  <input
                    id="assign-due-date"
                    type="date"
                    value={assignDueDate}
                    onChange={(e) => setAssignDueDate(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#CBD5E1] px-2.5"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="assign-instructions"
                  className="mb-1 block font-semibold text-[#334155]"
                >
                  Instructions for Students
                </label>
                <textarea
                  id="assign-instructions"
                  rows={2}
                  value={assignNote}
                  onChange={(e) => setAssignNote(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD5E1] p-2.5 text-xs"
                />
              </div>

              <label className="flex min-h-[36px] items-center gap-2 font-semibold text-[#334155]">
                <input
                  type="checkbox"
                  checked={requireEnglish}
                  onChange={(e) => setRequireEnglish(e.target.checked)}
                />
                <span>Require English Exam Practice Mode</span>
              </label>

              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-4 text-xs font-bold text-white hover:bg-[#115E59]"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Assign Lesson &amp; Prepare Offline Pack</span>
              </button>
            </form>
          </div>

          {createdPack && (
            <QrCodeCard
              title="Offline Assignment Pack Ready (SABI-PACK)"
              subtitle="Share this QR or .sabipack.json with student devices."
              codeString={encodeOfflinePack(createdPack)}
              jsonContent={JSON.stringify(createdPack, null, 2)}
              filename={`sabistem-${assignClassId}-pack.sabipack.json`}
            />
          )}
        </section>
      )}

      {/* Lesson Grid */}
      <section className="sabi-surface p-5 space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">
          Available Lessons ({filteredLessons.length})
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredLessons.map((lesson) => {
            const meta = getLessonHierarchyMeta(lesson);
            return (
              <article
                key={lesson.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#0F766E]">
                    <span>{CLASS_BY_ID[lesson.classId].shortLabel}</span>
                    <span>·</span>
                    <span>{SUBJECT_DISPLAY[lesson.subject]}</span>
                    <span>·</span>
                    <span>Term {meta.term}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#0F172A]">
                    {lesson.title.en}
                  </h3>
                  <p className="text-xs text-[#475569]">
                    {meta.topic} · {lesson.quiz.length} quiz items · {lesson.estimatedMinutes} min
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPreviewLesson(lesson);
                    setCreatedPack(null);
                    if (authorizedClasses.includes(lesson.classId)) {
                      setAssignClassId(lesson.classId);
                    }
                  }}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#0F766E] bg-white px-3 text-xs font-bold text-[#0F766E] hover:bg-[#F0FDFA]"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>Preview Guide &amp; Assign</span>
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Manage Active / Withdrawn Assignments (Never destroys completed student records) */}
      <section className="sabi-surface p-5 space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">
            Assigned Lessons for Your Classes ({authorizedAssignments.length})
          </h2>
        </div>
        <p className="text-xs text-[#475569]">
          Withdrawing an assignment hides it from students while preserving all completed student submissions in Reports.
        </p>

        <div className="space-y-2.5">
          {authorizedAssignments.map((a) => {
            const withdrawn = a.status === 'withdrawn';
            return (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#0F172A]">{a.title.en}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        withdrawn
                          ? 'bg-[#F1F5F9] text-[#475569]'
                          : 'bg-[#DCFCE7] text-[#15803D]'
                      }`}
                    >
                      {withdrawn ? 'Withdrawn' : 'Active'}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#475569]">
                    {CLASS_BY_ID[a.classId].label} · Due {a.dueDate} ·{' '}
                    {a.lessonIds.length} lesson(s)
                  </div>
                </div>

                <div className="flex gap-2">
                  {withdrawn ? (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAssignment({
                          ...a,
                          status: 'active',
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[#0F766E] bg-white px-3 font-semibold text-[#0F766E] hover:bg-[#F0FDFA]"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Restore</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onWithdrawAssignment(a.id)}
                      className="inline-flex min-h-[44px] items-center rounded-lg border border-[#CBD5E1] bg-white px-3 font-semibold text-[#B91C1C] hover:bg-[#FEF2F2]"
                    >
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
