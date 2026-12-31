import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Languages,
  WifiOff,
  GraduationCap,
  Mic,
  Bot,
  BookMarked,
  ClipboardList,
  MapPin,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { LANGUAGES, LANGUAGE_LIST, UI_STRINGS } from '../data/languages';
import { MINORITY_PACK_BY_ID } from '../data/minorityLanguagePacks';
import { tr } from '../data/uiTranslations';
import {
  AppRole,
  ClassroomEnvironmentConfig,
  LanguageCode,
  StudentProfile,
} from '../types/curriculum';

export type ActiveTab =
  | 'curriculum'
  | 'assignments'
  | 'reading'
  | 'lexicon'
  | 'tutor'
  | 'teacher';

interface HeaderProps {
  role: AppRole;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  bridgeMode: boolean;
  onToggleBridge: () => void;
  isOnline: boolean;
  activeStudent: StudentProfile;
  classroomEnv: ClassroomEnvironmentConfig;
  assignmentCount: number;
  onOpenStudentPortal?: () => void;
  onTeacherSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  role,
  activeTab,
  onSelectTab,
  language,
  onChangeLanguage,
  bridgeMode,
  onToggleBridge,
  isOnline,
  activeStudent,
  classroomEnv,
  assignmentCount,
  onOpenStudentPortal,
  onTeacherSignOut,
}) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    <header className={`glass-nav sticky top-0 z-30 ${scrolled ? 'scrolled' : ''}`}>
      <div className="mx-auto max-w-[1080px] px-[22px] py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand — Restrained Apple wordmark + quiet offline status dot */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#1d1d1f] text-white shadow-xs">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-[17px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
                  SabiSTEM
                </h1>
                <span className="hidden text-[11px] font-medium text-[#86868b] sm:inline">
                  {role === 'teacher' ? 'Teacher Portal' : classroomEnv.schoolName}
                </span>
                <span
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6e6e73]"
                  title={
                    isOnline
                      ? UI_STRINGS.offlineReady[language]
                      : tr('offlineActive', language)
                  }
                >
                  {isOnline ? (
                    <span className="live-dot" aria-hidden="true" />
                  ) : (
                    <WifiOff className="h-3 w-3 text-[#ff6b00]" />
                  )}
                  <span className="hidden md:inline">
                    {isOnline
                      ? UI_STRINGS.offlineReady[language]
                      : tr('offlineActive', language)}
                  </span>
                </span>
              </div>
              <p className="hidden text-[11px] text-[#86868b] sm:block">
                {UI_STRINGS.appTagline[language]}
              </p>
            </div>
          </div>

          {/* Right Controls — Scoped by Portal (Zero Role Toggle!) */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Read-only School/Region Jurisdiction Badge */}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-xs font-medium text-[#1d1d1f] ring-1 ring-black/[0.07]">
              <MapPin className="h-3.5 w-3.5 text-[#0071e3]" />
              <span>{classroomEnv.regionLabel}</span>
              {activeMinorityPack && (
                <span className="text-[11px] font-medium text-[#6e6e73]">
                  · +{activeMinorityPack.name}
                </span>
              )}
            </span>

            {/* Scoped Language Segmented Pill */}
            <div
              className="flex items-center rounded-full bg-[#e8e8ed] p-0.5"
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
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'bg-white text-[#1d1d1f] shadow-xs'
                        : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                    }`}
                  >
                    {lang.name}
                  </button>
                );
              })}
            </div>

            {role === 'student' ? (
              <button
                type="button"
                onClick={onToggleBridge}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  bridgeMode
                    ? 'bg-[#0071e3] text-white'
                    : 'bg-white/80 text-[#6e6e73] ring-1 ring-black/[0.07] hover:text-[#1d1d1f]'
                }`}
                title={UI_STRINGS.bridgeLabel[language]}
              >
                <Languages className="h-3.5 w-3.5" />
                <span>
                  {tr('bridgeToggle', language)}:{' '}
                  {bridgeMode ? tr('onLabel', language) : tr('offLabel', language)}
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                {onOpenStudentPortal && (
                  <button
                    type="button"
                    onClick={onOpenStudentPortal}
                    className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3 py-1.5 text-xs font-medium text-[#1d1d1f] ring-1 ring-black/[0.07] transition hover:bg-white"
                  >
                    <span>Student Portal</span>
                    <ExternalLink className="h-3 w-3 text-[#6e6e73]" />
                  </button>
                )}
                {onTeacherSignOut && (
                  <button
                    type="button"
                    onClick={onTeacherSignOut}
                    className="inline-flex items-center gap-1 rounded-full bg-[#1d1d1f] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-black/80"
                  >
                    <LogOut className="h-3 w-3" />
                    <span>Lock Portal</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Navigation Row — Student Workspace Only */}
        {role === 'student' ? (
          <nav
            className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5"
            aria-label="Student Workspace"
          >
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
              {studentNavItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectTab(item.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition sm:text-[13px] ${
                      active
                        ? 'bg-[#1d1d1f] text-white'
                        : 'text-[#6e6e73] hover:bg-black/[0.04] hover:text-[#1d1d1f]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`tabular rounded-full px-1.5 py-0.2 text-[10px] font-semibold ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#0071e3]/10 text-[#0071e3]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <span className="hidden text-xs font-medium text-[#86868b] lg:inline">
              {classroomEnv.teacherName} · {activeStudent.classId.toUpperCase()}
            </span>
          </nav>
        ) : (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5 text-xs text-[#6e6e73]">
            <span>
              <strong className="text-[#1d1d1f]">{classroomEnv.schoolName}</strong> ·{' '}
              {classroomEnv.teacherName} · Classes:{' '}
              <strong className="text-[#1d1d1f]">
                {classroomEnv.assignedClasses.map((c) => c.toUpperCase()).join(', ')}
              </strong>
            </span>
            <span className="font-mono text-[11px] text-[#86868b]">
              /teacher
            </span>
          </div>
        )}
      </div>
    </header>
  );
};
