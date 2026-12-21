import React, { useState } from 'react';
import {
  Send,
  Upload,
  CheckCircle2,
  CloudUpload,
  RefreshCw,
  FileCheck2,
} from 'lucide-react';
import { NERDC_CLASSES } from '../../data/nerdcCurriculum';
import { pickText } from '../../data/languages';
import { tr } from '../../data/uiTranslations';
import {
  decodeCompletionReceipt,
  encodeOfflinePack,
} from '../../sync/offlinePackCodec';
import { QrCodeCard } from '../QrCodeCard';
import {
  AssignmentSubmission,
  ClassId,
  ClassroomEnvironmentConfig,
  LanguageCode,
  Lesson,
  OfflineClassroomPack,
  PracticeAssignment,
} from '../../types/curriculum';

interface TeacherAssignmentManagerProps {
  language: LanguageCode;
  classroomEnv?: ClassroomEnvironmentConfig;
  allLessons: Lesson[];
  customLessons: Lesson[];
  assignments: PracticeAssignment[];
  submissions: AssignmentSubmission[];
  onCreateAssignment: (assignment: PracticeAssignment) => void;
  onImportSubmission: (sub: AssignmentSubmission) => void;
  onSyncBriefQueue: () => void;
}

export const TeacherAssignmentManager: React.FC<TeacherAssignmentManagerProps> = ({
  language,
  classroomEnv,
  allLessons,
  customLessons,
  assignments,
  submissions,
  onCreateAssignment,
  onImportSubmission,
  onSyncBriefQueue,
}) => {
  const [classId, setClassId] = useState<ClassId>('p6');
  const [schoolLocation, setSchoolLocation] = useState(
    'Dawakin Tofa Primary School, Kano'
  );
  const [titleEn, setTitleEn] = useState(
    'Primary 6 Weekend Home Practice: Solar & Volume'
  );
  const [titleLocal, setTitleLocal] = useState(
    'Aikin Gida na Firamare 6: Solar da Girman Tanki'
  );
  const [noteEn, setNoteEn] = useState(
    'Review the visual aid, run the STEM lab, and practice answering the quiz in English.'
  );
  const [noteLocal, setNoteLocal] = useState(
    'Kalli hoton darasi, yi gwaji, sannan ka gwada amsawa da Turanci a gida.'
  );
  const [dueDate, setDueDate] = useState('2026-12-20');
  const [requireEnglish, setRequireEnglish] = useState(true);
  const [requireReading, setRequireReading] = useState(true);

  const classLessons = allLessons.filter((l) => l.classId === classId);
  const [selectedLessonIds, setSelectedLessonIds] = useState<string[]>(() =>
    classLessons.map((l) => l.id).slice(0, 2)
  );

  const [generatedPack, setGeneratedPack] = useState<OfflineClassroomPack | null>(
    null
  );
  const [receiptInput, setReceiptInput] = useState('');
  const [receiptMsg, setReceiptMsg] = useState('');
  const [receiptErr, setReceiptErr] = useState('');

  const handleClassSwitch = (cid: ClassId) => {
    setClassId(cid);
    const list = allLessons.filter((l) => l.classId === cid);
    setSelectedLessonIds(list.slice(0, 2).map((l) => l.id));
  };

  const toggleLessonId = (id: string) => {
    setSelectedLessonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenIds =
      selectedLessonIds.length > 0
        ? selectedLessonIds
        : classLessons.slice(0, 1).map((l) => l.id);

    const assignment: PracticeAssignment = {
      id: `assign-${classId}-${Date.now().toString(36)}`,
      title: {
        en: titleEn.trim() || 'Home STEM Practice',
        ha: titleLocal.trim() || titleEn.trim(),
        yo: titleEn.trim(),
        ig: titleEn.trim(),
        pcm: titleLocal.trim() || titleEn.trim(),
      },
      teacherNote: {
        en: noteEn.trim(),
        ha: noteLocal.trim() || noteEn.trim(),
        yo: noteEn.trim(),
        ig: noteEn.trim(),
        pcm: noteLocal.trim() || noteEn.trim(),
      },
      schoolLocation: schoolLocation.trim() || 'Village Primary School',
      teacherAlias: 'Class Teacher',
      classId,
      lessonIds: chosenIds,
      requireEnglishPractice: requireEnglish,
      requireReadingLab: requireReading,
      dueDate,
      createdAt: new Date().toISOString(),
      syncStatus: 'queued-for-sync',
    };

    onCreateAssignment(assignment);

    const includedCustomLessons = customLessons.filter((l) =>
      chosenIds.includes(l.id)
    );
    setGeneratedPack({
      version: 1,
      kind: 'SABI-PACK',
      exportedAt: new Date().toISOString(),
      schoolLocation: assignment.schoolLocation,
      environment: classroomEnv,
      customLessons: includedCustomLessons,
      assignments: [assignment],
    });
  };

  const handleImportReceiptText = (raw: string) => {
    setReceiptErr('');
    setReceiptMsg('');
    try {
      const receipt = decodeCompletionReceipt(raw);
      onImportSubmission(receipt.submission);
      setReceiptMsg(
        `Received offline homework from ${receipt.submission.studentAlias} (${receipt.submission.avgQuizMasteryPct}% BKT mastery).`
      );
      setReceiptInput('');
    } catch (err) {
      setReceiptErr(
        err instanceof Error ? err.message : 'Invalid receipt payload.'
      );
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportReceiptText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const queuedCount = assignments.filter(
    (a) => a.syncStatus !== 'synced'
  ).length;

  return (
    <div className="space-y-6">
      {/* Brief-Connectivity Sync Queue Banner */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
        <div className="flex items-start gap-2.5 text-xs text-blue-950">
          <CloudUpload className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
          <div>
            <div className="font-bold">
              {tr('briefSyncQueueLabel', language)}: {queuedCount} queued •{' '}
              {assignments.length - queuedCount} synced
            </div>
            <p className="text-blue-800">
              In low-connectivity villages, packs transfer instantly via QR / Bluetooth / local hotspot; when brief 3G/4G returns, queued assignments &amp; results sync in seconds.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSyncBriefQueue}
          disabled={queuedCount === 0}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-40"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Sync Now (Brief Connectivity)
        </button>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Create Assignment Form */}
        <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
          <h3 className="mb-3 text-base font-bold text-stone-900">
            Assign Home Practice to Student Tablets
          </h3>
          <form onSubmit={handleCreate} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  {tr('nerdcClassLabel', language)}
                </label>
                <select
                  value={classId}
                  onChange={(e) => handleClassSwitch(e.target.value as ClassId)}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold"
                >
                  {NERDC_CLASSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {pickText(c.labelByLang, language)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Due Date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                {tr('schoolLocationLabel', language)}
              </label>
              <input
                type="text"
                value={schoolLocation}
                onChange={(e) => setSchoolLocation(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Assignment Title (English)
                </label>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-600">
                  Assignment Title (Local / Hausa)
                </label>
                <input
                  type="text"
                  value={titleLocal}
                  onChange={(e) => setTitleLocal(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-stone-600">
                Select Lessons Included ({selectedLessonIds.length} chosen)
              </label>
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50 p-2.5">
                {classLessons.map((lesson) => {
                  const checked = selectedLessonIds.includes(lesson.id);
                  return (
                    <label
                      key={lesson.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-xs hover:bg-emerald-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleLessonId(lesson.id)}
                        className="accent-emerald-700"
                      />
                      <span className="font-semibold text-stone-800">
                        {pickText(lesson.title, language)}
                      </span>
                      {lesson.isCustom && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                          Custom
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <textarea
                rows={2}
                value={noteEn}
                onChange={(e) => setNoteEn(e.target.value)}
                placeholder="Instructions in English..."
                className="rounded-xl border border-stone-300 p-2.5 text-xs"
              />
              <textarea
                rows={2}
                value={noteLocal}
                onChange={(e) => setNoteLocal(e.target.value)}
                placeholder="Instructions in Hausa / Mother Tongue..."
                className="rounded-xl border border-stone-300 p-2.5 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-4 text-xs font-semibold text-stone-700">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={requireEnglish}
                  onChange={(e) => setRequireEnglish(e.target.checked)}
                  className="accent-emerald-700"
                />
                Require English Practice Mode
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={requireReading}
                  onChange={(e) => setRequireReading(e.target.checked)}
                  className="accent-emerald-700"
                />
                Require Reading Lab (ORF)
              </label>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Send className="h-4 w-4" />
              {tr('assignCreateBtn', language)}
            </button>
          </form>
        </section>

        {/* Active Assignments & Student Receipt Ingestion */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
            <h3 className="mb-3 text-base font-bold text-stone-900">
              Active Assignments ({assignments.length})
            </h3>
            <div className="space-y-2.5 max-h-56 overflow-y-auto">
              {assignments.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-stone-200 bg-stone-50 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-stone-900">
                      {pickText(a.title, language)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900">
                        {a.classId.toUpperCase()}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-bold ${
                          a.syncStatus === 'synced'
                            ? 'bg-blue-100 text-blue-900'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {a.syncStatus}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 text-stone-600">
                    {a.schoolLocation} • Due {a.dueDate} • {a.lessonIds.length} lesson(s)
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setGeneratedPack({
                        version: 1,
                        kind: 'SABI-PACK',
                        exportedAt: new Date().toISOString(),
                        schoolLocation: a.schoolLocation,
                        customLessons: customLessons.filter((l) =>
                          a.lessonIds.includes(l.id)
                        ),
                        assignments: [a],
                      })
                    }
                    className="mt-2 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100"
                  >
                    Show QR &amp; Offline Sync Pack
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Receive Student Homework Completion Receipts */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs space-y-3">
            <h3 className="flex items-center gap-2 text-base font-bold text-stone-900">
              <FileCheck2 className="h-4 w-4 text-emerald-700" />
              <span>Student Home Practice Receipts ({submissions.length})</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={receiptInput}
                onChange={(e) => setReceiptInput(e.target.value)}
                placeholder="Paste SABI-DONE:... receipt code from student tablet"
                className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => handleImportReceiptText(receiptInput)}
                disabled={!receiptInput.trim()}
                className="rounded-xl bg-stone-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                Import Receipt
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-100">
                <Upload className="h-3.5 w-3.5" /> .sabidone.json
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {receiptMsg && (
              <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4" /> {receiptMsg}
              </div>
            )}
            {receiptErr && (
              <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900">
                {receiptErr}
              </div>
            )}

            {submissions.length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-stone-900">
                        {sub.studentAlias}
                      </span>{' '}
                      ({sub.classId.toUpperCase()})
                    </div>
                    <div className="font-bold text-emerald-800">
                      BKT: {sub.avgQuizMasteryPct}%
                      {sub.bestWcpm ? ` • ${sub.bestWcpm} WCPM` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {generatedPack && (
        <QrCodeCard
          title={`Classroom Sync Pack — ${generatedPack.assignments[0] ? pickText(generatedPack.assignments[0].title, language) : generatedPack.schoolLocation}`}
          subtitle="Show this QR on the teacher screen for students to scan, or share .sabipack.json over Bluetooth / Nearby Share / local hotspot."
          codeString={encodeOfflinePack(generatedPack)}
          jsonContent={JSON.stringify(generatedPack, null, 2)}
          filename={`sabistem-${generatedPack.assignments[0]?.classId ?? 'class'}-pack.sabipack.json`}
        />
      )}
    </div>
  );
};
