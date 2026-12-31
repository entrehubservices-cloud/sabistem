import { LanguageCode, OrfAttempt } from '../types/curriculum';

export type LocalSpeechBlockReason =
  | 'verified-on-device'
  | 'no-speech-api'
  | 'unverified-cloud-engine-blocked'
  | 'local-language-pack-unavailable';

export interface LocalSpeechInspection {
  allowed: boolean;
  verifiedLocal: boolean;
  reason: LocalSpeechBlockReason;
}

export interface VerifiableSpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  onresult: ((event: {
    results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
  }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VerifiableSpeechRecognitionConstructor {
  new (): VerifiableSpeechRecognitionInstance;
  available?: (options: {
    langs: string[];
    processLocally: boolean;
  }) => Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>;
}

export interface VoiceLike {
  name: string;
  lang: string;
  localService: boolean;
  default?: boolean;
}

/**
 * Verifies whether the browser supports genuine on-device speech recognition
 * via the W3C Web Speech API `processLocally` capability check.
 *
 * Legacy `webkitSpeechRecognition` implementations that stream microphone audio
 * to vendor cloud servers without `SpeechRecognition.available({ processLocally: true })`
 * are strictly blocked to protect children's voice privacy.
 */
export async function inspectLocalSpeechRecognition(
  bcp47Lang: string,
  winOverride?: unknown
): Promise<LocalSpeechInspection> {
  const targetWin = (
    winOverride !== undefined
      ? winOverride
      : typeof window !== 'undefined'
        ? window
        : undefined
  ) as
    | {
        SpeechRecognition?: VerifiableSpeechRecognitionConstructor;
        webkitSpeechRecognition?: VerifiableSpeechRecognitionConstructor;
      }
    | undefined;

  if (!targetWin) {
    return {
      allowed: false,
      verifiedLocal: false,
      reason: 'no-speech-api',
    };
  }

  const SpeechRec =
    targetWin.SpeechRecognition || targetWin.webkitSpeechRecognition;

  if (!SpeechRec) {
    return {
      allowed: false,
      verifiedLocal: false,
      reason: 'no-speech-api',
    };
  }

  if (typeof SpeechRec.available !== 'function') {
    return {
      allowed: false,
      verifiedLocal: false,
      reason: 'unverified-cloud-engine-blocked',
    };
  }

  try {
    const availability = await SpeechRec.available({
      langs: [bcp47Lang],
      processLocally: true,
    });

    if (availability !== 'available') {
      return {
        allowed: false,
        verifiedLocal: false,
        reason: 'local-language-pack-unavailable',
      };
    }

    const probe = new SpeechRec();
    if (!('processLocally' in probe)) {
      return {
        allowed: false,
        verifiedLocal: false,
        reason: 'unverified-cloud-engine-blocked',
      };
    }
    probe.processLocally = true;
    if (probe.processLocally !== true) {
      return {
        allowed: false,
        verifiedLocal: false,
        reason: 'unverified-cloud-engine-blocked',
      };
    }

    return {
      allowed: true,
      verifiedLocal: true,
      reason: 'verified-on-device',
    };
  } catch {
    return {
      allowed: false,
      verifiedLocal: false,
      reason: 'unverified-cloud-engine-blocked',
    };
  }
}

/**
 * Instantiates a SpeechRecognition session ONLY when local on-device processing
 * is verified, explicitly locking `processLocally = true`.
 */
export async function createVerifiedLocalSpeechRecognizer(
  bcp47Lang: string,
  winOverride?: unknown
): Promise<VerifiableSpeechRecognitionInstance> {
  const check = await inspectLocalSpeechRecognition(bcp47Lang, winOverride);
  if (!check.allowed || !check.verifiedLocal) {
    throw new Error(
      `Local-only speech recognition required (${check.reason}). Cloud speech recognition is disabled for child voice privacy.`
    );
  }

  const targetWin = (
    winOverride !== undefined ? winOverride : window
  ) as {
    SpeechRecognition?: VerifiableSpeechRecognitionConstructor;
    webkitSpeechRecognition?: VerifiableSpeechRecognitionConstructor;
  };
  const SpeechRec =
    targetWin.SpeechRecognition || targetWin.webkitSpeechRecognition;
  if (!SpeechRec) {
    throw new Error('SpeechRecognition constructor unavailable.');
  }

  const rec = new SpeechRec();
  rec.processLocally = true;
  rec.lang = bcp47Lang;
  rec.continuous = true;
  rec.interimResults = true;
  return rec;
}

/**
 * Queries current microphone permission without triggering a prompt or recording audio.
 */
export async function queryMicrophonePermission(
  navOverride?: unknown
): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
  const nav = (
    navOverride !== undefined
      ? navOverride
      : typeof navigator !== 'undefined'
        ? navigator
        : undefined
  ) as
    | {
        permissions?: {
          query: (desc: { name: string }) => Promise<{ state: string }>;
        };
      }
    | undefined;

  if (!nav?.permissions?.query) return 'unknown';
  try {
    const status = await nav.permissions.query({ name: 'microphone' });
    if (
      status.state === 'granted' ||
      status.state === 'denied' ||
      status.state === 'prompt'
    ) {
      return status.state;
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

/**
 * Selects ONLY verified on-device (`localService === true`) speech synthesis voices.
 * Never selects cloud/network TTS voices (`localService === false`), and never
 * substitutes an English voice for Hausa, Yorùbá, or Igbo text.
 */
export function selectVerifiedLocalVoice<T extends VoiceLike>(
  voices: ReadonlyArray<T>,
  langCode: LanguageCode
): T | null {
  const localVoices = voices.filter((v) => v.localService === true);
  if (localVoices.length === 0) return null;

  const norm = (s: string) => s.toLowerCase().replace('_', '-');

  if (langCode === 'en') {
    return (
      localVoices.find((v) => norm(v.lang).startsWith('en-ng')) ??
      localVoices.find((v) => norm(v.lang).startsWith('en-gb')) ??
      localVoices.find((v) => norm(v.lang).startsWith('en')) ??
      null
    );
  }

  if (langCode === 'pcm') {
    return (
      localVoices.find((v) => norm(v.lang).startsWith('pcm')) ??
      localVoices.find((v) => norm(v.lang).startsWith('en-ng')) ??
      localVoices.find((v) => norm(v.lang).startsWith('en-gb')) ??
      localVoices.find((v) => norm(v.lang).startsWith('en')) ??
      null
    );
  }

  // Strict mother-tongue match for Hausa ('ha'), Yorùbá ('yo'), and Igbo ('ig')
  return (
    localVoices.find((v) => norm(v.lang).startsWith(langCode)) ?? null
  );
}

export type WordCheckMark = 'correct' | 'substituted' | 'omitted';

/**
 * Converts teacher-assisted or learner self-check word markings into a synthetic
 * transcript for deterministic offline ORF scoring without any microphone or audio capture.
 */
export function buildTranscriptFromWordMarks(
  passageWords: ReadonlyArray<string>,
  marks: ReadonlyArray<WordCheckMark>
): string {
  const out: string[] = [];
  for (let i = 0; i < passageWords.length; i++) {
    const mark = marks[i] ?? 'correct';
    if (mark === 'correct') {
      out.push(passageWords[i]);
    } else if (mark === 'substituted') {
      out.push('misreadtoken');
    }
    // 'omitted' pushes nothing so DP sequence alignment records an omission
  }
  return out.join(' ');
}

/**
 * Enforces data minimisation on persisted ORF assessment attempts:
 * strips any accidental raw transcript, audio buffer, or recording metadata
 * so only aggregate numerical fluency metrics are stored on-device.
 */
export function sanitizeOrfAttemptForStorage(attempt: OrfAttempt): OrfAttempt {
  return {
    id: String(attempt.id),
    studentId: String(attempt.studentId),
    lessonId: String(attempt.lessonId),
    classId: attempt.classId,
    language: attempt.language,
    wcpm: Math.max(0, Math.round(Number(attempt.wcpm) || 0)),
    accuracyPercent: Math.min(
      100,
      Math.max(0, Math.round(Number(attempt.accuracyPercent) || 0))
    ),
    fluencyBand: attempt.fluencyBand,
    durationSeconds: Math.max(1, Math.round(Number(attempt.durationSeconds) || 1)),
    correctWords: Math.max(0, Math.round(Number(attempt.correctWords) || 0)),
    totalWords: Math.max(0, Math.round(Number(attempt.totalWords) || 0)),
    createdAt: String(attempt.createdAt),
  };
}
