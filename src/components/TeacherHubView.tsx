import React, { useEffect, useState } from 'react';
import {
  Download,
  UserPlus,
  ShieldCheck,
  HardDrive,
  AlertCircle,
  CheckCircle2,
  Users,
  BookPlus,
  Send,
  BarChart3,
  SlidersHorizontal,
} from 'lucide-react';
import { NERDC_CLASSES } from '../data/nerdcCurriculum';
import { LANGUAGES, pickText } from '../data/languages';
import { COMMUNITY_MINORITY_PACKS, MINORITY_PACK_BY_ID } from '../data/minorityLanguagePacks';
import { NIGERIA_STATES, getStateInfo } from '../data/nigeriaRegions';
import { FLUENCY_BAND_LABELS, tr } from '../data/uiTranslations';
import {
  StorageHealthStatus,
  buildAnonymizedCsv,
  buildAnonymizedDpgJson,
  getStorageHealth,
  triggerFileDownload,
} from '../storage/localDb';
import { TeacherEnvironmentPanel } from './teacher/TeacherEnvironmentPanel';
import { TeacherLessonBuilder } from './teacher/TeacherLessonBuilder';
import { TeacherAssignmentManager } from './teacher/TeacherAssignmentManager';
import { TeacherMinorityPackPanel } from './teacher/TeacherMinorityPackPanel';
import {
  AssignmentSubmission,
  ClassId,
  ClassroomEnvironmentConfig,
  CustomMinorityTerm,
  LanguageCode,
  Lesson,
  MinorityPackId,
  PracticeAssignment,
  RegionalLanguageCode,
  StudentProfile,
} from '../types/curriculum';

export type TeacherSubTab = 'environment' | 'studio' | 'assignments' | 'analytics';

interface TeacherHubViewProps {
  language: LanguageCode;
  classroomEnv: ClassroomEnvironmentConfig;
  profiles: StudentProfile[];
  activeStudent: StudentProfile;
  allLessons: Lesson[];
  customLessons: Lesson[];
  assignments: PracticeAssignment[];
  submissions: AssignmentSubmission[];
  customMinorityTerms: CustomMinorityTerm[];
  onSaveEnvironment: (next: ClassroomEnvironmentConfig) => void;
  onOpenStudentPortal: () => void;
  onSelectStudent: (studentId: string) => void;
  onAddStudent: (params: {
    alias: string;
    stateName: string;
    classId: ClassId;
    registeredLocalLanguage: RegionalLanguageCode;
    minorityPackId: MinorityPackId;
  }) => void;
  onPublishLesson: (lesson: Lesson) => void;
  onCreateAssignment: (assignment: PracticeAssignment) => void;
  onImportSubmission: (sub: AssignmentSubmission) => void;
  onSyncBriefQueue: () => void;
  onAddCustomMinorityTerm: (term: CustomMinorityTerm) => void;
  onVerifySession?: () => boolean;
}

export const TeacherHubView: React.FC<TeacherHubViewProps> = ({
  language,
  classroomEnv,
  profiles,
  activeStudent,
  allLessons,
  customLessons,
  assignments,
  submissions,
  customMinorityTerms,
  onSaveEnvironment,
  onOpenStudentPortal,
  onSelectStudent,
  onAddStudent,
  onPublishLesson,
  onCreateAssignment,
  onImportSubmission,
  onSyncBriefQueue,
  onAddCustomMinorityTerm,
  onVerifySession,
}) => {
  const [subTab, setSubTab] = useState<TeacherSubTab>('environment');
  const [newAlias, setNewAlias] = useState('');
  const [newStateName, setNewStateName] = useState('Rivers');
  const [newClass, setNewClass] = useState<ClassId>('p4');
  const [newLocalLang, setNewLocalLang] = useState<RegionalLanguageCode>('pcm');
  const [newMinorityPack, setNewMinorityPack] = useState<MinorityPackId>('none');
  const [persistedStorage, setPersistedStorage] = useState<boolean | null>(null);
  const [storageHealth, setStorageHealth] = useState<StorageHealthStatus | null>(
    null
  );

  const handleStateDropdown = (stateName: string) => {
    setNewStateName(stateName);
    const info = getStateInfo(stateName);
    setNewLocalLang(info.defaultLang);
    setNewMinorityPack(info.suggestedMinorityPacks[0] ?? 'none');
  };

  useEffect(() => {
    void getStorageHealth().then((health) => {
      setStorageHealth(health);
      setPersistedStorage(health.persisted);
    });
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlias.trim()) return;
    onAddStudent({
      alias: newAlias,
      stateName: newStateName,
      classId: newClass,
      registeredLocalLanguage: newLocalLang,
      minorityPackId: newMinorityPack,
    });
    setNewAlias('');
  };

  const requestPersist = async () => {
    if (navigator.storage?.persist) {
      const granted = await navigator.storage.persist();
      setPersistedStorage(granted);
    }
  };

  const langCounts = profiles.reduce<Record<LanguageCode, number>>(
    (acc, p) => {
      acc[p.preferredLanguage] = (acc[p.preferredLanguage] ?? 0) + 1;
      return acc;
    },
    { en: 0, ha: 0, yo: 0, ig: 0, pcm: 0 }
  );

  const alerts = profiles.filter((p) => {
    const latestOrf = p.orfHistory[p.orfHistory.length - 1];
    const states = Object.values(p.masteryMap);
    const lowMastery = states.some((s) => s.probability < 0.6);
    return (latestOrf && latestOrf.wcpm < 35) || lowMastery;
  });

  return (
    <div className="space-y-6">
      <section className="apple-panel flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0071e3]">
            <Users className="h-3.5 w-3.5" /> {tr('teacherHubBadge', language)}
          </span>
          <h2 className="mt-1 text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f]">
            {tr('teacherHubTitle', language)}
          </h2>
          <p className="text-sm text-[#6e6e73]">
            {tr('teacherHubDesc', language)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (onVerifySession && !onVerifySession()) return;
              triggerFileDownload(
                'sabistem-anonymized-emis.csv',
                buildAnonymizedCsv(profiles),
                'text/csv;charset=utf-8'
              );
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0066cc]"
          >
            <Download className="h-3.5 w-3.5" /> {tr('exportCsvBtn', language)}
          </button>
          <button
            type="button"
            onClick={() => {
              if (onVerifySession && !onVerifySession()) return;
              triggerFileDownload(
                'sabistem-dpg-telemetry.json',
                buildAnonymizedDpgJson(profiles),
                'application/json'
              );
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f5f5f7] px-4 py-2 text-xs font-semibold text-[#1d1d1f] transition hover:bg-[#e8e8ed]"
          >
            <Download className="h-3.5 w-3.5" /> {tr('exportJsonBtn', language)}
          </button>
        </div>
      </section>

      {storageHealth?.lowStorageWarning && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <strong>Low Device Storage / Restricted Persistence Warning:</strong>{' '}
          {storageHealth.usingMemoryFallback
            ? 'Browser storage quota or private-mode restrictions prevented disk persistence; current changes are held in temporary session memory. Export a Non-PII JSON backup before closing the browser.'
            : 'Free device storage is below 15 MB. Free up device space and pin offline storage to prevent browser cache eviction.'}
        </div>
      )}

      {/* Teacher Mode Sub-Navigation */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-full bg-[#e8e8ed] p-1">
        <button
          type="button"
          onClick={() => setSubTab('environment')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            subTab === 'environment'
              ? 'bg-white text-[#1d1d1f] shadow-xs'
              : 'text-[#6e6e73] hover:text-[#1d1d1f]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>1. Classroom Setup</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('studio')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            subTab === 'studio'
              ? 'bg-white text-[#1d1d1f] shadow-xs'
              : 'text-[#6e6e73] hover:text-[#1d1d1f]'
          }`}
        >
          <BookPlus className="h-3.5 w-3.5" />
          <span>2. Lesson Studio</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('assignments')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            subTab === 'assignments'
              ? 'bg-white text-[#1d1d1f] shadow-xs'
              : 'text-[#6e6e73] hover:text-[#1d1d1f]'
          }`}
        >
          <Send className="h-3.5 w-3.5" />
          <span>3. Assign &amp; Sync ({assignments.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('analytics')}
          className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
            subTab === 'analytics'
              ? 'bg-white text-[#1d1d1f] shadow-xs'
              : 'text-[#6e6e73] hover:text-[#1d1d1f]'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>4. Analytics &amp; Minority Packs</span>
        </button>
      </div>

      {subTab === 'environment' && (
        <TeacherEnvironmentPanel
          language={language}
          environment={classroomEnv}
          allLessons={allLessons}
          onSaveEnvironment={onSaveEnvironment}
          onOpenStudentPortal={onOpenStudentPortal}
        />
      )}

      {subTab === 'studio' && (
        <TeacherLessonBuilder
          language={language}
          customLessons={customLessons}
          onPublishLesson={onPublishLesson}
        />
      )}

      {subTab === 'assignments' && (
        <TeacherAssignmentManager
          language={language}
          classroomEnv={classroomEnv}
          allLessons={allLessons}
          customLessons={customLessons}
          assignments={assignments}
          submissions={submissions}
          onCreateAssignment={onCreateAssignment}
          onImportSubmission={onImportSubmission}
          onSyncBriefQueue={onSyncBriefQueue}
        />
      )}

      {subTab === 'analytics' && (
        <div className="space-y-6">
          <div className="apple-panel grid divide-y divide-black/[0.07] sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="p-5">
              <div className="text-xs font-medium text-[#86868b]">
                {tr('pseudoLearnersLabel', language)}
              </div>
              <div className="tabular mt-1 text-2xl font-bold tracking-[-0.02em] text-[#1d1d1f]">{profiles.length}</div>
              <div className="mt-1 text-xs text-[#6e6e73]">{tr('storedLocallySub', language)}</div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-[#86868b]">
                {tr('languageCoverageLabel', language)}
              </div>
              <div className="tabular mt-1 text-sm font-semibold text-[#1d1d1f]">
                HA: {langCounts.ha} · YO: {langCounts.yo} · IG: {langCounts.ig} · PCM: {langCounts.pcm} · EN: {langCounts.en}
              </div>
              <div className="mt-1 text-xs text-[#0071e3]">{tr('northSouthBridgeActive', language)}</div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-[#86868b]">
                {tr('nerdcCoverageLabel', language)}
              </div>
              <div className="tabular mt-1 text-2xl font-bold tracking-[-0.02em] text-[#1d1d1f]">
                9 / {allLessons.length}
              </div>
              <div className="mt-1 text-xs text-[#6e6e73]">
                +{customLessons.length} Custom · {submissions.length} Submissions
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs font-medium text-[#86868b]">
                {tr('remediationAlertsLabel', language)}
              </div>
              <div className="tabular mt-1 text-2xl font-bold tracking-[-0.02em] text-[#ff6b00]">{alerts.length}</div>
              <div className="mt-1 text-xs text-[#6e6e73]">{tr('remediationSub', language)}</div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 lg:col-span-2">
              <h3 className="font-bold text-stone-900">
                {tr('rosterTitle', language)}
              </h3>
              <div className="space-y-2.5">
                {profiles.map((p) => {
                  const states = Object.values(p.masteryMap);
                  const avgBkt =
                    states.length > 0
                      ? Math.round(
                          (states.reduce((s, x) => s + x.probability, 0) / states.length) *
                            100
                        )
                      : 0;
                  const latestOrf = p.orfHistory[p.orfHistory.length - 1];
                  const isSelected = p.id === activeStudent.id;

                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectStudent(p.id)}
                      className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600'
                          : 'border-stone-200 bg-stone-50/60 hover:bg-stone-100'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-stone-900">{p.alias}</span>
                          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${LANGUAGES[p.preferredLanguage].badgeClass}`}>
                            {LANGUAGES[p.preferredLanguage].name}
                          </span>
                          <span className="rounded-md bg-stone-200 px-2 py-0.5 text-[11px] font-bold text-stone-700">
                            {p.classId.toUpperCase()}
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs text-stone-500">{p.regionLabel}</div>
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <div>
                          <div className="text-stone-500">BKT</div>
                          <div className="font-bold text-emerald-800">{avgBkt}%</div>
                        </div>
                        <div>
                          <div className="text-stone-500">ORF WCPM</div>
                          <div className="font-bold text-blue-800">
                            {latestOrf
                              ? `${latestOrf.wcpm} (${pickText(FLUENCY_BAND_LABELS[latestOrf.fluencyBand], language)})`
                              : '—'}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleCreate}
                className="grid gap-2.5 border-t border-stone-100 pt-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <input
                  type="text"
                  value={newAlias}
                  onChange={(e) => setNewAlias(e.target.value)}
                  placeholder="Learner-RV-06"
                  className="rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-800"
                />
                <select
                  value={newStateName}
                  onChange={(e) => handleStateDropdown(e.target.value)}
                  className="rounded-xl border border-stone-300 bg-white px-2.5 py-2 text-xs text-stone-800"
                  aria-label="Select student Nigerian state"
                >
                  {NIGERIA_STATES.map((st) => (
                    <option key={st.state} value={st.state}>
                      {st.state} ({st.zoneLabel})
                    </option>
                  ))}
                </select>
                <div className="flex gap-1.5">
                  <select
                    value={newClass}
                    onChange={(e) => setNewClass(e.target.value as ClassId)}
                    className="w-1/2 rounded-xl border border-stone-300 px-2 py-2 text-xs"
                  >
                    {NERDC_CLASSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.shortLabel}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newLocalLang}
                    onChange={(e) =>
                      setNewLocalLang(e.target.value as RegionalLanguageCode)
                    }
                    className="w-1/2 rounded-xl border border-stone-300 px-2 py-2 text-xs"
                  >
                    {(['ha', 'yo', 'ig', 'pcm'] as RegionalLanguageCode[]).map((code) => (
                      <option key={code} value={code}>
                        {LANGUAGES[code].name}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  value={newMinorityPack}
                  onChange={(e) =>
                    setNewMinorityPack(e.target.value as MinorityPackId)
                  }
                  className="rounded-xl border border-stone-300 bg-white px-2 py-2 text-xs"
                >
                  <option value="none">No Minority Pack</option>
                  {COMMUNITY_MINORITY_PACKS.map((p) => (
                    <option key={p.id} value={p.id}>
                      +{p.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-bold text-white hover:bg-stone-800"
                >
                  <UserPlus className="h-3.5 w-3.5" /> {tr('addLearnerBtn', language)}
                </button>
              </form>
            </section>

            <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center gap-2 font-bold text-stone-900">
                <ShieldCheck className="h-5 w-5 text-emerald-700" />
                <span>{tr('dpgAuditTitle', language)}</span>
              </div>
              <ul className="space-y-2 text-xs text-stone-700">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>MIT Open-Source + CC-BY-4.0 Dataset</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>100% Offline Workbox PWA + PBKDF2 Auth</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Zero-PII IndexedDB + Non-PII Export</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#0071e3]" />
                  <span>Local-Only Speech Privacy Guardrails</span>
                </li>
              </ul>

              <div className="border-t border-stone-100 pt-3">
                <div className="mb-2 flex items-center gap-2 text-xs font-bold text-stone-800">
                  <HardDrive className="h-4 w-4 text-blue-700" />
                  <span>{tr('offlineStorageTitle', language)}</span>
                </div>
                <p className="mb-2 text-xs text-stone-600">
                  <strong>
                    {persistedStorage === true
                      ? 'Persistent Storage Granted'
                      : persistedStorage === false
                        ? 'Standard Browser Cache'
                        : 'Available'}
                  </strong>
                  {storageHealth?.quotaUsageBytes !== null &&
                    storageHealth?.quotaUsageBytes !== undefined && (
                      <span className="ml-1 text-stone-500">
                        · {(storageHealth.quotaUsageBytes / (1024 * 1024)).toFixed(1)} MB used
                      </span>
                    )}
                </p>
                <button
                  type="button"
                  onClick={requestPersist}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-800 hover:bg-stone-100"
                >
                  {tr('pinStorageBtn', language)}
                </button>
              </div>

              {alerts.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                  <div className="mb-1 flex items-center gap-1.5 font-bold">
                    <AlertCircle className="h-4 w-4 text-amber-700" />
                    {tr('remediationQueueTitle', language)}
                  </div>
                  {alerts.map((a) => (
                    <div key={a.id} className="mt-1">
                      • {a.alias} ({a.classId.toUpperCase()} • {LANGUAGES[a.registeredLocalLanguage].name}
                      {a.minorityPackId && a.minorityPackId !== 'none' && MINORITY_PACK_BY_ID[a.minorityPackId]
                        ? ` + ${MINORITY_PACK_BY_ID[a.minorityPackId].name}`
                        : ''}
                      )
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <TeacherMinorityPackPanel
            language={language}
            customTerms={customMinorityTerms}
            onAddCustomTerm={onAddCustomMinorityTerm}
          />
        </div>
      )}
    </div>
  );
};
