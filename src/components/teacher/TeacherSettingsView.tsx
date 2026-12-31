import React, { useEffect, useState } from 'react';
import { HardDrive, Lock, ShieldCheck } from 'lucide-react';
import {
  StorageHealthStatus,
  getStorageHealth,
} from '../../storage/localDb';
import { TeacherEnvironmentPanel } from './TeacherEnvironmentPanel';
import { TeacherMinorityPackPanel } from './TeacherMinorityPackPanel';
import {
  ClassroomEnvironmentConfig,
  CustomMinorityTerm,
  LanguageCode,
  Lesson,
} from '../../types/curriculum';

interface TeacherSettingsViewProps {
  language: LanguageCode;
  classroomEnv: ClassroomEnvironmentConfig;
  allLessons: Lesson[];
  customMinorityTerms: CustomMinorityTerm[];
  onSaveEnvironment: (next: ClassroomEnvironmentConfig) => void;
  onOpenStudentPortal: () => void;
  onAddCustomMinorityTerm: (term: CustomMinorityTerm) => void;
  onLockPortal: () => void;
}

export const TeacherSettingsView: React.FC<TeacherSettingsViewProps> = ({
  language,
  classroomEnv,
  allLessons,
  customMinorityTerms,
  onSaveEnvironment,
  onOpenStudentPortal,
  onAddCustomMinorityTerm,
  onLockPortal,
}) => {
  const [storageHealth, setStorageHealth] =
    useState<StorageHealthStatus | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    void getStorageHealth().then((h) => {
      setStorageHealth(h);
      setPersisted(h.persisted);
    });
  }, []);

  const requestPersist = async () => {
    if (navigator.storage?.persist) {
      const ok = await navigator.storage.persist();
      setPersisted(ok);
    }
  };

  return (
    <div className="space-y-5">
      <section className="sabi-surface flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h1 className="text-xl font-bold text-[#0F172A]">Settings</h1>
          <p className="text-sm text-[#475569]">
            School setup, authorized classes, community minority language packs, offline storage, and portal security.
          </p>
        </div>
        <button
          type="button"
          onClick={onLockPortal}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span>Lock Teacher Portal</span>
        </button>
      </section>

      {storageHealth?.lowStorageWarning && (
        <div
          role="alert"
          className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs text-[#92400E]"
        >
          <strong>Low Storage / Restricted Persistence Notice:</strong>{' '}
          {storageHealth.usingMemoryFallback
            ? 'Browser storage quota or private mode prevented disk persistence. Export a Non-PII JSON backup in Reports before closing.'
            : 'Available storage is low. Free up device space and pin offline storage below.'}
        </div>
      )}

      <TeacherEnvironmentPanel
        language={language}
        environment={classroomEnv}
        allLessons={allLessons}
        onSaveEnvironment={onSaveEnvironment}
        onOpenStudentPortal={onOpenStudentPortal}
      />

      <TeacherMinorityPackPanel
        language={language}
        customTerms={customMinorityTerms}
        onAddCustomTerm={onAddCustomMinorityTerm}
      />

      <section className="sabi-surface grid gap-4 p-5 sm:grid-cols-2">
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[#0F172A]">
            <HardDrive className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            <span>Offline Storage Status</span>
          </div>
          <p className="text-[#475569]">
            Persistence:{' '}
            <strong>
              {persisted === true
                ? 'Persistent Storage Granted'
                : persisted === false
                  ? 'Standard Browser Cache'
                  : 'Available'}
            </strong>
            {storageHealth?.quotaUsageBytes !== null &&
              storageHealth?.quotaUsageBytes !== undefined &&
              ` · ${(storageHealth.quotaUsageBytes / (1024 * 1024)).toFixed(1)} MB used`}
          </p>
          <button
            type="button"
            onClick={() => void requestPersist()}
            className="min-h-[44px] rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-4 text-xs font-bold text-[#0F172A] hover:bg-[#F1F5F9]"
          >
            Pin Offline Storage
          </button>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[#0F172A]">
            <ShieldCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
            <span>Shared-Device Security Boundary</span>
          </div>
          <p className="text-[#475569]">
            Teacher access uses local PBKDF2-SHA256 hashing (210,000 iterations), progressive retry lockouts, and 15-minute auto-lock. Local authentication does not protect against OS-level DevTools access on an unlocked device—use pseudonymous learner codes only.
          </p>
        </div>
      </section>
    </div>
  );
};
