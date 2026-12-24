import React, { useState } from 'react';
import {
  ClipboardList,
  CheckCircle2,
  ArrowRight,
  Upload,
  MapPin,
  Languages,
  Mic,
} from 'lucide-react';
import { pickText } from '../data/languages';
import { tr } from '../data/uiTranslations';
import {
  decodeOfflinePack,
  encodeCompletionReceipt,
} from '../sync/offlinePackCodec';
import { QrCodeCard } from './QrCodeCard';
import {
  AssignmentSubmission,
  LanguageCode,
  Lesson,
  OfflineClassroomPack,
  OfflineCompletionReceipt,
  PracticeAssignment,
  StudentProfile,
} from '../types/curriculum';

interface StudentAssignmentsViewProps {
  language: LanguageCode;
  bridgeMode: boolean;
  student: StudentProfile;
  allLessons: Lesson[];
  assignments: PracticeAssignment[];
  submissions: AssignmentSubmission[];
  onOpenAssignedLesson: (lessonId: string, requireEnglish: boolean) => void;
  onImportPack: (pack: OfflineClassroomPack) => void;
  onSubmitAssignment: (sub: AssignmentSubmission) => void;
}

export const StudentAssignmentsView: React.FC<StudentAssignmentsViewProps> = ({
  language,
  bridgeMode,
  student,
  allLessons,
  assignments,
  submissions,
  onOpenAssignedLesson,
  onImportPack,
  onSubmitAssignment,
}) => {
  const [showAllClasses, setShowAllClasses] = useState(true);
  const [packInput, setPackInput] = useState('');
  const [packMsg, setPackMsg] = useState('');
  const [packErr, setPackErr] = useState('');
  const [activeReceipt, setActiveReceipt] =
    useState<OfflineCompletionReceipt | null>(null);

  const visibleAssignments = showAllClasses
    ? assignments
    : assignments.filter((a) => a.classId === student.classId);

  const handleImportPackText = (raw: string) => {
    setPackMsg('');
    setPackErr('');
    try {
      const pack = decodeOfflinePack(raw);
      onImportPack(pack);
      setPackMsg(
        `Imported ${pack.customLessons.length} custom lesson(s) and ${pack.assignments.length} assignment(s) from ${pack.schoolLocation}!`
      );
      setPackInput('');
    } catch (err) {
      setPackErr(
        err instanceof Error ? err.message : 'Invalid teacher pack payload.'
      );
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportPackText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleCompleteAssignment = (assignment: PracticeAssignment) => {
    const masteryValues = assignment.lessonIds.map(
      (id) => student.masteryMap[id]?.probability ?? 0.65
    );
    const avgPct =
      masteryValues.length > 0
        ? Math.round(
            (masteryValues.reduce((s, v) => s + v, 0) / masteryValues.length) *
              100
          )
        : 65;

    const latestOrf = student.orfHistory[student.orfHistory.length - 1];

    const submission: AssignmentSubmission = {
      id: `sub-${Date.now().toString(36)}`,
      assignmentId: assignment.id,
      studentId: student.id,
      studentAlias: student.alias,
      classId: assignment.classId,
      completedLessonIds: assignment.lessonIds,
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
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
            <ClipboardList className="h-3.5 w-3.5" />
            {tr('navAssignments', language)}
          </span>
          <h2 className="mt-1.5 text-xl font-bold text-stone-900">
            {tr('studentAssignmentsTitle', language)}
          </h2>
          <p className="text-sm text-stone-600">
            Practice teacher-assigned lessons offline at home on your tablet, then generate a receipt for your teacher.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAllClasses((v) => !v)}
          className="rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100"
        >
          {showAllClasses
            ? `Showing All Classes (${assignments.length})`
            : `Only ${student.classId.toUpperCase()}`}
        </button>
      </section>

      {/* Import Teacher Pack Panel */}
      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-2.5">
        <div className="text-xs font-bold text-stone-800">
          {tr('importPackBtn', language)}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={packInput}
            onChange={(e) => setPackInput(e.target.value)}
            placeholder="Paste SABI-PACK:... code from Teacher tablet"
            className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={!packInput.trim()}
            onClick={() => handleImportPackText(packInput)}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-40"
          >
            Import Code
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100">
            <Upload className="h-3.5 w-3.5" /> .sabipack.json
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
        {packMsg && (
          <div className="inline-flex items-center gap-1.5 rounded-[12px] bg-[#30d158]/10 px-3.5 py-2 text-xs font-semibold text-[#1d1d1f]">
            <CheckCircle2 className="h-4 w-4 text-[#30d158]" /> {packMsg}
          </div>
        )}
        {packErr && (
          <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900">
            {packErr}
          </div>
        )}
      </section>

      {/* Assignment Cards */}
      <div className="space-y-4">
        {visibleAssignments.map((assignment) => {
          const isDone = submissions.some(
            (s) =>
              s.assignmentId === assignment.id && s.studentId === student.id
          );
          const assignedLessons = assignment.lessonIds
            .map((id) => allLessons.find((l) => l.id === id))
            .filter((x): x is Lesson => Boolean(x));

          return (
            <article
              key={assignment.id}
              className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                      {assignment.classId.toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-600">
                      <MapPin className="h-3.5 w-3.5 text-emerald-700" />
                      {assignment.schoolLocation}
                    </span>
                    <span className="text-xs text-stone-500">
                      Due: {assignment.dueDate}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-stone-900">
                    {pickText(assignment.title, language)}
                  </h3>
                  {bridgeMode && language !== 'en' && (
                    <p className="text-xs font-medium text-amber-800">
                      EN: {assignment.title.en}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {assignment.requireEnglishPractice && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                      <Languages className="h-3 w-3" /> Practice in English
                    </span>
                  )}
                  {assignment.requireReadingLab && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-900">
                      <Mic className="h-3 w-3" /> Reading ORF
                    </span>
                  )}
                  {isDone && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-bold text-white">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Submitted
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-stone-50 p-3.5 text-xs text-stone-700">
                <strong>{assignment.teacherAlias}:</strong>{' '}
                {pickText(assignment.teacherNote, language)}
                {bridgeMode && language !== 'en' && (
                  <div className="mt-1 text-amber-800">
                    EN: {assignment.teacherNote.en}
                  </div>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {assignedLessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() =>
                      onOpenAssignedLesson(
                        lesson.id,
                        assignment.requireEnglishPractice
                      )
                    }
                    className="flex items-center justify-between rounded-xl border border-stone-200 bg-white p-3 text-left transition hover:border-emerald-400 hover:bg-emerald-50/50"
                  >
                    <div>
                      <div className="text-sm font-bold text-stone-900">
                        {pickText(lesson.title, language)}
                      </div>
                      <div className="text-[11px] text-stone-500">
                        {lesson.nerdcCode}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-emerald-700" />
                  </button>
                ))}
              </div>

              <div className="flex justify-end border-t border-stone-100 pt-3">
                <button
                  type="button"
                  onClick={() => handleCompleteAssignment(assignment)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {tr('submitHomeworkBtn', language)}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {activeReceipt && (
        <QrCodeCard
          title={`Homework Completion Receipt (${activeReceipt.submission.studentAlias})`}
          subtitle="Bring this QR or .sabidone.json back to school for your teacher to record your home practice offline."
          codeString={encodeCompletionReceipt(activeReceipt)}
          jsonContent={JSON.stringify(activeReceipt, null, 2)}
          filename={`sabistem-receipt-${activeReceipt.submission.classId}.sabidone.json`}
        />
      )}
    </div>
  );
};
