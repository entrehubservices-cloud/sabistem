import React from 'react';
import {
  BookOpen,
  Lock,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import {
  AppRole,
  LanguageCode,
  RegionalLanguageCode,
} from '../types/curriculum';

export interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  badge?: number;
}

interface AppShellProps {
  role: AppRole;
  subtitle: string;
  navItems: NavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  isOnline: boolean;
  language: LanguageCode;
  registeredLocalLanguage: RegionalLanguageCode;
  onChangeLanguage?: (lang: LanguageCode) => void;
  onLockTeacherPortal?: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  role,
  subtitle,
  navItems,
  activeNavId,
  onSelectNav,
  isOnline,
  language,
  registeredLocalLanguage,
  onChangeLanguage,
  onLockTeacherPortal,
  children,
}) => {
  const studentLangOptions = [
    LANGUAGES[registeredLocalLanguage],
    LANGUAGES.en,
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop / Tablet Sidebar (>= 768px) */}
      <aside
        aria-label={role === 'teacher' ? 'Teacher navigation' : 'Student navigation'}
        className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-[#E2E8F0] bg-white md:flex"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] px-4 py-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F766E] text-white">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-bold tracking-tight text-[#0F172A]">
              SabiSTEM
            </div>
            <div className="truncate text-xs font-medium text-[#475569]">
              {subtitle}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Primary sections">
          {navItems.map((item) => {
            const active = item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-[#F0FDFA] text-[#0F766E] ring-1 ring-[#0F766E]/25'
                    : 'text-[#334155] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="tabular rounded-full bg-[#0F766E] px-2 py-0.5 text-xs font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[#E2E8F0] p-4">
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${
              isOnline
                ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
            }`}
            role="status"
            aria-live="polite"
          >
            {isOnline ? (
              <Wifi className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isOnline ? 'Ready Offline (Saved)' : 'Offline Mode Active'}</span>
          </div>

          {role === 'teacher' && onLockTeacherPortal && (
            <button
              type="button"
              onClick={onLockTeacherPortal}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              <span>Lock Teacher Portal</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col md:pl-60">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-2 border-b border-[#E2E8F0] bg-white px-4">
          <div className="flex min-w-0 items-center gap-2 md:hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F766E] text-white">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#0F172A]">
                SabiSTEM
              </div>
              <div className="truncate text-[11px] font-medium text-[#475569]">
                {subtitle}
              </div>
            </div>
          </div>

          <div className="hidden text-sm font-semibold text-[#475569] md:block">
            {navItems.find((i) => i.id === activeNavId)?.label ?? 'SabiSTEM'}
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile compact offline indicator */}
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold md:hidden ${
                isOnline
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
              }`}
              role="status"
            >
              {isOnline ? (
                <Wifi className="h-3 w-3" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{isOnline ? 'Offline Ready' : 'Offline'}</span>
            </span>

            {/* Student scoped 2-language toggle (Local <-> English) */}
            {role === 'student' && onChangeLanguage && (
              <div
                className="flex items-center rounded-lg border border-[#CBD5E1] bg-[#F1F5F9] p-0.5"
                role="group"
                aria-label="Choose learning language"
              >
                {studentLangOptions.map((opt) => {
                  const selected = language === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => onChangeLanguage(opt.code)}
                      aria-pressed={selected}
                      className={`min-h-[36px] rounded-md px-2.5 text-xs font-semibold transition-colors ${
                        selected
                          ? 'bg-white text-[#0F172A] shadow-2xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {opt.name}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Mobile Teacher Lock Button */}
            {role === 'teacher' && onLockTeacherPortal && (
              <button
                type="button"
                onClick={onLockTeacherPortal}
                aria-label="Lock Teacher Portal"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9] md:hidden"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Lock</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Content */}
        <main
          id="main-content"
          className="mx-auto w-full max-w-4xl flex-1 px-4 py-5 pb-24 md:px-6 md:py-6 md:pb-8"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E2E8F0] bg-white md:hidden"
      >
        <div
          className="grid h-16"
          style={{
            gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))`,
          }}
        >
          {navItems.map((item) => {
            const active = item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors ${
                  active ? 'text-[#0F766E]' : 'text-[#475569]'
                }`}
              >
                {active && (
                  <span
                    className="absolute inset-x-3 top-0 h-0.5 rounded-full bg-[#0F766E]"
                    aria-hidden="true"
                  />
                )}
                <span aria-hidden="true">{item.icon}</span>
                <span className="truncate max-w-full">
                  {item.shortLabel ?? item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
