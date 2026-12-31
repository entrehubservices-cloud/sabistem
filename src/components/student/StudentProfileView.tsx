import React, { useState } from 'react';
import {
  CheckCircle2,
  Languages,
  MapPin,
  ShieldCheck,
  Upload,
  User,
} from 'lucide-react';
import { CLASS_BY_ID } from '../../data/nerdcCurriculum';
import { LANGUAGES } from '../../data/languages';
import { MINORITY_PACK_BY_ID } from '../../data/minorityLanguagePacks';
import { decodeOfflinePack } from '../../sync/offlinePackCodec';
import {
  ClassroomEnvironmentConfig,
  LanguageCode,
  OfflineClassroomPack,
  StudentProfile,
} from '../../types/curriculum';

interface StudentProfileViewProps {
  student: StudentProfile;
  classroomEnv: ClassroomEnvironmentConfig;
  language: LanguageCode;
  bridgeMode: boolean;
  isOnline: boolean;
  onChangeLanguage: (lang: LanguageCode) => void;
  onToggleBridge: () => void;
  onImportPack: (pack: OfflineClassroomPack) => {
    addedAssignments: number;
    skippedDuplicates: number;
  };
  onGoToTeacherPortal: () => void;
}

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  student,
  classroomEnv,
  language,
  bridgeMode,
  isOnline,
  onChangeLanguage,
  onToggleBridge,
  onImportPack,
  onGoToTeacherPortal,
}) => {
  const [packInput, setPackInput] = useState('');
  const [packMsg, setPackMsg] = useState('');
  const [packErr, setPackErr] = useState('');

  const classDef = CLASS_BY_ID[student.classId];
  const localLangMeta = LANGUAGES[student.registeredLocalLanguage];
  const minorityPack =
    student.minorityPackId && student.minorityPackId !== 'none'
      ? MINORITY_PACK_BY_ID[student.minorityPackId]
      : undefined;

  const handleImportText = (raw: string) => {
    setPackMsg('');
    setPackErr('');
    try {
      const decoded = decodeOfflinePack(raw);
      const summary = onImportPack(decoded);
      setPackMsg(
        `Imported ${summary.addedAssignments} new assignment(s) from ${decoded.schoolLocation}${
          summary.skippedDuplicates > 0
            ? ` (${summary.skippedDuplicates} duplicate skipped)`
            : ''
        }.`
      );
      setPackInput('');
    } catch (err) {
      setPackErr(
        err instanceof Error ? err.message : 'Could not read SABI-PACK code.'
      );
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      {/* Learner Identity Card */}
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F0FDFA] text-[#0F766E] ring-1 ring-[#0F766E]/20">
            <User className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F172A]">{student.alias}</h1>
            <p className="text-sm text-[#475569]">
              {classDef.label} · {classroomEnv.schoolName}
            </p>
          </div>
        </div>

        <div className="grid gap-3 border-t border-[#E2E8F0] pt-4 text-xs sm:grid-cols-2">
          <div className="rounded-lg bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1.5 font-semibold text-[#475569]">
              <MapPin className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
              <span>State &amp; Language Scope</span>
            </div>
            <div className="mt-1 font-bold text-[#0F172A]">
              {classroomEnv.regionLabel} · {localLangMeta.name} + English
              {minorityPack ? ` (+ ${minorityPack.name})` : ''}
            </div>
          </div>

          <div className="rounded-lg bg-[#F8FAFC] p-3">
            <div className="flex items-center gap-1.5 font-semibold text-[#475569]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
              <span>Privacy &amp; Offline Status</span>
            </div>
            <div className="mt-1 font-bold text-[#0F172A]">
              {isOnline ? 'Downloaded & Ready Offline' : 'Offline Mode Active'} · Zero Personal Data Sent
            </div>
          </div>
        </div>
      </section>

      {/* Language & Bilingual Bridge Settings */}
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Languages className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
          <h2 className="text-base font-bold text-[#0F172A]">
            Language Settings
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">
              Lesson Display Language
            </div>
            <div className="text-xs text-[#475569]">
              Switch anytime between {localLangMeta.name} and English.
            </div>
          </div>
          <div className="flex gap-2">
            {[localLangMeta, LANGUAGES.en].map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeLanguage(opt.code)}
                className={`min-h-[44px] rounded-lg border px-4 text-xs font-bold ${
                  language === opt.code
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#334155]'
                }`}
              >
                {opt.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
          <div>
            <div className="text-sm font-semibold text-[#0F172A]">
              English Exam Bridge
            </div>
            <div className="text-xs text-[#475569]">
              Show the official English STEM term alongside your local language.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={bridgeMode}
            onClick={onToggleBridge}
            className={`min-h-[44px] rounded-lg border px-4 text-xs font-bold ${
              bridgeMode
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : 'border-[#CBD5E1] bg-white text-[#334155]'
            }`}
          >
            {bridgeMode ? 'Bridge: ON' : 'Bridge: OFF'}
          </button>
        </div>
      </section>

      {/* Offline Teacher Pack Import (SABI-PACK) */}
      <section className="sabi-surface p-5 space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">
          Receive Teacher Class Pack Offline (SABI-PACK)
        </h2>
        <p className="text-xs text-[#475569]">
          Paste a `SABI-PACK:...` code or choose a `.sabipack.json` file from your teacher. Duplicate assignments are skipped automatically.
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="student-pack-input" className="sr-only">
            Paste SABI-PACK code
          </label>
          <input
            id="student-pack-input"
            type="text"
            value={packInput}
            onChange={(e) => setPackInput(e.target.value)}
            placeholder="Paste SABI-PACK:... code"
            className="min-h-[44px] flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A]"
          />
          <button
            type="button"
            disabled={!packInput.trim()}
            onClick={() => handleImportText(packInput)}
            className="min-h-[44px] rounded-lg bg-[#0F766E] px-4 text-xs font-bold text-white hover:bg-[#115E59] disabled:opacity-40"
          >
            Import Code
          </button>
          <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>.sabipack.json</span>
            <input
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {packMsg && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#15803D]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{packMsg}</span>
          </div>
        )}
        {packErr && (
          <div
            role="alert"
            className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]"
          >
            {packErr}
          </div>
        )}
      </section>

      {/* Clean link to separate Teacher Portal (students see zero admin tools here) */}
      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={onGoToTeacherPortal}
          className="min-h-[44px] rounded-lg px-4 text-xs font-semibold text-[#475569] underline-offset-4 hover:text-[#0F172A] hover:underline"
        >
          Are you a teacher? Open Teacher Portal (/teacher)
        </button>
      </div>
    </div>
  );
};
