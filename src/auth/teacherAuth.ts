import {
  readMetaEntry,
  wipeProtectedClassroomRecords,
  writeMetaEntry,
} from '../storage/localDb';

export const DEFAULT_PBKDF2_ITERATIONS = 210_000;
export const TEACHER_SESSION_INACTIVITY_MS = 15 * 60 * 1000; // 15 minutes
export const TEACHER_SESSION_MAX_LIFETIME_MS = 2 * 60 * 60 * 1000; // 2 hours
export const RE_ENROLMENT_CONFIRM_PHRASE = 'RESET CLASSROOM';

const TEACHER_AUTH_META_KEY = 'teacherAuth_v1';
const TEACHER_AUTH_STORAGE_KEY = 'sabistem_teacher_auth_v1';
const TEACHER_SESSION_STORAGE_KEY = 'sabistem_teacher_session_v2';
const LEGACY_SESSION_KEY = 'sabistem_teacher_authed_v1';

const RECOVERY_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export interface TeacherCredentialRecord {
  version: 1;
  teacherId: string;
  teacherName: string;
  pinSaltHex: string;
  pinHashHex: string;
  recoverySaltHex: string;
  recoveryHashHex: string;
  iterations: number;
  failedAttempts: number;
  lockoutUntilMs: number;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherSession {
  token: string;
  teacherId: string;
  teacherName: string;
  issuedAtMs: number;
  lastActiveAtMs: number;
  expiresAtMs: number;
}

export interface AuthAttemptResult {
  ok: boolean;
  session?: TeacherSession;
  newRecoveryKeyPlaintext?: string;
  error?: string;
  lockedOut?: boolean;
  retryAfterSeconds?: number;
  failedAttempts?: number;
}

let inMemorySessionMirror: TeacherSession | null = null;

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  if (clean.length % 2 !== 0 || !/^[0-9a-f]+$/.test(clean)) {
    throw new Error('Malformed hex encoding.');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomBytes(length: number): Uint8Array {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return arr;
}

export function constantTimeEqualHex(aHex: string, bHex: string): boolean {
  if (aHex.length !== bHex.length || aHex.length === 0) return false;
  try {
    const a = hexToBytes(aHex);
    const b = hexToBytes(bHex);
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a[i] ^ b[i];
    }
    return diff === 0;
  } catch {
    return false;
  }
}

export async function derivePbkdf2HashHex(
  secret: string,
  saltHex: string,
  iterations = DEFAULT_PBKDF2_ITERATIONS
): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const saltBytes = hexToBytes(saltHex);
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(bits));
}

export function normalizeTeacherId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const DISALLOWED_WEAK_SECRETS = new Set([
  '1234',
  '12345',
  '123456',
  '1234567',
  '12345678',
  '123456789',
  '1234567890',
  '654321',
  '87654321',
  '012345',
  '543210',
  '111222',
  '121212',
  '123123',
  '000000',
  '111111',
  '222222',
  '333333',
  '444444',
  '555555',
  '666666',
  '777777',
  '888888',
  '999999',
  'password',
  'passcode',
  'teacher',
  'teacher1',
  'sabistem',
  'school',
  'nigeria',
  'qwerty',
]);

function isSequentialDigits(s: string): boolean {
  if (!/^\d{6,}$/.test(s)) return false;
  let asc = true;
  let desc = true;
  for (let i = 1; i < s.length; i++) {
    const diff = s.charCodeAt(i) - s.charCodeAt(i - 1);
    if (diff !== 1) asc = false;
    if (diff !== -1) desc = false;
  }
  return asc || desc;
}

export function validateTeacherPasscode(
  passcode: string,
  teacherName?: string,
  schoolName?: string
): { valid: boolean; reason?: string } {
  const trimmed = passcode.trim();
  if (trimmed.length < 6) {
    return {
      valid: false,
      reason: 'Passcode must be at least 6 characters or digits.',
    };
  }
  if (trimmed.length > 64) {
    return {
      valid: false,
      reason: 'Passcode must not exceed 64 characters.',
    };
  }
  const lower = trimmed.toLowerCase();
  if (DISALLOWED_WEAK_SECRETS.has(lower)) {
    return {
      valid: false,
      reason:
        'That passcode is too common or predictable. Choose a unique 6+ digit PIN or passphrase.',
    };
  }
  if (/^(.)\1+$/.test(lower)) {
    return {
      valid: false,
      reason: 'Passcode cannot consist of a single repeated character.',
    };
  }
  if (isSequentialDigits(lower)) {
    return {
      valid: false,
      reason: 'Sequential number patterns (such as 234567) are not permitted.',
    };
  }
  const teacherTokens = (teacherName ?? '')
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 3);
  if (teacherTokens.some((tok) => lower.includes(tok))) {
    return {
      valid: false,
      reason: 'Passcode must not contain your name.',
    };
  }
  const schoolTokens = (schoolName ?? '')
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4 && !['school', 'primary', 'secondary', 'junior'].includes(t));
  if (schoolTokens.some((tok) => lower.includes(tok))) {
    return {
      valid: false,
      reason: 'Passcode must not contain the school name.',
    };
  }
  return { valid: true };
}

export function generateOfflineRecoveryKey(): string {
  const bytes = randomBytes(12);
  let chars = '';
  for (let i = 0; i < bytes.length; i++) {
    chars += RECOVERY_ALPHABET[bytes[i] % RECOVERY_ALPHABET.length];
  }
  return `SABI-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

export function normalizeRecoveryKey(raw: string): string {
  const alnum = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (alnum.startsWith('SABI') && alnum.length === 16) {
    const body = alnum.slice(4);
    return `SABI-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}`;
  }
  return raw.trim().toUpperCase();
}

export function computeLockoutDurationMs(failedAttempts: number): number {
  if (failedAttempts < 3) return 0;
  if (failedAttempts === 3) return 30_000; // 30 seconds
  if (failedAttempts === 4) return 60_000; // 60 seconds
  if (failedAttempts <= 7) return 5 * 60_000; // 5 minutes
  return 15 * 60_000; // 15 minutes
}

export async function loadTeacherCredential(): Promise<TeacherCredentialRecord | null> {
  const metaRec = await readMetaEntry<TeacherCredentialRecord>(
    TEACHER_AUTH_META_KEY,
    TEACHER_AUTH_STORAGE_KEY
  );

  let lsRec: TeacherCredentialRecord | null = null;
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(TEACHER_AUTH_STORAGE_KEY);
      if (raw) lsRec = JSON.parse(raw) as TeacherCredentialRecord;
    }
  } catch {
    lsRec = null;
  }

  const base = metaRec ?? lsRec;
  if (!base || base.version !== 1 || !base.pinHashHex || !base.teacherId) {
    return null;
  }

  // Merge strictly highest failedAttempts / lockoutUntilMs across stores
  const merged: TeacherCredentialRecord = {
    ...base,
    failedAttempts: Math.max(
      base.failedAttempts ?? 0,
      lsRec?.failedAttempts ?? 0
    ),
    lockoutUntilMs: Math.max(
      base.lockoutUntilMs ?? 0,
      lsRec?.lockoutUntilMs ?? 0
    ),
  };
  return merged;
}

export async function isTeacherEnrolled(): Promise<boolean> {
  const rec = await loadTeacherCredential();
  return rec !== null;
}

function createAndPersistSession(
  teacherId: string,
  teacherName: string,
  nowMs = Date.now()
): TeacherSession {
  // Clean up any legacy unauthenticated boolean session key
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
    }
  } catch {
    // ignore
  }

  const session: TeacherSession = {
    token: bytesToHex(randomBytes(16)),
    teacherId,
    teacherName,
    issuedAtMs: nowMs,
    lastActiveAtMs: nowMs,
    expiresAtMs: nowMs + TEACHER_SESSION_MAX_LIFETIME_MS,
  };
  inMemorySessionMirror = session;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(
        TEACHER_SESSION_STORAGE_KEY,
        JSON.stringify(session)
      );
    }
  } catch {
    // In-memory mirror remains active for current page lifetime
  }
  return session;
}

export function getValidTeacherSession(nowMs = Date.now()): TeacherSession | null {
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
    }
  } catch {
    // ignore
  }

  let candidate: TeacherSession | null = null;
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(TEACHER_SESSION_STORAGE_KEY);
      if (raw) candidate = JSON.parse(raw) as TeacherSession;
    }
  } catch {
    candidate = null;
  }

  if (!candidate && inMemorySessionMirror) {
    candidate = inMemorySessionMirror;
  }

  if (
    !candidate ||
    !candidate.token ||
    !candidate.teacherId ||
    typeof candidate.issuedAtMs !== 'number' ||
    typeof candidate.lastActiveAtMs !== 'number' ||
    typeof candidate.expiresAtMs !== 'number'
  ) {
    lockTeacherSession();
    return null;
  }

  const inactiveForMs = nowMs - candidate.lastActiveAtMs;
  if (
    nowMs >= candidate.expiresAtMs ||
    inactiveForMs >= TEACHER_SESSION_INACTIVITY_MS
  ) {
    lockTeacherSession();
    return null;
  }

  return candidate;
}

export function touchTeacherSessionActivity(nowMs = Date.now()): boolean {
  const active = getValidTeacherSession(nowMs);
  if (!active) return false;
  const updated: TeacherSession = {
    ...active,
    lastActiveAtMs: nowMs,
  };
  inMemorySessionMirror = updated;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(
        TEACHER_SESSION_STORAGE_KEY,
        JSON.stringify(updated)
      );
    }
  } catch {
    // ignore
  }
  return true;
}

export function lockTeacherSession(): void {
  inMemorySessionMirror = null;
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(TEACHER_SESSION_STORAGE_KEY);
      sessionStorage.removeItem(LEGACY_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export async function enrollTeacherAccount(params: {
  teacherId: string;
  teacherName: string;
  schoolName?: string;
  passcode: string;
  iterations?: number;
  nowMs?: number;
}): Promise<{
  record: TeacherCredentialRecord;
  recoveryKeyPlaintext: string;
  session: TeacherSession;
}> {
  const existing = await loadTeacherCredential();
  if (existing) {
    throw new Error(
      'A teacher account is already enrolled on this device. Sign in, use your Offline Recovery Key, or complete a Factory Classroom Reset.'
    );
  }

  const cleanId = normalizeTeacherId(params.teacherId);
  if (cleanId.length < 3) {
    throw new Error(
      'Teacher ID must contain at least 3 letters or digits (e.g. malama-zainab).'
    );
  }

  const cleanName = params.teacherName.trim();
  if (cleanName.length < 2) {
    throw new Error('Enter the teacher full name or classroom title.');
  }

  const check = validateTeacherPasscode(
    params.passcode,
    cleanName,
    params.schoolName
  );
  if (!check.valid) {
    throw new Error(check.reason ?? 'Invalid passcode.');
  }

  const iterations = params.iterations ?? DEFAULT_PBKDF2_ITERATIONS;
  const pinSaltHex = bytesToHex(randomBytes(16));
  const pinHashHex = await derivePbkdf2HashHex(
    params.passcode.trim(),
    pinSaltHex,
    iterations
  );

  const recoveryKeyPlaintext = generateOfflineRecoveryKey();
  const recoverySaltHex = bytesToHex(randomBytes(16));
  const recoveryHashHex = await derivePbkdf2HashHex(
    normalizeRecoveryKey(recoveryKeyPlaintext),
    recoverySaltHex,
    iterations
  );

  const nowIso = new Date(params.nowMs ?? Date.now()).toISOString();
  const record: TeacherCredentialRecord = {
    version: 1,
    teacherId: cleanId,
    teacherName: cleanName,
    pinSaltHex,
    pinHashHex,
    recoverySaltHex,
    recoveryHashHex,
    iterations,
    failedAttempts: 0,
    lockoutUntilMs: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await writeMetaEntry(TEACHER_AUTH_META_KEY, TEACHER_AUTH_STORAGE_KEY, record);
  const session = createAndPersistSession(
    cleanId,
    cleanName,
    params.nowMs ?? Date.now()
  );

  return { record, recoveryKeyPlaintext, session };
}

export async function verifyTeacherSignIn(params: {
  teacherId: string;
  passcode: string;
  nowMs?: number;
}): Promise<AuthAttemptResult> {
  const now = params.nowMs ?? Date.now();
  const record = await loadTeacherCredential();
  if (!record) {
    return {
      ok: false,
      error: 'No teacher account is enrolled on this device yet.',
    };
  }

  if (record.lockoutUntilMs > now) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((record.lockoutUntilMs - now) / 1000)
    );
    return {
      ok: false,
      lockedOut: true,
      retryAfterSeconds,
      failedAttempts: record.failedAttempts,
      error: `Too many failed attempts. Try again in ${retryAfterSeconds}s.`,
    };
  }

  const candidateId = normalizeTeacherId(params.teacherId);
  const computedHash = await derivePbkdf2HashHex(
    params.passcode.trim(),
    record.pinSaltHex,
    record.iterations
  );
  const hashMatches = constantTimeEqualHex(computedHash, record.pinHashHex);
  const idMatches = candidateId === record.teacherId;

  if (!hashMatches || !idMatches) {
    lockTeacherSession();
    const failedAttempts = (record.failedAttempts ?? 0) + 1;
    const delayMs = computeLockoutDurationMs(failedAttempts);
    const lockoutUntilMs = delayMs > 0 ? now + delayMs : 0;
    const updated: TeacherCredentialRecord = {
      ...record,
      failedAttempts,
      lockoutUntilMs,
      updatedAt: new Date(now).toISOString(),
    };
    await writeMetaEntry(
      TEACHER_AUTH_META_KEY,
      TEACHER_AUTH_STORAGE_KEY,
      updated
    );
    const retryAfterSeconds =
      delayMs > 0 ? Math.ceil(delayMs / 1000) : undefined;
    return {
      ok: false,
      failedAttempts,
      lockedOut: delayMs > 0,
      retryAfterSeconds,
      error:
        delayMs > 0
          ? `Invalid Teacher ID or Passcode. Portal locked for ${retryAfterSeconds}s after ${failedAttempts} failed attempts.`
          : `Invalid Teacher ID or Passcode (${3 - failedAttempts} attempt(s) remaining before temporary lockout).`,
    };
  }

  const resetRecord: TeacherCredentialRecord = {
    ...record,
    failedAttempts: 0,
    lockoutUntilMs: 0,
    updatedAt: new Date(now).toISOString(),
  };
  await writeMetaEntry(
    TEACHER_AUTH_META_KEY,
    TEACHER_AUTH_STORAGE_KEY,
    resetRecord
  );

  const session = createAndPersistSession(
    record.teacherId,
    record.teacherName,
    now
  );
  return { ok: true, session };
}

export async function resetPasscodeWithRecoveryKey(params: {
  teacherId: string;
  recoveryKey: string;
  newPasscode: string;
  nowMs?: number;
}): Promise<AuthAttemptResult> {
  const now = params.nowMs ?? Date.now();
  const record = await loadTeacherCredential();
  if (!record) {
    return {
      ok: false,
      error: 'No teacher account is enrolled on this device.',
    };
  }

  if (record.lockoutUntilMs > now) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((record.lockoutUntilMs - now) / 1000)
    );
    return {
      ok: false,
      lockedOut: true,
      retryAfterSeconds,
      failedAttempts: record.failedAttempts,
      error: `Portal is temporarily locked. Try again in ${retryAfterSeconds}s.`,
    };
  }

  const strength = validateTeacherPasscode(
    params.newPasscode,
    record.teacherName
  );
  if (!strength.valid) {
    return { ok: false, error: strength.reason };
  }

  const candidateId = normalizeTeacherId(params.teacherId);
  const normKey = normalizeRecoveryKey(params.recoveryKey);
  const computedRecoveryHash = await derivePbkdf2HashHex(
    normKey,
    record.recoverySaltHex,
    record.iterations
  );
  const keyMatches = constantTimeEqualHex(
    computedRecoveryHash,
    record.recoveryHashHex
  );
  const idMatches = candidateId === record.teacherId;

  if (!keyMatches || !idMatches) {
    lockTeacherSession();
    const failedAttempts = (record.failedAttempts ?? 0) + 1;
    const delayMs = computeLockoutDurationMs(failedAttempts);
    const lockoutUntilMs = delayMs > 0 ? now + delayMs : 0;
    const updated: TeacherCredentialRecord = {
      ...record,
      failedAttempts,
      lockoutUntilMs,
      updatedAt: new Date(now).toISOString(),
    };
    await writeMetaEntry(
      TEACHER_AUTH_META_KEY,
      TEACHER_AUTH_STORAGE_KEY,
      updated
    );
    const retryAfterSeconds =
      delayMs > 0 ? Math.ceil(delayMs / 1000) : undefined;
    return {
      ok: false,
      failedAttempts,
      lockedOut: delayMs > 0,
      retryAfterSeconds,
      error:
        delayMs > 0
          ? `Invalid Teacher ID or Recovery Key. Portal locked for ${retryAfterSeconds}s.`
          : 'Invalid Teacher ID or Offline Recovery Key.',
    };
  }

  // Valid recovery: rotate BOTH passcode hash and recovery key hash
  const newPinSaltHex = bytesToHex(randomBytes(16));
  const newPinHashHex = await derivePbkdf2HashHex(
    params.newPasscode.trim(),
    newPinSaltHex,
    record.iterations
  );
  const newRecoveryPlain = generateOfflineRecoveryKey();
  const newRecSaltHex = bytesToHex(randomBytes(16));
  const newRecHashHex = await derivePbkdf2HashHex(
    normalizeRecoveryKey(newRecoveryPlain),
    newRecSaltHex,
    record.iterations
  );

  const rotated: TeacherCredentialRecord = {
    ...record,
    pinSaltHex: newPinSaltHex,
    pinHashHex: newPinHashHex,
    recoverySaltHex: newRecSaltHex,
    recoveryHashHex: newRecHashHex,
    failedAttempts: 0,
    lockoutUntilMs: 0,
    updatedAt: new Date(now).toISOString(),
  };

  await writeMetaEntry(
    TEACHER_AUTH_META_KEY,
    TEACHER_AUTH_STORAGE_KEY,
    rotated
  );
  const session = createAndPersistSession(
    rotated.teacherId,
    rotated.teacherName,
    now
  );

  return {
    ok: true,
    session,
    newRecoveryKeyPlaintext: newRecoveryPlain,
  };
}

export async function performDestructiveReEnrollmentReset(
  confirmationPhrase: string
): Promise<void> {
  if (confirmationPhrase.trim().toUpperCase() !== RE_ENROLMENT_CONFIRM_PHRASE) {
    throw new Error(
      `Type "${RE_ENROLMENT_CONFIRM_PHRASE}" exactly to confirm clearing local classroom records.`
    );
  }
  lockTeacherSession();
  await wipeProtectedClassroomRecords();
}
