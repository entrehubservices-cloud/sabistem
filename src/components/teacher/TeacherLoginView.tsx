import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  KeyRound,
  Lock,
  MapPin,
  RotateCcw,
  School,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { NERDC_CLASSES } from '../../data/nerdcCurriculum';
import { NIGERIA_STATES, getStateInfo } from '../../data/nigeriaRegions';
import {
  RE_ENROLMENT_CONFIRM_PHRASE,
  TeacherCredentialRecord,
  enrollTeacherAccount,
  loadTeacherCredential,
  normalizeTeacherId,
  performDestructiveReEnrollmentReset,
  resetPasscodeWithRecoveryKey,
  verifyTeacherSignIn,
} from '../../auth/teacherAuth';
import {
  ClassId,
  ClassroomEnvironmentConfig,
} from '../../types/curriculum';

interface TeacherLoginViewProps {
  currentEnv: ClassroomEnvironmentConfig;
  onAuthenticated: (updatedEnv?: ClassroomEnvironmentConfig) => void;
  onAfterFactoryReset: () => Promise<void> | void;
  onGoToStudentPortal: () => void;
}

type EnrolledTab = 'signin' | 'recovery' | 'factory-reset';

export const TeacherLoginView: React.FC<TeacherLoginViewProps> = ({
  currentEnv,
  onAuthenticated,
  onAfterFactoryReset,
  onGoToStudentPortal,
}) => {
  const [loadingCred, setLoadingCred] = useState(true);
  const [enrolledCred, setEnrolledCred] =
    useState<TeacherCredentialRecord | null>(null);
  const [tab, setTab] = useState<EnrolledTab>('signin');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  // Sign-In fields
  const [signInId, setSignInId] = useState('');
  const [signInPasscode, setSignInPasscode] = useState('');

  // First-time enrolment fields
  const [teacherName, setTeacherName] = useState(currentEnv.teacherName);
  const [teacherIdInput, setTeacherIdInput] = useState(() =>
    normalizeTeacherId(currentEnv.teacherName || 'teacher-01')
  );
  const [schoolName, setSchoolName] = useState(currentEnv.schoolName);
  const [stateName, setStateName] = useState(currentEnv.stateName);
  const [selectedClasses, setSelectedClasses] = useState<ClassId[]>(
    currentEnv.assignedClasses
  );
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');

  // One-time recovery key display gate (shown once after enrolment or recovery)
  const [issuedRecoveryKey, setIssuedRecoveryKey] = useState<string | null>(
    null
  );
  const [pendingEnvAfterKeyAck, setPendingEnvAfterKeyAck] = useState<
    ClassroomEnvironmentConfig | undefined
  >(undefined);
  const [ackRecoverySaved, setAckRecoverySaved] = useState(false);
  const [copiedRecovery, setCopiedRecovery] = useState(false);

  // Recovery key reset fields
  const [recoveryTeacherId, setRecoveryTeacherId] = useState('');
  const [recoveryKeyInput, setRecoveryKeyInput] = useState('');
  const [recoveryNewPasscode, setRecoveryNewPasscode] = useState('');

  // Factory reset fields
  const [resetConfirmInput, setResetConfirmInput] = useState('');

  const refreshCredentialState = async () => {
    setLoadingCred(true);
    const cred = await loadTeacherCredential();
    setEnrolledCred(cred);
    if (cred) {
      setSignInId(cred.teacherId);
      setRecoveryTeacherId(cred.teacherId);
      const rem =
        cred.lockoutUntilMs > Date.now()
          ? Math.ceil((cred.lockoutUntilMs - Date.now()) / 1000)
          : 0;
      setLockoutSeconds(rem);
    } else {
      setLockoutSeconds(0);
    }
    setLoadingCred(false);
  };

  useEffect(() => {
    void refreshCredentialState();
  }, []);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const toggleClass = (cid: ClassId) => {
    setSelectedClasses((prev) => {
      if (prev.includes(cid)) {
        return prev.length > 1 ? prev.filter((x) => x !== cid) : prev;
      }
      return [...prev, cid];
    });
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || lockoutSeconds > 0) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await verifyTeacherSignIn({
        teacherId: signInId,
        passcode: signInPasscode,
      });
      if (!res.ok) {
        if (res.retryAfterSeconds) {
          setLockoutSeconds(res.retryAfterSeconds);
        }
        setErrorMsg(res.error ?? 'Authentication failed.');
        setSignInPasscode('');
        return;
      }
      setSignInPasscode('');
      onAuthenticated();
    } finally {
      setBusy(false);
    }
  };

  const handleFirstTimeEnrol = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg('');

    if (!teacherName.trim() || !schoolName.trim()) {
      setErrorMsg('Enter your teacher name and school name.');
      return;
    }
    if (newPasscode !== confirmPasscode) {
      setErrorMsg('Passcode and confirmation do not match.');
      return;
    }

    setBusy(true);
    try {
      const enrolled = await enrollTeacherAccount({
        teacherId: teacherIdInput,
        teacherName: teacherName.trim(),
        schoolName: schoolName.trim(),
        passcode: newPasscode,
      });

      const info = getStateInfo(stateName);
      const updatedEnv: ClassroomEnvironmentConfig = {
        ...currentEnv,
        teacherName: teacherName.trim(),
        schoolName: schoolName.trim(),
        stateName: info.state,
        geopoliticalZone: info.zone,
        regionLabel: `${info.state} • ${info.zoneLabel}`,
        registeredLocalLanguage: info.defaultLang,
        minorityPackId: info.suggestedMinorityPacks[0] ?? 'none',
        assignedClasses: selectedClasses,
        updatedAt: new Date().toISOString(),
      };

      setNewPasscode('');
      setConfirmPasscode('');
      setPendingEnvAfterKeyAck(updatedEnv);
      setAckRecoverySaved(false);
      setIssuedRecoveryKey(enrolled.recoveryKeyPlaintext);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Enrolment failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecoveryReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || lockoutSeconds > 0) return;
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await resetPasscodeWithRecoveryKey({
        teacherId: recoveryTeacherId,
        recoveryKey: recoveryKeyInput,
        newPasscode: recoveryNewPasscode,
      });
      if (!res.ok) {
        if (res.retryAfterSeconds) {
          setLockoutSeconds(res.retryAfterSeconds);
        }
        setErrorMsg(res.error ?? 'Recovery reset failed.');
        return;
      }
      setRecoveryKeyInput('');
      setRecoveryNewPasscode('');
      setPendingEnvAfterKeyAck(undefined);
      setAckRecoverySaved(false);
      setIssuedRecoveryKey(res.newRecoveryKeyPlaintext ?? null);
    } finally {
      setBusy(false);
    }
  };

  const handleFactoryReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErrorMsg('');
    setBusy(true);
    try {
      await performDestructiveReEnrollmentReset(resetConfirmInput);
      setResetConfirmInput('');
      await onAfterFactoryReset();
      await refreshCredentialState();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Factory reset failed.');
    } finally {
      setBusy(false);
    }
  };

  const copyRecoveryKey = async () => {
    if (!issuedRecoveryKey) return;
    try {
      await navigator.clipboard.writeText(issuedRecoveryKey);
      setCopiedRecovery(true);
      window.setTimeout(() => setCopiedRecovery(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (issuedRecoveryKey) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f7] px-4 py-10 text-[#1d1d1f]">
        <div className="apple-panel w-full max-w-md space-y-5 p-6 sm:p-7">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#1d1d1f]">
                Save Your Offline Recovery Key
              </h1>
              <p className="text-xs text-[#6e6e73]">
                Shown once only — never stored in plaintext on this device.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2">
            <p className="font-semibold">
              Write this key in your physical school register before continuing:
            </p>
            <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2.5 font-mono text-sm font-bold tracking-wider text-[#1d1d1f]">
              <span>{issuedRecoveryKey}</span>
              <button
                type="button"
                onClick={() => void copyRecoveryKey()}
                className="inline-flex items-center gap-1 rounded-md bg-[#f5f5f7] px-2.5 py-1 font-sans text-xs font-semibold text-[#1d1d1f] hover:bg-[#e8e8ed]"
              >
                {copiedRecovery ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
            <p>
              Because SabiSTEM runs 100% offline with zero central password server, this key is the{' '}
              <strong>only</strong> way to reset a forgotten passcode without wiping local classroom records.
            </p>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-[#1d1d1f]">
            <input
              type="checkbox"
              checked={ackRecoverySaved}
              onChange={(e) => setAckRecoverySaved(e.target.checked)}
              className="mt-0.5 accent-[#0071e3]"
            />
            <span>
              I have written down or securely stored this Offline Recovery Key away from student tablets.
            </span>
          </label>

          <button
            type="button"
            disabled={!ackRecoverySaved}
            onClick={() => {
              const envToApply = pendingEnvAfterKeyAck;
              setIssuedRecoveryKey(null);
              setPendingEnvAfterKeyAck(undefined);
              onAuthenticated(envToApply);
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0066cc] disabled:opacity-40"
          >
            <UserCheck className="h-4 w-4" />
            <span>Continue to Teacher Portal</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f7] px-4 py-10 text-[#1d1d1f]">
      <div className="w-full max-w-md space-y-5">
        {/* Brand Header */}
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#1d1d1f] text-white shadow-sm">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-[26px] font-bold tracking-[-0.03em] text-[#1d1d1f]">
            SabiSTEM Teacher Portal
          </h1>
          <p className="mt-1 text-sm text-[#6e6e73]">
            {enrolledCred
              ? 'Sign in with your enrolled offline Teacher ID and passcode.'
              : 'First-time device enrolment: create your offline teacher account.'}
          </p>
        </div>

        {/* Mode Switcher — Only when an account is already enrolled */}
        {!loadingCred && enrolledCred && (
          <div className="mx-auto flex flex-wrap items-center justify-center gap-1 rounded-full bg-[#e8e8ed] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('signin');
                setErrorMsg('');
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === 'signin'
                  ? 'bg-white text-[#1d1d1f] shadow-xs'
                  : 'text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('recovery');
                setErrorMsg('');
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === 'recovery'
                  ? 'bg-white text-[#1d1d1f] shadow-xs'
                  : 'text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              Recovery Key
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('factory-reset');
                setErrorMsg('');
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === 'factory-reset'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-[#6e6e73] hover:text-[#1d1d1f]'
              }`}
            >
              Re-Enrol Device
            </button>
          </div>
        )}

        <div className="apple-panel p-6 sm:p-7">
          {loadingCred ? (
            <div className="py-8 text-center text-xs font-medium text-[#6e6e73]">
              Checking local teacher credential store...
            </div>
          ) : !enrolledCred ? (
            /* FIRST-TIME TEACHER ENROLMENT */
            <form onSubmit={(e) => void handleFirstTimeEnrol(e)} className="space-y-4">
              <div className="rounded-[12px] bg-[#f5f5f7] p-3 text-xs text-[#424245]">
                <strong>First-Time Teacher Enrolment:</strong> No teacher credential is set on this device yet. Choose a unique Teacher ID and a strong 6+ character passcode (hashed locally via PBKDF2-SHA256).
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="enrol-teacher-name"
                    className="mb-1 block text-xs font-semibold text-[#424245]"
                  >
                    Teacher Name
                  </label>
                  <input
                    id="enrol-teacher-name"
                    type="text"
                    required
                    value={teacherName}
                    onChange={(e) => {
                      setTeacherName(e.target.value);
                      setTeacherIdInput(normalizeTeacherId(e.target.value));
                    }}
                    placeholder="e.g. Malama Zainab"
                    className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 text-xs text-[#1d1d1f]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enrol-teacher-id"
                    className="mb-1 block text-xs font-semibold text-[#424245]"
                  >
                    Teacher Login ID
                  </label>
                  <input
                    id="enrol-teacher-id"
                    type="text"
                    required
                    value={teacherIdInput}
                    onChange={(e) => setTeacherIdInput(e.target.value)}
                    placeholder="e.g. malama-zainab"
                    className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 font-mono text-xs text-[#1d1d1f]"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="enrol-passcode"
                    className="mb-1 block text-xs font-semibold text-[#424245]"
                  >
                    Create Passcode (6+ chars)
                  </label>
                  <input
                    id="enrol-passcode"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder="6+ non-trivial chars/digits"
                    className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 text-xs text-[#1d1d1f]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="enrol-confirm-passcode"
                    className="mb-1 block text-xs font-semibold text-[#424245]"
                  >
                    Confirm Passcode
                  </label>
                  <input
                    id="enrol-confirm-passcode"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 text-xs text-[#1d1d1f]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="enrol-school-name"
                  className="mb-1 block text-xs font-semibold text-[#424245]"
                >
                  School / Community Name
                </label>
                <input
                  id="enrol-school-name"
                  type="text"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                  placeholder="e.g. Kura Village Primary School"
                  className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 text-xs text-[#1d1d1f]"
                />
              </div>

              <div>
                <label
                  htmlFor="enrol-state-select"
                  className="mb-1 block text-xs font-semibold text-[#424245]"
                >
                  School State (Auto-sets Student Language)
                </label>
                <select
                  id="enrol-state-select"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 text-xs font-medium text-[#1d1d1f]"
                >
                  {NIGERIA_STATES.map((st) => (
                    <option key={st.state} value={st.state}>
                      {st.state} ({st.zoneLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#424245]">
                  Class(es) Under Your Jurisdiction
                </span>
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
                disabled={busy}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0066cc] disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                <span>
                  {busy
                    ? 'Hashing Credentials...'
                    : 'Enrol Teacher & Generate Recovery Key'}
                </span>
              </button>
            </form>
          ) : tab === 'signin' ? (
            /* ENROLLED SIGN-IN */
            <form onSubmit={(e) => void handleSignIn(e)} className="space-y-4">
              <div className="rounded-[14px] bg-[#f5f5f7] p-3.5 text-xs text-[#424245]">
                <div className="flex items-center gap-1.5 font-semibold text-[#1d1d1f]">
                  <School className="h-3.5 w-3.5 text-[#0071e3]" />
                  <span>{currentEnv.schoolName}</span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[#6e6e73]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>
                    {currentEnv.regionLabel} ·{' '}
                    {currentEnv.assignedClasses
                      .map((c) => c.toUpperCase())
                      .join(', ')}
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="teacher-id-input"
                  className="mb-1.5 block text-xs font-semibold text-[#424245]"
                >
                  Teacher Login ID
                </label>
                <input
                  id="teacher-id-input"
                  type="text"
                  required
                  autoComplete="username"
                  value={signInId}
                  onChange={(e) => setSignInId(e.target.value)}
                  className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3.5 py-2.5 font-mono text-sm text-[#1d1d1f] outline-none focus:border-[#0071e3] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="teacher-pin-input"
                  className="mb-1.5 block text-xs font-semibold text-[#424245]"
                >
                  Teacher Passcode
                </label>
                <div className="relative">
                  <KeyRound className="absolute top-3 left-3.5 h-4 w-4 text-[#86868b]" />
                  <input
                    id="teacher-pin-input"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={signInPasscode}
                    onChange={(e) => setSignInPasscode(e.target.value)}
                    placeholder="Enter your 6+ character passcode"
                    className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] py-2.5 pr-3.5 pl-10 text-sm text-[#1d1d1f] outline-none focus:border-[#0071e3] focus:bg-white"
                    autoFocus
                  />
                </div>
              </div>

              {lockoutSeconds > 0 && (
                <div className="flex items-center gap-2 rounded-[12px] border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    Temporary rate-limit active. Retry available in{' '}
                    <strong>{lockoutSeconds}s</strong>.
                  </span>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-[12px] bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || lockoutSeconds > 0}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0066cc] disabled:opacity-45"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {busy
                    ? 'Verifying PBKDF2 Hash...'
                    : lockoutSeconds > 0
                      ? `Locked (${lockoutSeconds}s)`
                      : 'Unlock Teacher Portal'}
                </span>
              </button>
            </form>
          ) : tab === 'recovery' ? (
            /* RECOVERY KEY PASSCODE RESET */
            <form
              onSubmit={(e) => void handleRecoveryReset(e)}
              className="space-y-4"
            >
              <div className="rounded-[12px] bg-[#f5f5f7] p-3 text-xs text-[#424245]">
                Enter your enrolled <strong>Teacher Login ID</strong> and the{' '}
                <strong>Offline Recovery Key</strong> (`SABI-XXXX-XXXX-XXXX`) written down during enrolment.
              </div>

              <div>
                <label
                  htmlFor="rec-teacher-id"
                  className="mb-1 block text-xs font-semibold text-[#424245]"
                >
                  Teacher Login ID
                </label>
                <input
                  id="rec-teacher-id"
                  type="text"
                  required
                  value={recoveryTeacherId}
                  onChange={(e) => setRecoveryTeacherId(e.target.value)}
                  className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 font-mono text-xs text-[#1d1d1f]"
                />
              </div>

              <div>
                <label
                  htmlFor="rec-key-input"
                  className="mb-1 block text-xs font-semibold text-[#424245]"
                >
                  Offline Recovery Key
                </label>
                <input
                  id="rec-key-input"
                  type="text"
                  required
                  value={recoveryKeyInput}
                  onChange={(e) => setRecoveryKeyInput(e.target.value)}
                  placeholder="SABI-XXXX-XXXX-XXXX"
                  className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 font-mono text-xs uppercase text-[#1d1d1f]"
                />
              </div>

              <div>
                <label
                  htmlFor="rec-new-passcode"
                  className="mb-1 block text-xs font-semibold text-[#424245]"
                >
                  New Passcode (6+ chars)
                </label>
                <input
                  id="rec-new-passcode"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={recoveryNewPasscode}
                  onChange={(e) => setRecoveryNewPasscode(e.target.value)}
                  placeholder="Choose a new strong passcode"
                  className="w-full rounded-[12px] border border-black/[0.12] bg-[#fbfbfd] px-3 py-2 text-xs text-[#1d1d1f]"
                />
              </div>

              {errorMsg && (
                <div className="rounded-[12px] bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || lockoutSeconds > 0}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0066cc] disabled:opacity-45"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {busy ? 'Verifying Recovery Key...' : 'Reset Passcode & Rotate Key'}
                </span>
              </button>
            </form>
          ) : (
            /* DESTRUCTIVE FACTORY CLASSROOM RESET */
            <form
              onSubmit={(e) => void handleFactoryReset(e)}
              className="space-y-4"
            >
              <div className="rounded-[12px] border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-950 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold">
                  <ShieldAlert className="h-4 w-4 text-rose-700" />
                  <span>Destructive Re-Enrolment Protection</span>
                </div>
                <p>
                  To prevent unauthorized access to existing classroom analytics or assignments, re-enrolling without your Offline Recovery Key{' '}
                  <strong>permanently erases all local teacher credentials, custom lessons, homework submissions, and learner profiles</strong> on this device.
                </p>
              </div>

              <div>
                <label
                  htmlFor="factory-reset-input"
                  className="mb-1 block text-xs font-semibold text-[#424245]"
                >
                  Type <code className="font-bold text-rose-700">{RE_ENROLMENT_CONFIRM_PHRASE}</code> to confirm wipe:
                </label>
                <input
                  id="factory-reset-input"
                  type="text"
                  required
                  value={resetConfirmInput}
                  onChange={(e) => setResetConfirmInput(e.target.value)}
                  placeholder={RE_ENROLMENT_CONFIRM_PHRASE}
                  className="w-full rounded-[12px] border border-rose-300 bg-white px-3 py-2 font-mono text-xs uppercase text-[#1d1d1f]"
                />
              </div>

              {errorMsg && (
                <div className="rounded-[12px] bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={
                  busy ||
                  resetConfirmInput.trim().toUpperCase() !==
                    RE_ENROLMENT_CONFIRM_PHRASE
                }
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                <span>Wipe Local Records &amp; Re-Enrol Device</span>
              </button>
            </form>
          )}
        </div>

        {/* Honest Shared-Device Local Security Disclosure */}
        <div className="rounded-[14px] border border-black/[0.07] bg-white/80 px-4 py-3 text-[11px] leading-relaxed text-[#6e6e73]">
          <strong className="text-[#1d1d1f]">Shared-Device Security Notice:</strong>{' '}
          Teacher credentials use local PBKDF2-SHA256 hashing (210,000 iterations), retry lockouts, and 15-minute auto-lock to protect classroom administration offline. Local browser authentication does not replace OS device locks against someone with physical developer-tool access—use pseudonymous learner codes only (zero real PII).
        </div>

        {/* Back to Student Workspace */}
        <div className="text-center">
          <button
            type="button"
            onClick={onGoToStudentPortal}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6e6e73] transition hover:text-[#1d1d1f]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Go to Student Learning Workspace (/)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
