import React, { useState } from 'react';
import {
  CheckCircle2,
  QrCode,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { CLASS_BY_ID } from '../../data/nerdcCurriculum';
import {
  getAuthorizedAssignmentsForTeacher,
  getAuthorizedClassesForTeacher,
  getAuthorizedStudentsForTeacher,
} from '../../data/accessControl';
import {
  decodeCompletionReceipt,
  encodeOfflinePack,
} from '../../sync/offlinePackCodec';
import { QrCodeCard } from '../QrCodeCard';
import {
  AssignmentSubmission,
  ClassId,
  ClassroomEnvironmentConfig,
  Lesson,
  MinorityPackId,
  OfflineClassroomPack,
  PracticeAssignment,
  RegionalLanguageCode,
  StudentProfile,
} from '../../types/curriculum';

interface TeacherClassesViewProps {
  classroomEnv: ClassroomEnvironmentConfig;
  profiles: StudentProfile[];
  customLessons: Lesson[];
  assignments: PracticeAssignment[];
  onAddStudent: (params: {
    alias: string;
    stateName: string;
    classId: ClassId;
    registeredLocalLanguage: RegionalLanguageCode;
    minorityPackId: MinorityPackId;
  }) => void;
  onImportSubmission: (sub: AssignmentSubmission) => {
    added: boolean;
    duplicate: boolean;
  };
}

export const TeacherClassesView: React.FC<TeacherClassesViewProps> = ({
  classroomEnv,
  profiles,
  customLessons,
  assignments,
  onAddStudent,
  onImportSubmission,
}) => {
  const authorizedClasses = getAuthorizedClassesForTeacher(classroomEnv);
  const [selectedClass, setSelectedClass] = useState<ClassId>(
    authorizedClasses[0] ?? 'p4'
  );
  const [newAlias, setNewAlias] = useState('');
  const [selectedPack, setSelectedPack] = useState<OfflineClassroomPack | null>(
    null
  );
  const [receiptInput, setReceiptInput] = useState('');
  const [receiptMsg, setReceiptMsg] = useState('');
  const [receiptErr, setReceiptErr] = useState('');

  const authorizedStudents = getAuthorizedStudentsForTeacher(
    profiles,
    classroomEnv
  );
  const classStudents = authorizedStudents.filter(
    (p) => p.classId === selectedClass
  );
  const classAssignments = getAuthorizedAssignmentsForTeacher(
    assignments,
    classroomEnv
  ).filter((a) => a.classId === selectedClass && a.status !== 'withdrawn');

  const handleAddLearner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlias.trim()) return;
    onAddStudent({
      alias: newAlias.trim(),
      stateName: classroomEnv.stateName,
      classId: selectedClass,
      registeredLocalLanguage: classroomEnv.registeredLocalLanguage,
      minorityPackId: classroomEnv.minorityPackId,
    });
    setNewAlias('');
  };

  const handleSharePack = (assignment: PracticeAssignment) => {
    const includedCustom = customLessons.filter((l) =>
      assignment.lessonIds.includes(l.id)
    );
    setSelectedPack({
      version: 1,
      kind: 'SABI-PACK',
      exportedAt: new Date().toISOString(),
      schoolLocation: classroomEnv.schoolName,
      environment: classroomEnv,
      customLessons: includedCustom,
      assignments: [assignment],
    });
  };

  const handleImportReceipt = (raw: string) => {
    setReceiptMsg('');
    setReceiptErr('');
    try {
      const decoded = decodeCompletionReceipt(raw);
      if (!authorizedClasses.includes(decoded.submission.classId)) {
        setReceiptErr(
          `Blocked: This receipt belongs to ${decoded.submission.classId.toUpperCase()}, which is outside your authorized classes.`
        );
        return;
      }
      const res = onImportSubmission(decoded.submission);
      if (res.duplicate) {
        setReceiptMsg(
          `Duplicate receipt from ${decoded.submission.studentAlias} was already recorded — skipped safely.`
        );
      } else {
        setReceiptMsg(
          `Recorded offline receipt from ${decoded.submission.studentAlias} (${decoded.submission.avgQuizMasteryPct}% mastery).`
        );
      }
      setReceiptInput('');
    } catch (err) {
      setReceiptErr(
        err instanceof Error ? err.message : 'Invalid SABI-DONE receipt code.'
      );
    }
  };

  const handleReceiptFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportReceipt(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
          <h1 className="text-xl font-bold text-[#0F172A]">My Classes</h1>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Authorized classes">
          {authorizedClasses.map((cid) => (
            <button
              key={cid}
              type="button"
              role="tab"
              aria-selected={selectedClass === cid}
              onClick={() => {
                setSelectedClass(cid);
                setSelectedPack(null);
              }}
              className={`min-h-[44px] rounded-lg border px-4 text-xs font-bold ${
                selectedClass === cid
                  ? 'border-[#0F766E] bg-[#0F766E] text-white'
                  : 'border-[#CBD5E1] bg-white text-[#334155]'
              }`}
            >
              {CLASS_BY_ID[cid].label}
            </button>
          ))}
        </div>
      </section>

      {/* Class Learners */}
      <section className="sabi-surface p-5 space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">
          Learners in {CLASS_BY_ID[selectedClass].label} ({classStudents.length})
        </h2>

        {classStudents.length === 0 ? (
          <p className="text-sm text-[#475569]">
            No pseudonymous learners added to {CLASS_BY_ID[selectedClass].label} yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {classStudents.map((p) => {
              const masteries = Object.values(p.masteryMap).filter((m) => m.attempts > 0);
              const avgBkt =
                masteries.length > 0
                  ? `${Math.round((masteries.reduce((s, m) => s + m.probability, 0) / masteries.length) * 100)}%`
                  : 'No quiz yet';
              const latestOrf = p.orfHistory[p.orfHistory.length - 1];
              return (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs"
                >
                  <div>
                    <div className="text-sm font-bold text-[#0F172A]">{p.alias}</div>
                    <div className="text-[#475569]">{p.regionLabel}</div>
                  </div>
                  <div className="flex gap-4 font-semibold">
                    <span className="text-[#0F766E]">Mastery: {avgBkt}</span>
                    <span className="text-[#1D4ED8]">
                      ORF: {latestOrf ? `${latestOrf.wcpm} WCPM` : '—'}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <form
          onSubmit={handleAddLearner}
          className="flex flex-col gap-2 border-t border-[#E2E8F0] pt-4 sm:flex-row"
        >
          <label htmlFor="new-learner-alias" className="sr-only">
            Pseudonymous learner code
          </label>
          <input
            id="new-learner-alias"
            type="text"
            value={newAlias}
            onChange={(e) => setNewAlias(e.target.value)}
            placeholder="Pseudonym code (e.g. Learner-KN-09 — no real names)"
            className="min-h-[44px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
          />
          <button
            type="submit"
            disabled={!newAlias.trim()}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#0F766E] px-4 text-xs font-bold text-white hover:bg-[#115E59] disabled:opacity-40"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Add Learner</span>
          </button>
        </form>
      </section>

      {/* Offline Transfer: Share SABI-PACK & Import SABI-DONE */}
      <section className="sabi-surface p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Offline Class Transfer (SABI-PACK &amp; SABI-DONE)
          </h2>
          <p className="text-xs text-[#475569]">
            Transfer assignments to student devices without internet and import student completion receipts back onto this device.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
            Active Assignments Ready to Transfer ({classAssignments.length})
          </h3>
          {classAssignments.length === 0 ? (
            <p className="text-xs text-[#475569]">
              No active assignments for {CLASS_BY_ID[selectedClass].label}. Go to Lesson Library to assign one.
            </p>
          ) : (
            classAssignments.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3"
              >
                <div>
                  <div className="text-sm font-bold text-[#0F172A]">{a.title.en}</div>
                  <div className="text-xs text-[#475569]">
                    {a.lessonIds.length} lesson(s) · Due {a.dueDate} ·{' '}
                    <span className="font-semibold text-[#0F766E]">
                      {a.syncStatus === 'synced' ? 'Transferred' : 'Pending Transfer'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSharePack(a)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 text-xs font-bold text-white hover:bg-[#1E40AF]"
                >
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                  <span>Show SABI-PACK QR</span>
                </button>
              </div>
            ))
          )}
        </div>

        {selectedPack && (
          <QrCodeCard
            title={`Offline Assignment Pack (${CLASS_BY_ID[selectedClass].label})`}
            subtitle="Students import this QR code or .sabipack.json file offline (zero credentials included)."
            codeString={encodeOfflinePack(selectedPack)}
            jsonContent={JSON.stringify(selectedPack, null, 2)}
            filename={`sabistem-${selectedClass}-pack.sabipack.json`}
          />
        )}

        <div className="space-y-2 border-t border-[#E2E8F0] pt-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
            Import Student Completion Receipt (SABI-DONE)
          </h3>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="teacher-receipt-input" className="sr-only">
              Paste SABI-DONE receipt code
            </label>
            <input
              id="teacher-receipt-input"
              type="text"
              value={receiptInput}
              onChange={(e) => setReceiptInput(e.target.value)}
              placeholder="Paste SABI-DONE:... receipt code from student device"
              className="min-h-[44px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
            />
            <button
              type="button"
              disabled={!receiptInput.trim()}
              onClick={() => handleImportReceipt(receiptInput)}
              className="min-h-[44px] rounded-lg bg-[#0F766E] px-4 text-xs font-bold text-white hover:bg-[#115E59] disabled:opacity-40"
            >
              Import Receipt
            </button>
            <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]">
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>.sabidone.json</span>
              <input
                type="file"
                accept=".json"
                onChange={handleReceiptFile}
                className="hidden"
              />
            </label>
          </div>

          {receiptMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#15803D]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{receiptMsg}</span>
            </div>
          )}
          {receiptErr && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
            >
              {receiptErr}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
