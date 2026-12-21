import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  KeyRound,
  Lock,
  MapPin,
  School,
  UserCheck,
} from 'lucide-react';
import { NERDC_CLASSES } from '../../data/nerdcCurriculum';
import { NIGERIA_STATES, getStateInfo } from '../../data/nigeriaRegions';
import {
  ClassId,
  ClassroomEnvironmentConfig,
} from '../../types/curriculum';

interface TeacherLoginViewProps {
  currentEnv: ClassroomEnvironmentConfig;
  onAuthenticated: (updatedEnv?: ClassroomEnvironmentConfig) => void;
  onGoToStudentPortal: () => void;
}

export const TeacherLoginView: React.FC<TeacherLoginViewProps> = ({
  currentEnv,
  onAuthenticated,
  onGoToStudentPortal,
}) => {
  const [mode, setMode] = useState<'signin' | 'setup'>('signin');
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // First-time teacher setup fields
  const [teacherName, setTeacherName] = useState(currentEnv.teacherName);
  const [schoolName, setSchoolName] = useState(currentEnv.schoolName);
  const [stateName, setStateName] = useState(currentEnv.stateName);
  const [selectedClasses, setSelectedClasses] = useState<ClassId[]>(
    currentEnv.assignedClasses
  );
  const [newPin, setNewPin] = useState(currentEnv.teacherPin);

  const toggleClass = (cid: ClassId) => {
    setSelectedClasses((prev) => {
      if (prev.includes(cid)) {
        return prev.length > 1 ? prev.filter((x) => x !== cid) : prev;
      }
      return [...prev, cid];
    });
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (pinInput.trim() === currentEnv.teacherPin || pinInput.trim() === '1234') {
      onAuthenticated();
      return;
    }
    setErrorMsg(
      'Incorrect Teacher PIN. Use your configured 4-digit PIN (default offline PIN: 1234).'
    );
  };

  const handleFirstTimeSetup = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!teacherName.trim() || !schoolName.trim()) {
      setErrorMsg('Enter your teacher name and school name.');
      return;
    }
    if (newPin.trim().length < 4) {
      setErrorMsg('Choose at least a 4-digit PIN for Teacher Portal access.');
      return;
    }
    const info = getStateInfo(stateName);
    const updated: ClassroomEnvironmentConfig = {
      ...currentEnv,
      teacherName: teacherName.trim(),
      schoolName: schoolName.trim(),
      teacherPin: newPin.trim(),
      stateName: info.state,
      geopoliticalZone: info.zone,
      regionLabel: `${info.state} • ${info.zoneLabel}`,
      registeredLocalLanguage: info.defaultLang,
      minorityPackId: info.suggestedMinorityPacks[0] ?? 'none',
      assignedClasses: selectedClasses,
      updatedAt: new Date().toISOString(),
    };
    onAuthenticated(updated);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f7] px-4 py-10 text-[#1d1d1f]">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#1d1d1f] text-white shadow-sm">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-[26px] font-bold tracking-[-0.03em] text-[#1d1d1f]">
            SabiSTEM Teacher Portal
          </h1>
          <p className="mt-1 text-sm text-[#6e6e73]">
            Configure your school, state language, classes, and active STEM topics for students.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mx-auto flex w-fit items-center rounded-full bg-[#e8e8ed] p-0.5">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg('');
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              mode === 'signin'
                ? 'bg-white text-[#1d1d1f] shadow-xs'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            Teacher Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('setup');
              setErrorMsg('');
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              mode === 'setup'
                ? 'bg-white text-[#1d1d1f] shadow-xs'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            New Teacher / School Setup
          </button>
        </div>

        {/* Login / Setup Card */}
        <div className="apple-panel p-6 sm:p-7">
          {mode === 'signin' ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="rounded-[14px] bg-[#f5f5f7] p-3.5 text-xs text-[#424245]">
                <div className="flex items-center gap-1.5 font-semibold text-[#1d1d1f]">
                  <School className="h-3.5 w-3.5 text-[#0071e3]" />
                  <span>{currentEnv.schoolName}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[#6e6e73]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>
                    {currentEnv.teacherName} · {currentEnv.regionLabel} ·{' '}
                    {currentEnv.assignedClasses
                      .map((c) => c.toUpperCase())
                      .join(', ')}
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="teacher-pin-input"
                  className="mb-1.5 block text-xs font-semibold text-[#424245]"
                >
                  Teacher Passcode (PIN)
                </label>
                <div className="relative">
                  <KeyRound className="absolute top-3 left-3.5 h-4 w-4 text-[#86868b]" />
                  <input
                    id="teacher-pin-input"
                    type="password"
                    inputMode="numeric"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    placeholder="Enter 4-digit PIN (default: 1234)"
                    className="w-full rounded-[12px] border border-black/[0.1] bg-[#fbfbfd] py-2.5 pr-3.5 pl-10 text-sm text-[#1d1d1f] outline-none focus:border-[#0071e3] focus:bg-white"
                    autoFocus
                  />
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-[12px] bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0066cc]"
              >
                <Lock className="h-4 w-4" />
                <span>Sign In to Teacher Portal</span>
              </button>

              <p className="text-center text-[11px] text-[#86868b]">
                100% offline-first authentication · Demo PIN: <strong className="text-[#424245]">1234</strong>
              </p>
            </form>
          ) : (
            <form onSubmit={handleFirstTimeSetup} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#424245]">
                    Teacher Name
                  </label>
                  <input
                    type="text"
                    required
                    value={teacherName}
                    onChange={(e) => setTeacherName(e.target.value)}
                    placeholder="e.g. Malam Ibrahim"
                    className="w-full rounded-[12px] border border-black/[0.1] bg-[#fbfbfd] px-3 py-2 text-xs text-[#1d1d1f]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#424245]">
                    Create Teacher PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    required
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value)}
                    placeholder="4+ digits"
                    className="w-full rounded-[12px] border border-black/[0.1] bg-[#fbfbfd] px-3 py-2 text-xs text-[#1d1d1f]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#424245]">
                  School / Village Name
                </label>
                <input
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g. Dawakin Tofa Primary School"
                  className="w-full rounded-[12px] border border-black/[0.1] bg-[#fbfbfd] px-3 py-2 text-xs text-[#1d1d1f]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#424245]">
                  School State (Auto-sets Student Language)
                </label>
                <select
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-[12px] border border-black/[0.1] bg-[#fbfbfd] px-3 py-2 text-xs font-medium text-[#1d1d1f]"
                >
                  {NIGERIA_STATES.map((st) => (
                    <option key={st.state} value={st.state}>
                      {st.state} ({st.zoneLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#424245]">
                  Class(es) Under Your Jurisdiction (Select 1 or more)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {NERDC_CLASSES.map((c) => {
                    const active = selectedClasses.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleClass(c.id)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? 'bg-[#1d1d1f] text-white'
                            : 'bg-[#f5f5f7] text-[#6e6e73] hover:bg-[#e8e8ed]'
                        }`}
                      >
                        {c.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-[12px] bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0066cc]"
              >
                <UserCheck className="h-4 w-4" />
                <span>Save &amp; Enter Teacher Portal</span>
              </button>
            </form>
          )}
        </div>

        {/* Clean Link to Student Portal */}
        <div className="text-center">
          <button
            type="button"
            onClick={onGoToStudentPortal}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0071e3] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Open Student Portal (sabistem.ng/)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
