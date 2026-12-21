import React from 'react';
import {
  BookOpen,
  Languages,
  WifiOff,
  CheckCircle2,
  GraduationCap,
  Mic,
  Bot,
  BookMarked,
  ClipboardList,
  UserCheck,
  MapPin,
} from 'lucide-react';
import { LANGUAGES, LANGUAGE_LIST, UI_STRINGS } from '../data/languages';
import { MINORITY_PACK_BY_ID } from '../data/minorityLanguagePacks';
import { tr } from '../data/uiTranslations';
import { AppRole, LanguageCode, StudentProfile } from '../types/curriculum';

export type ActiveTab =
  | 'curriculum'
  | 'assignments'
  | 'reading'
  | 'lexicon'
  | 'tutor'
  | 'teacher';

interface HeaderProps {
  role: AppRole;
  onChangeRole: (role: AppRole) => void;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  bridgeMode: boolean;
  onToggleBridge: () => void;
  isOnline: boolean;
  activeStudent: StudentProfile;
  assignmentCount: number;
  onOpenRegionSetup: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  role,
  onChangeRole,
  activeTab,
  onSelectTab,
  language,
  onChangeLanguage,
  bridgeMode,
  onToggleBridge,
  isOnline,
  activeStudent,
  assignmentCount,
  onOpenRegionSetup,
}) => {
  const visibleLanguages =
    role === 'student'
      ? [LANGUAGES[activeStudent.registeredLocalLanguage], LANGUAGES.en]
      : LANGUAGE_LIST;

  const activeMinorityPack =
    activeStudent.minorityPackId && activeStudent.minorityPackId !== 'none'
      ? MINORITY_PACK_BY_ID[activeStudent.minorityPackId]
      : undefined;
  const studentNavItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'curriculum',
      label: tr('navClasses', language),
      icon: <GraduationCap className="h-4 w-4" />,
    },
    {
      id: 'assignments',
      label: tr('navAssignments', language),
      icon: <ClipboardList className="h-4 w-4" />,
      badge: assignmentCount,
    },
    {
      id: 'reading',
      label: tr('navReading', language),
      icon: <Mic className="h-4 w-4" />,
    },
    {
      id: 'lexicon',
      label: tr('navLexicon', language),
      icon: <BookMarked className="h-4 w-4" />,
    },
    {
      id: 'tutor',
      label: tr('navTutor', language),
      icon: <Bot className="h-4 w-4" />,
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-stone-900">
                  SabiSTEM
                </h1>
                <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 sm:inline-block">
                  NERDC P1–JSS3
                </span>
              </div>
              <p className="text-xs text-stone-500">
                {UI_STRINGS.appTagline[language]}
              </p>
            </div>
          </div>

          {/* Role Switcher + Language Pills + Bridge + Offline */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Role Switcher: Student Side vs Teacher Side */}
            <div
              className="flex items-center rounded-xl border border-emerald-300 bg-emerald-50 p-0.5"
              role="group"
              aria-label="Switch Student or Teacher Side"
            >
              <button
                type="button"
                onClick={() => onChangeRole('student')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  role === 'student'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-emerald-900 hover:bg-emerald-100'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>{tr('studentSideLabel', language)}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeRole('teacher')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  role === 'teacher'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'text-stone-700 hover:bg-emerald-100'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>{tr('teacherSideLabel', language)}</span>
              </button>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                isOnline
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-300 bg-amber-50 text-amber-900'
              }`}
            >
              {isOnline ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-amber-700" />
              )}
              {isOnline ? UI_STRINGS.offlineReady[language] : tr('offlineActive', language)}
            </span>

            <button
              type="button"
              onClick={onOpenRegionSetup}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100"
              title={tr('changeStateRegionBtn', language)}
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-700" />
              <span>{activeStudent.regionLabel}</span>
              {activeMinorityPack && (
                <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                  +{activeMinorityPack.name}
                </span>
              )}
            </button>

            <div
              className="flex items-center rounded-xl border border-stone-200 bg-stone-50 p-0.5"
              role="group"
              aria-label="Select learning language"
            >
              {visibleLanguages.map((lang) => {
                const selected = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => onChangeLanguage(lang.code)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      selected
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-stone-700 hover:bg-stone-200/70'
                    }`}
                  >
                    {lang.name}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onToggleBridge}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                bridgeMode
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
              }`}
              title={UI_STRINGS.bridgeLabel[language]}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>
                {tr('bridgeToggle', language)}: {bridgeMode ? tr('onLabel', language) : tr('offLabel', language)}
              </span>
            </button>
          </div>
        </div>

        {/* Navigation Row */}
        {role === 'student' ? (
          <nav
            className="mt-3 flex flex-wrap items-center justify-between gap-2 pb-0.5"
            aria-label="Student Workspace"
          >
            <div className="flex flex-wrap gap-1.5">
              {studentNavItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? 'bg-stone-900 text-white shadow-xs'
                        : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="rounded-full bg-amber-400 px-1.5 py-0.2 text-[10px] font-extrabold text-stone-950">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <span className="hidden text-xs font-medium text-stone-500 lg:inline">
              {activeStudent.alias} • {activeStudent.classId.toUpperCase()}
            </span>
          </nav>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs">
            <span className="font-bold text-stone-900">
              {tr('teacherSideLabel', language)} — {tr('teacherHubBadge', language)}
            </span>
            <button
              type="button"
              onClick={() => onChangeRole('student')}
              className="font-bold text-emerald-700 hover:underline"
            >
              ← {tr('studentSideLabel', language)}
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
