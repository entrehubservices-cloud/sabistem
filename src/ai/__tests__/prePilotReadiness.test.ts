import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { translateStemOfflineInstant } from '../instantTranslator';
import { scoreOralReading } from '../orfEngine';
import {
  buildTranscriptFromWordMarks,
  createVerifiedLocalSpeechRecognizer,
  inspectLocalSpeechRecognition,
  queryMicrophonePermission,
  sanitizeOrfAttemptForStorage,
  selectVerifiedLocalVoice,
  VoiceLike,
} from '../speechPrivacy';
import {
  TEACHER_SESSION_INACTIVITY_MS,
  TEACHER_SESSION_MAX_LIFETIME_MS,
  computeLockoutDurationMs,
  enrollTeacherAccount,
  getValidTeacherSession,
  isTeacherEnrolled,
  lockTeacherSession,
  performDestructiveReEnrollmentReset,
  resetPasscodeWithRecoveryKey,
  touchTeacherSessionActivity,
  validateTeacherPasscode,
  verifyTeacherSignIn,
} from '../../auth/teacherAuth';
import {
  DEFAULT_CLASSROOM_ENV,
  SEED_ASSIGNMENTS,
  SEED_CUSTOM_LESSONS,
  getStorageHealth,
  loadClassroomEnvironment,
  loadProfiles,
  normalizeStudentProfile,
  sanitizeClassroomEnvironment,
  saveAssignment,
  saveProfile,
  wipeProtectedClassroomRecords,
} from '../../storage/localDb';
import {
  decodeCompletionReceipt,
  decodeOfflinePack,
  encodeCompletionReceipt,
  encodeOfflinePack,
} from '../../sync/offlinePackCodec';
import { OrfAttempt } from '../../types/curriculum';

const REPO_ROOT = path.resolve(__dirname, '../../..');

function collectSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const e of entries) {
    if (e.name === '__tests__' || e.name === 'node_modules' || e.name === 'dist') {
      continue;
    }
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css|html|json)$/.test(e.name)) {
      files.push(full);
    }
  }
  return files;
}

// Lightweight Web Storage mock for Node Vitest environment
class MemoryWebStorage implements Storage {
  private map = new Map<string, string>();
  public throwOnSet = false;

  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.has(key) ? (this.map.get(key) ?? null) : null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    if (this.throwOnSet) {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      throw err;
    }
    this.map.set(key, String(value));
  }
}

describe('1. AI Model & Third-Party Licensing Boundaries', () => {
  it('eliminates NLLB-200 (CC-BY-NC-4.0), @huggingface/transformers, and external CDN/Hub URLs from app code', () => {
    const pkgJson = fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8');
    expect(pkgJson).not.toContain('@huggingface/transformers');
    expect(pkgJson).not.toContain('nllb');

    const srcFiles = [
      ...collectSourceFiles(path.join(REPO_ROOT, 'src')),
      path.join(REPO_ROOT, 'index.html'),
      path.join(REPO_ROOT, 'vite.config.ts'),
    ];

    for (const file of srcFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text).not.toMatch(/nllb-200/i);
      expect(text).not.toMatch(/Xenova\//i);
      expect(text).not.toMatch(/huggingface\.co/i);
      expect(text).not.toMatch(/fonts\.googleapis\.com/i);
      expect(text).not.toMatch(/@huggingface\/transformers/i);
    }
  });

  it('ships complete THIRD_PARTY_LICENSES.md, MIT LICENSE, and CC-BY-4.0 DATA_LICENSE.md', () => {
    const thirdParty = fs.readFileSync(
      path.join(REPO_ROOT, 'THIRD_PARTY_LICENSES.md'),
      'utf8'
    );
    expect(thirdParty).toContain('CC-BY-NC-4.0');
    expect(thirdParty).toContain('REMOVED');
    expect(thirdParty).toContain('MIT');
    expect(thirdParty).toContain('CC-BY-4.0');
    expect(fs.existsSync(path.join(REPO_ROOT, 'LICENSE'))).toBe(true);
    expect(fs.existsSync(path.join(REPO_ROOT, 'DATA_LICENSE.md'))).toBe(true);
  });

  it('strengthens local phrase & glossary translation across EN, HA, YO, IG, PCM and minority packs', () => {
    const multiSentence = translateStemOfflineInstant(
      'Ten ones make one bundle of ten in place value. Two quarters equal one half, which is fifty percent.',
      'en',
      'yo'
    );
    expect(multiSentence.method).toBe('sentence-match');
    expect(multiSentence.coverageRatio).toBe(1);
    expect(multiSentence.translatedText).toContain('ìdì mẹ́wàá');

    // Unicode & diacritic-tolerant Yorùbá -> English phrase translation
    const yoToEn = translateStemOfflineInstant('omi mimo ati oorun', 'yo', 'en');
    expect(yoToEn.translatedText.toLowerCase()).toContain('clean water');

    // Community Minority Pack (Urhobo) concept attachment
    const withUrhobo = translateStemOfflineInstant(
      'clean water and solar energy',
      'en',
      'pcm',
      { minorityPackId: 'urhobo' }
    );
    expect(
      withUrhobo.matchedTerms.some((m) => m.minorityLanguageName === 'Urhobo')
    ).toBe(true);
  });
});

describe('2. Child Speech Data Privacy & Offline Reading Fallbacks', () => {
  it('blocks legacy cloud-backed SpeechRecognition when local processing is unverified', async () => {
    // Missing SpeechRecognition altogether
    const noneRes = await inspectLocalSpeechRecognition('en-NG', {});
    expect(noneRes.allowed).toBe(false);
    expect(noneRes.reason).toBe('no-speech-api');

    // Standard browser webkitSpeechRecognition WITHOUT .available({ processLocally: true })
    class CloudWebkitSpeechMock {
      lang = '';
      continuous = false;
      interimResults = false;
      onresult = null;
      onerror = null;
      onend = null;
      start() {}
      stop() {}
    }
    const cloudRes = await inspectLocalSpeechRecognition('en-NG', {
      webkitSpeechRecognition: CloudWebkitSpeechMock,
    });
    expect(cloudRes.allowed).toBe(false);
    expect(cloudRes.verifiedLocal).toBe(false);
    expect(cloudRes.reason).toBe('unverified-cloud-engine-blocked');
    await expect(
      createVerifiedLocalSpeechRecognizer('en-NG', {
        webkitSpeechRecognition: CloudWebkitSpeechMock,
      })
    ).rejects.toThrow(/Cloud speech recognition is disabled/i);
  });

  it('enables SpeechRecognition ONLY when available({ processLocally: true }) === "available"', async () => {
    class VerifiedLocalSpeechMock {
      static async available(opts: { langs: string[]; processLocally: boolean }) {
        return opts.processLocally && opts.langs.includes('en-NG')
          ? ('available' as const)
          : ('unavailable' as const);
      }
      lang = '';
      continuous = false;
      interimResults = false;
      processLocally = false;
      onresult = null;
      onerror = null;
      onend = null;
      start() {}
      stop() {}
    }

    const okRes = await inspectLocalSpeechRecognition('en-NG', {
      SpeechRecognition: VerifiedLocalSpeechMock,
    });
    expect(okRes.allowed).toBe(true);
    expect(okRes.verifiedLocal).toBe(true);

    const instance = await createVerifiedLocalSpeechRecognizer('en-NG', {
      SpeechRecognition: VerifiedLocalSpeechMock,
    });
    expect(instance.processLocally).toBe(true);

    const missingPack = await inspectLocalSpeechRecognition('ha-NG', {
      SpeechRecognition: VerifiedLocalSpeechMock,
    });
    expect(missingPack.allowed).toBe(false);
    expect(missingPack.reason).toBe('local-language-pack-unavailable');
  });

  it('selects ONLY verified localService === true TTS voices and never substitutes English for Hausa/Yorùbá/Igbo', () => {
    const mockVoices: VoiceLike[] = [
      { name: 'Google US English (Cloud)', lang: 'en-US', localService: false },
      { name: 'Google Hausa (Cloud)', lang: 'ha-NG', localService: false },
      { name: 'Device English Nigeria', lang: 'en-NG', localService: true },
    ];

    const enVoice = selectVerifiedLocalVoice(mockVoices, 'en');
    expect(enVoice?.name).toBe('Device English Nigeria');
    expect(enVoice?.localService).toBe(true);

    // Must return null for Hausa when only a cloud Hausa voice and local English voice exist
    const haVoice = selectVerifiedLocalVoice(mockVoices, 'ha');
    expect(haVoice).toBeNull();
  });

  it('handles microphone permission denial and offline Teacher-Assisted Word Check + data minimisation', async () => {
    const denied = await queryMicrophonePermission({
      permissions: {
        query: async () => ({ state: 'denied' }),
      },
    });
    expect(denied).toBe('denied');

    const passageWords = ['Bright', 'Kano', 'sunlight', 'powers', 'the', 'pump'];
    const transcript = buildTranscriptFromWordMarks(passageWords, [
      'correct',
      'correct',
      'substituted',
      'correct',
      'omitted',
      'correct',
    ]);
    const scored = scoreOralReading(
      passageWords.join(' '),
      transcript,
      12,
      50,
      'en'
    );
    expect(scored.correctWords).toBe(4);
    expect(scored.substitutedWords).toBe(1);
    expect(scored.omittedWords).toBe(1);

    // Verify extraneous recording/transcript fields are stripped before persistence
    const dirtyAttempt = {
      id: 'orf-1',
      studentId: 'learner-1',
      lessonId: 'p4-sci-matter',
      classId: 'p4',
      language: 'en',
      wcpm: 48,
      accuracyPercent: 88,
      fluencyBand: 'Fluent',
      durationSeconds: 20,
      correctWords: 16,
      totalWords: 18,
      createdAt: '2026-12-31T10:00:00.000Z',
      rawAudioBlob: 'SHOULD_BE_STRIPPED',
      rawTranscript: 'SHOULD_BE_STRIPPED',
    } as unknown as OrfAttempt;

    const sanitized = sanitizeOrfAttemptForStorage(dirtyAttempt) as unknown as Record<
      string,
      unknown
    >;
    expect(sanitized.rawAudioBlob).toBeUndefined();
    expect(sanitized.rawTranscript).toBeUndefined();
    expect(sanitized.wcpm).toBe(48);
  });
});

describe('3. Teacher Authentication, Rate Limiting, Session Auto-Lock & Route Guards', () => {
  let mockLocal: MemoryWebStorage;
  let mockSession: MemoryWebStorage;

  beforeEach(async () => {
    mockLocal = new MemoryWebStorage();
    mockSession = new MemoryWebStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: mockLocal,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: mockSession,
      configurable: true,
      writable: true,
    });
    await wipeProtectedClassroomRecords();
    lockTeacherSession();
  });

  it('removes hardcoded 1234 PIN from environment & SABI-PACK exports and rejects weak passcodes', () => {
    expect('teacherPin' in DEFAULT_CLASSROOM_ENV).toBe(false);
    expect(validateTeacherPasscode('1234').valid).toBe(false);
    expect(validateTeacherPasscode('123456').valid).toBe(false);
    expect(validateTeacherPasscode('234567').valid).toBe(false);
    expect(validateTeacherPasscode('777777').valid).toBe(false);
    expect(validateTeacherPasscode('zainab2026', 'Malama Zainab').valid).toBe(
      false
    );
    expect(validateTeacherPasscode('K9#mP4!vR2', 'Malama Zainab').valid).toBe(
      true
    );

    // Ensure legacy SABI-PACK JSON containing teacherPin is stripped on encode & decode
    const legacyEnv = {
      ...DEFAULT_CLASSROOM_ENV,
      teacherPin: '1234',
    } as unknown as typeof DEFAULT_CLASSROOM_ENV;
    expect('teacherPin' in sanitizeClassroomEnvironment(legacyEnv as never)).toBe(
      false
    );

    const encoded = encodeOfflinePack({
      version: 1,
      kind: 'SABI-PACK',
      exportedAt: '2026-12-31T10:00:00.000Z',
      schoolLocation: 'Kano',
      environment: legacyEnv,
      customLessons: SEED_CUSTOM_LESSONS,
      assignments: SEED_ASSIGNMENTS,
    });
    const decoded = decodeOfflinePack(encoded);
    expect(
      decoded.environment && 'teacherPin' in (decoded.environment as never)
    ).toBe(false);
  });

  it('enrols teacher with PBKDF2-SHA256, blocks duplicate overwrite, enforces lockout, and expires idle sessions', async () => {
    const t0 = 1_700_000_000_000;
    const enrolled = await enrollTeacherAccount({
      teacherId: 'Malama.Zainab',
      teacherName: 'Malama Zainab',
      schoolName: 'Kura Primary',
      passcode: '849207',
      iterations: 5_000,
      nowMs: t0,
    });

    expect(enrolled.record.teacherId).toBe('malama.zainab');
    expect(enrolled.record.pinHashHex).not.toContain('849207');
    expect(enrolled.record.pinHashHex.length).toBe(64);
    expect(enrolled.recoveryKeyPlaintext).toMatch(
      /^SABI-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/
    );
    expect(await isTeacherEnrolled()).toBe(true);

    // Block unauthenticated second enrolment attempt
    await expect(
      enrollTeacherAccount({
        teacherId: 'intruder',
        teacherName: 'Intruder',
        passcode: '908172',
        iterations: 5_000,
      })
    ).rejects.toThrow(/already enrolled/i);

    // Session validity & 15-minute inactivity auto-lock
    expect(getValidTeacherSession(t0 + 60_000)).not.toBeNull();
    expect(
      getValidTeacherSession(t0 + TEACHER_SESSION_INACTIVITY_MS + 1000)
    ).toBeNull();

    // Sign in again and test max 2-hour session expiry even with activity touches
    const okLogin = await verifyTeacherSignIn({
      teacherId: 'malama.zainab',
      passcode: '849207',
      nowMs: t0,
    });
    expect(okLogin.ok).toBe(true);
    expect(touchTeacherSessionActivity(t0 + 10 * 60_000)).toBe(true);
    expect(
      getValidTeacherSession(t0 + TEACHER_SESSION_MAX_LIFETIME_MS + 1)
    ).toBeNull();

    // Test progressive rate limiting & lockout (3 wrong attempts -> 30s lockout)
    expect(computeLockoutDurationMs(2)).toBe(0);
    expect(computeLockoutDurationMs(3)).toBe(30_000);
    expect(computeLockoutDurationMs(5)).toBe(300_000);
    expect(computeLockoutDurationMs(8)).toBe(900_000);

    await verifyTeacherSignIn({
      teacherId: 'malama.zainab',
      passcode: '1234',
      nowMs: t0,
    });
    await verifyTeacherSignIn({
      teacherId: 'malama.zainab',
      passcode: '000000',
      nowMs: t0 + 100,
    });
    const thirdFail = await verifyTeacherSignIn({
      teacherId: 'malama.zainab',
      passcode: '999999',
      nowMs: t0 + 200,
    });
    expect(thirdFail.ok).toBe(false);
    expect(thirdFail.lockedOut).toBe(true);
    expect(thirdFail.retryAfterSeconds).toBe(30);

    // Even the CORRECT passcode must be rejected during active lockout window
    const blockedDuringLockout = await verifyTeacherSignIn({
      teacherId: 'malama.zainab',
      passcode: '849207',
      nowMs: t0 + 5_000,
    });
    expect(blockedDuringLockout.ok).toBe(false);
    expect(blockedDuringLockout.lockedOut).toBe(true);

    // After 31s lockout expires, valid passcode succeeds and resets lockout counter
    const afterLockout = await verifyTeacherSignIn({
      teacherId: 'malama.zainab',
      passcode: '849207',
      nowMs: t0 + 31_000,
    });
    expect(afterLockout.ok).toBe(true);
  });

  it('supports Offline Recovery Key rotation and wipes protected records on destructive factory reset', async () => {
    const enrolled = await enrollTeacherAccount({
      teacherId: 'malam-ibrahim',
      teacherName: 'Malam Ibrahim',
      passcode: '739184',
      iterations: 5_000,
    });

    // Save custom teacher assignment record
    await saveAssignment({
      ...SEED_ASSIGNMENTS[0],
      id: 'assign-protected-99',
    });

    // Wrong recovery key fails
    const badRec = await resetPasscodeWithRecoveryKey({
      teacherId: 'malam-ibrahim',
      recoveryKey: 'SABI-AAAA-BBBB-CCCC',
      newPasscode: '582941',
    });
    expect(badRec.ok).toBe(false);

    // Valid recovery key rotates passcode AND invalidates old recovery key
    const goodRec = await resetPasscodeWithRecoveryKey({
      teacherId: 'malam-ibrahim',
      recoveryKey: enrolled.recoveryKeyPlaintext,
      newPasscode: '582941',
    });
    expect(goodRec.ok).toBe(true);
    expect(goodRec.newRecoveryKeyPlaintext).toBeDefined();
    expect(goodRec.newRecoveryKeyPlaintext).not.toBe(
      enrolled.recoveryKeyPlaintext
    );

    const replayOldKey = await resetPasscodeWithRecoveryKey({
      teacherId: 'malam-ibrahim',
      recoveryKey: enrolled.recoveryKeyPlaintext,
      newPasscode: '619482',
    });
    expect(replayOldKey.ok).toBe(false);

    // Destructive factory reset requires exact phrase and wipes teacher credentials & records
    await expect(
      performDestructiveReEnrollmentReset('wrong phrase')
    ).rejects.toThrow();

    await performDestructiveReEnrollmentReset('RESET CLASSROOM');
    expect(await isTeacherEnrolled()).toBe(false);
    expect(getValidTeacherSession()).toBeNull();
  });
});

describe('4. Offline Storage Resilience, Quota Fallback & SABI-PACK / SABI-DONE Roundtrip', () => {
  it('recovers gracefully from corrupted localStorage JSON and QuotaExceededError using emergency memory fallback', async () => {
    const quotaStorage = new MemoryWebStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      value: quotaStorage,
      configurable: true,
      writable: true,
    });

    // Inject corrupted JSON
    quotaStorage.setItem('sabistem_profiles_v1', '{corrupted-json');
    quotaStorage.setItem('sabistem_classroom_env_v1', 'not-valid-json');

    const loaded = await loadProfiles();
    expect(loaded.profiles.length).toBeGreaterThan(0);
    const env = await loadClassroomEnvironment();
    expect(env.assignedClasses.length).toBeGreaterThan(0);

    // Simulate low-storage QuotaExceededError on writes
    quotaStorage.throwOnSet = true;
    const updatedLearner = {
      ...loaded.profiles[0],
      preferredLanguage: 'en' as const,
    };
    await expect(saveProfile(updatedLearner)).resolves.toBeUndefined();

    const health = await getStorageHealth();
    expect(health.usingMemoryFallback).toBe(true);
    expect(health.lowStorageWarning).toBe(true);

    // Ensure invalid/stale enum values in persisted profiles or environment normalize safely
    const normalized = normalizeStudentProfile({
      id: 'learner-corrupt',
      registeredLocalLanguage: 'unknown-lang' as never,
      preferredLanguage: 'fr' as never,
      classId: 'grade99' as never,
      stateName: 'Kano',
    });
    expect(normalized.registeredLocalLanguage).toBe('ha');
    expect(normalized.preferredLanguage).toBe('ha');
    expect(normalized.classId).toBe('p4');
  });

  it('completes full offline SABI-PACK assignment -> SABI-DONE completion receipt roundtrip', () => {
    const packStr = encodeOfflinePack({
      version: 1,
      kind: 'SABI-PACK',
      exportedAt: '2026-12-31T10:00:00.000Z',
      schoolLocation: 'Kura Village Primary School, Kano',
      environment: DEFAULT_CLASSROOM_ENV,
      customLessons: SEED_CUSTOM_LESSONS,
      assignments: SEED_ASSIGNMENTS,
    });
    const pack = decodeOfflinePack(packStr);
    expect(pack.assignments.length).toBe(SEED_ASSIGNMENTS.length);

    const receiptStr = encodeCompletionReceipt({
      version: 1,
      kind: 'SABI-DONE',
      exportedAt: '2026-12-31T11:00:00.000Z',
      submission: {
        id: 'sub-offline-01',
        assignmentId: pack.assignments[0].id,
        studentId: 'learner-kano-01',
        studentAlias: 'Learner-KN-01',
        classId: 'p6',
        completedLessonIds: pack.assignments[0].lessonIds,
        avgQuizMasteryPct: 92,
        bestWcpm: 68,
        practicedInEnglish: true,
        submittedAt: '2026-12-31T11:00:00.000Z',
      },
    });
    const receipt = decodeCompletionReceipt(receiptStr);
    expect(receipt.submission.assignmentId).toBe(pack.assignments[0].id);
    expect(receipt.submission.avgQuizMasteryPct).toBe(92);
  });
});
