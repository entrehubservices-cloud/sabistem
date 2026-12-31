import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Square,
  Play,
  Volume2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Keyboard,
  UserCheck,
} from 'lucide-react';
import {
  ALL_LESSONS,
  CLASS_BY_ID,
  NERDC_CLASSES,
  getLessonsForClass,
} from '../data/nerdcCurriculum';
import { LANGUAGES, pickText } from '../data/languages';
import { FLUENCY_BAND_LABELS, tr } from '../data/uiTranslations';
import {
  OrfAssessmentResult,
  scoreOralReading,
  speakTextVerifiedLocal,
} from '../ai/orfEngine';
import {
  WordCheckMark,
  VerifiableSpeechRecognitionInstance,
  buildTranscriptFromWordMarks,
  createVerifiedLocalSpeechRecognizer,
  inspectLocalSpeechRecognition,
  LocalSpeechInspection,
  queryMicrophonePermission,
  sanitizeOrfAttemptForStorage,
} from '../ai/speechPrivacy';
import {
  ClassId,
  LanguageCode,
  OrfAttempt,
  StudentProfile,
} from '../types/curriculum';

interface ReadingLabViewProps {
  language: LanguageCode;
  bridgeMode: boolean;
  activeClassId: ClassId;
  initialLessonId?: string;
  student: StudentProfile;
  onSaveOrfAttempt: (attempt: OrfAttempt) => void;
}

type AssessmentMethod = 'word-check' | 'typed' | 'local-mic';

export const ReadingLabView: React.FC<ReadingLabViewProps> = ({
  language,
  bridgeMode,
  activeClassId,
  initialLessonId,
  student,
  onSaveOrfAttempt,
}) => {
  const [selectedClass, setSelectedClass] = useState<ClassId>(activeClassId);
  const classLessons = getLessonsForClass(selectedClass);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    initialLessonId && ALL_LESSONS.some((l) => l.id === initialLessonId)
      ? initialLessonId
      : classLessons[0]?.id ?? ALL_LESSONS[0].id
  );

  const activeLesson =
    ALL_LESSONS.find((l) => l.id === selectedLessonId) ?? classLessons[0];
  const [readingLang, setReadingLang] = useState<LanguageCode>(language);
  const [method, setMethod] = useState<AssessmentMethod>('word-check');
  const [spokenText, setSpokenText] = useState<string>('');
  const [durationSec, setDurationSec] = useState<number>(20);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [micStatus, setMicStatus] = useState<string>('');
  const [ttsNotice, setTtsNotice] = useState<string>('');
  const [result, setResult] = useState<OrfAssessmentResult | null>(null);
  const [isPreviewOnly, setIsPreviewOnly] = useState(false);
  const [speechCheck, setSpeechCheck] = useState<LocalSpeechInspection>({
    allowed: false,
    verifiedLocal: false,
    reason: 'no-speech-api',
  });
  const [micPermission, setMicPermission] = useState<string>('unknown');

  const recognitionRef = useRef<VerifiableSpeechRecognitionInstance | null>(null);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const referenceText = pickText(activeLesson.readingPassage.text, readingLang);
  const passageWords = useMemo(
    () => referenceText.split(/\s+/).filter(Boolean),
    [referenceText]
  );
  const [wordMarks, setWordMarks] = useState<WordCheckMark[]>([]);

  useEffect(() => {
    setWordMarks(new Array<WordCheckMark>(passageWords.length).fill('correct'));
  }, [passageWords]);

  useEffect(() => {
    setReadingLang(language);
  }, [language]);

  useEffect(() => {
    if (initialLessonId) {
      const found = ALL_LESSONS.find((l) => l.id === initialLessonId);
      if (found) {
        setSelectedClass(found.classId);
        setSelectedLessonId(found.id);
      }
    }
  }, [initialLessonId]);

  useEffect(() => {
    let active = true;
    const bcp47 = LANGUAGES[readingLang].speechLang;
    void inspectLocalSpeechRecognition(bcp47).then((res) => {
      if (active) setSpeechCheck(res);
    });
    void queryMicrophonePermission().then((perm) => {
      if (active) setMicPermission(perm);
    });
    return () => {
      active = false;
    };
  }, [readingLang]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const stopTimerIfRunning = (): number => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (isTimerRunning) {
      const elapsed = Math.max(
        4,
        Math.round((Date.now() - startTimeRef.current) / 1000)
      );
      setIsTimerRunning(false);
      setDurationSec(elapsed);
      return elapsed;
    }
    return Math.max(4, durationSec);
  };

  const toggleReadingTimer = () => {
    if (isTimerRunning) {
      stopTimerIfRunning();
    } else {
      startTimeRef.current = Date.now();
      setDurationSec(1);
      setIsTimerRunning(true);
      timerRef.current = window.setInterval(() => {
        setDurationSec(
          Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
        );
      }, 500);
    }
  };

  const handleClassChange = (cid: ClassId) => {
    stopTimerIfRunning();
    setSelectedClass(cid);
    const list = getLessonsForClass(cid);
    if (list[0]) setSelectedLessonId(list[0].id);
    setResult(null);
    setSpokenText('');
    setTtsNotice('');
  };

  const handleSpeakLocalOnly = (text: string) => {
    const res = speakTextVerifiedLocal(text, readingLang);
    if (!res.ok) {
      setTtsNotice(
        `No verified on-device ${LANGUAGES[readingLang].name} voice is installed on this browser/OS. Cloud voices are disabled for child privacy—use teacher or peer model reading.`
      );
    } else {
      setTtsNotice('');
    }
  };

  const evaluateReading = (
    transcript: string,
    elapsedSec: number,
    persistAttempt: boolean
  ) => {
    const scored = scoreOralReading(
      referenceText,
      transcript,
      elapsedSec,
      activeLesson.readingPassage.targetWcpm,
      readingLang
    );
    setResult(scored);
    setIsPreviewOnly(!persistAttempt);

    if (persistAttempt) {
      const attempt = sanitizeOrfAttemptForStorage({
        id: `orf-${Date.now().toString(36)}`,
        studentId: student.id,
        lessonId: activeLesson.id,
        classId: activeLesson.classId,
        language: readingLang,
        wcpm: scored.wcpm,
        accuracyPercent: scored.accuracyPercent,
        fluencyBand: scored.fluencyBand,
        durationSeconds: elapsedSec,
        correctWords: scored.correctWords,
        totalWords: scored.totalExpectedWords,
        createdAt: new Date().toISOString(),
      });
      onSaveOrfAttempt(attempt);
    }
  };

  const cycleWordMark = (idx: number) => {
    setWordMarks((prev) => {
      const next = [...prev];
      const curr = next[idx] ?? 'correct';
      next[idx] =
        curr === 'correct'
          ? 'substituted'
          : curr === 'substituted'
            ? 'omitted'
            : 'correct';
      return next;
    });
  };

  const handleScoreWordCheck = () => {
    const elapsed = stopTimerIfRunning();
    const syntheticTranscript = buildTranscriptFromWordMarks(
      passageWords,
      wordMarks
    );
    setMicStatus(
      'Scored offline via Teacher-Assisted / Self-Check Word Marking (zero audio recorded).'
    );
    evaluateReading(syntheticTranscript, elapsed, true);
  };

  const startVerifiedLocalMic = async () => {
    setMicStatus('');
    const bcp47 = LANGUAGES[readingLang].speechLang;
    const latestCheck = await inspectLocalSpeechRecognition(bcp47);
    setSpeechCheck(latestCheck);

    if (!latestCheck.allowed || !latestCheck.verifiedLocal) {
      setMicStatus(
        'Cloud speech recognition is disabled to protect children’s voice data. Switch to Teacher-Assisted Word Check or Typed Reading below.'
      );
      return;
    }

    try {
      const rec = await createVerifiedLocalSpeechRecognizer(bcp47);
      setSpokenText('');
      setResult(null);
      setMicStatus(
        'Verified on-device recognition active (zero cloud transmission, zero audio stored). Read aloud clearly.'
      );
      startTimeRef.current = Date.now();
      setDurationSec(1);

      timerRef.current = window.setInterval(() => {
        setDurationSec(
          Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
        );
      }, 500);

      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        setSpokenText(combined.trim());
      };

      rec.onerror = (err) => {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setIsRecording(false);
        if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
          setMicPermission('denied');
          setMicStatus(
            'Microphone permission denied. Use Teacher-Assisted Word Check or Typed Reading offline instead.'
          );
        } else if (err.error === 'network') {
          // Fail-closed if browser ever attempts network fallback
          try {
            rec.stop();
          } catch {
            // ignore
          }
          setSpeechCheck({
            allowed: false,
            verifiedLocal: false,
            reason: 'unverified-cloud-engine-blocked',
          });
          setMicStatus(
            'Stopped: browser attempted network speech access. Use offline Word Check or Typed Reading.'
          );
        } else {
          setMicStatus(
            `Local microphone unavailable (${err.error}). Use offline Word Check or Typed Reading.`
          );
        }
      };

      rec.onend = () => {
        setIsRecording(false);
        if (timerRef.current) window.clearInterval(timerRef.current);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch (err) {
      setIsRecording(false);
      setMicStatus(
        err instanceof Error
          ? err.message
          : 'Local speech engine unavailable. Use offline Word Check or Typed Reading.'
      );
    }
  };

  const stopVerifiedLocalMic = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (timerRef.current) window.clearInterval(timerRef.current);
    setIsRecording(false);
    const elapsed = Math.max(
      4,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );
    setDurationSec(elapsed);
    if (spokenText.trim()) {
      evaluateReading(spokenText, elapsed, true);
      // Clear transient transcript state buffer if desired; we keep visible for review only, never persisted
    }
  };

  const simulateReadingPreview = (
    tier: 'fluent' | 'developing' | 'needs-support'
  ) => {
    stopTimerIfRunning();
    const words = passageWords;
    let simulatedWords: string[] = [];
    let simSeconds = 18;

    if (tier === 'fluent') {
      simulatedWords = words.map((w, i) =>
        i === words.length - 3 ? 'science' : w
      );
      simSeconds = Math.max(
        10,
        Math.round(
          (words.length /
            Math.max(activeLesson.readingPassage.targetWcpm, 30)) *
            60
        )
      );
    } else if (tier === 'developing') {
      simulatedWords = words
        .filter((_, i) => i % 6 !== 4)
        .map((w, i) => (i % 5 === 2 ? 'um' : w));
      simSeconds = Math.max(18, Math.round((words.length / 32) * 60));
    } else {
      simulatedWords = words
        .slice(0, Math.max(4, Math.floor(words.length * 0.65)))
        .map((w, i) => (i % 3 === 1 ? 'uh' : w));
      simSeconds = 42;
    }

    const transcript = simulatedWords.join(' ');
    setDurationSec(simSeconds);
    setMicStatus(
      `Calibration preview (${tier.replace('-', ' ')}) — not saved to learner history.`
    );
    evaluateReading(transcript, simSeconds, false);
  };

  const markedCorrectCount = wordMarks.filter((m) => m === 'correct').length;
  const markedSubCount = wordMarks.filter((m) => m === 'substituted').length;
  const markedOmitCount = wordMarks.filter((m) => m === 'omitted').length;

  return (
    <div className="space-y-6">
      <section className="apple-panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              <Sparkles className="h-3.5 w-3.5" /> {tr('readingLabBadge', language)}
            </span>
            <h2 className="mt-1.5 text-xl font-bold text-[#1d1d1f]">
              {tr('readingLabTitle', language)}
            </h2>
            <p className="text-sm text-[#6e6e73]">
              {tr('readingLabDesc', language)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1.5 text-xs font-semibold text-[#1d1d1f] ring-1 ring-black/[0.07]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0071e3]" />
              Zero Voice Cloud Upload · Zero Audio Stored
            </span>
            <div className="rounded-xl border border-black/[0.08] bg-[#f5f5f7] px-3.5 py-2 text-xs">
              <div className="text-[#6e6e73]">
                {tr('targetBenchmarkLabel', language)} (
                {pickText(CLASS_BY_ID[selectedClass].labelByLang, language)})
              </div>
              <div className="text-base font-bold text-emerald-800">
                {activeLesson.readingPassage.targetWcpm} WCPM
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-t border-black/[0.06] pt-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="reading-class-select"
              className="mb-1 block text-xs font-semibold text-[#424245]"
            >
              {tr('nerdcClassLabel', language)}
            </label>
            <select
              id="reading-class-select"
              value={selectedClass}
              onChange={(e) => handleClassChange(e.target.value as ClassId)}
              className="w-full rounded-xl border border-black/[0.12] bg-white px-3 py-2 text-sm font-medium text-[#1d1d1f]"
            >
              {NERDC_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {pickText(c.labelByLang, language)} ({c.ageRange})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="reading-topic-select"
              className="mb-1 block text-xs font-semibold text-[#424245]"
            >
              {tr('passageTopicLabel', language)}
            </label>
            <select
              id="reading-topic-select"
              value={activeLesson.id}
              onChange={(e) => {
                stopTimerIfRunning();
                setSelectedLessonId(e.target.value);
                setResult(null);
                setSpokenText('');
                setTtsNotice('');
              }}
              className="w-full rounded-xl border border-black/[0.12] bg-white px-3 py-2 text-sm font-medium text-[#1d1d1f]"
            >
              {classLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {pickText(l.readingPassage.title, readingLang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="reading-lang-select"
              className="mb-1 block text-xs font-semibold text-[#424245]"
            >
              {tr('readingLanguageLabel', language)}
            </label>
            <select
              id="reading-lang-select"
              value={readingLang}
              onChange={(e) => {
                stopTimerIfRunning();
                setReadingLang(e.target.value as LanguageCode);
                setResult(null);
                setTtsNotice('');
              }}
              className="w-full rounded-xl border border-black/[0.12] bg-white px-3 py-2 text-sm font-medium text-[#1d1d1f]"
            >
              {[LANGUAGES[student.registeredLocalLanguage], LANGUAGES.en].map(
                (l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.name})
                  </option>
                )
              )}
            </select>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="apple-panel space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-[#1d1d1f]">
              {pickText(activeLesson.readingPassage.title, readingLang)}
            </h3>
            <button
              type="button"
              onClick={() => handleSpeakLocalOnly(referenceText)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1.5 text-xs font-semibold text-[#1d1d1f] ring-1 ring-black/[0.07] hover:bg-[#e8e8ed]"
            >
              <Volume2 className="h-3.5 w-3.5 text-emerald-700" />{' '}
              {tr('hearModelBtn', language)}
            </button>
          </div>

          {ttsNotice && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
              {ttsNotice}
            </div>
          )}

          <div className="rounded-[14px] bg-[#f5f5f7] p-4 text-base leading-[1.85] font-medium text-[#1d1d1f]">
            {referenceText}
          </div>

          {bridgeMode && readingLang !== 'en' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-stone-700">
              <strong>{tr('englishExamBridgePrefix', language)}:</strong>{' '}
              {activeLesson.readingPassage.text.en}
            </div>
          )}

          {/* Offline-First Assessment Method Selector */}
          <div className="space-y-3 border-t border-black/[0.06] pt-4">
            <div
              className="flex flex-wrap gap-1.5 rounded-full bg-[#e8e8ed] p-1"
              role="tablist"
              aria-label="Oral reading assessment mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={method === 'word-check'}
                onClick={() => setMethod('word-check')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  method === 'word-check'
                    ? 'bg-white text-[#1d1d1f] shadow-xs'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <UserCheck className="h-3.5 w-3.5" />
                <span>1. Word Check (Offline)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={method === 'typed'}
                onClick={() => setMethod('typed')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  method === 'typed'
                    ? 'bg-white text-[#1d1d1f] shadow-xs'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <Keyboard className="h-3.5 w-3.5" />
                <span>2. Typed Reading (Offline)</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={method === 'local-mic'}
                onClick={() => setMethod('local-mic')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  method === 'local-mic'
                    ? 'bg-white text-[#1d1d1f] shadow-xs'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                {speechCheck.verifiedLocal ? (
                  <Mic className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <MicOff className="h-3.5 w-3.5 text-[#86868b]" />
                )}
                <span>3. Local Mic</span>
              </button>
            </div>

            {/* Shared Reading Duration Timer */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f5f5f7] px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#0071e3]" />
                <label
                  htmlFor="reading-duration-input"
                  className="font-semibold text-[#1d1d1f]"
                >
                  Reading Time (seconds):
                </label>
                <input
                  id="reading-duration-input"
                  type="number"
                  min={3}
                  max={600}
                  value={durationSec}
                  onChange={(e) =>
                    setDurationSec(
                      Math.max(3, Math.min(600, Number(e.target.value) || 3))
                    )
                  }
                  className="w-16 rounded-lg border border-black/[0.12] bg-white px-2 py-1 text-center font-bold text-[#1d1d1f]"
                />
              </div>
              <button
                type="button"
                onClick={toggleReadingTimer}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white transition ${
                  isTimerRunning
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#1d1d1f] hover:bg-black/80'
                }`}
              >
                {isTimerRunning ? 'Stop Timer' : 'Start Timer'}
              </button>
            </div>

            {/* MODE 1: Offline Teacher-Assisted / Self-Check Word Grid */}
            {method === 'word-check' && (
              <div className="space-y-3 rounded-xl border border-black/[0.08] bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1d1d1f]">
                    Tap any misread or skipped word while the learner reads aloud:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setWordMarks(
                        new Array<WordCheckMark>(passageWords.length).fill(
                          'correct'
                        )
                      )
                    }
                    className="text-xs font-semibold text-[#0071e3] hover:underline"
                  >
                    Reset All Correct
                  </button>
                </div>

                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Passage word accuracy check"
                >
                  {passageWords.map((word, idx) => {
                    const mark = wordMarks[idx] ?? 'correct';
                    const style =
                      mark === 'correct'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                        : mark === 'substituted'
                          ? 'border-amber-400 bg-amber-100 text-amber-950'
                          : 'border-rose-300 bg-rose-100 text-rose-900 line-through';
                    return (
                      <button
                        key={`${idx}-${word}`}
                        type="button"
                        onClick={() => cycleWordMark(idx)}
                        aria-label={`${word}: marked ${mark}. Activate to cycle status.`}
                        className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${style}`}
                      >
                        {word}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/[0.06] pt-2.5 text-[11px] text-[#6e6e73]">
                  <span>
                    Correct: <strong>{markedCorrectCount}</strong> · Misread:{' '}
                    <strong>{markedSubCount}</strong> · Skipped:{' '}
                    <strong>{markedOmitCount}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleScoreWordCheck}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Score Word Check &amp; Save</span>
                  </button>
                </div>
              </div>
            )}

            {/* MODE 2: Offline Typed Reading Transcript */}
            {method === 'typed' && (
              <div className="space-y-2.5 rounded-xl border border-black/[0.08] bg-white p-3.5">
                <label
                  htmlFor="typed-reading-textarea"
                  className="block text-xs font-semibold text-[#424245]"
                >
                  {tr('transcriptLabel', language)} ({durationSec}s)
                </label>
                <textarea
                  id="typed-reading-textarea"
                  rows={3}
                  value={spokenText}
                  onChange={(e) => setSpokenText(e.target.value)}
                  placeholder={tr('transcriptPlaceholder', language)}
                  className="w-full rounded-xl border border-black/[0.14] bg-white p-3 text-sm text-[#1d1d1f]"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      const elapsed = stopTimerIfRunning();
                      setMicStatus(
                        'Scored offline from typed reading transcript (zero audio recorded).'
                      );
                      evaluateReading(spokenText, elapsed, true);
                    }}
                    disabled={!spokenText.trim()}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-40"
                  >
                    <Play className="h-3.5 w-3.5" />{' '}
                    {tr('scoreTranscriptBtn', language)}
                  </button>
                </div>
              </div>
            )}

            {/* MODE 3: Privacy-Gated Verified Local On-Device Microphone */}
            {method === 'local-mic' && (
              <div className="space-y-3 rounded-xl border border-black/[0.08] bg-white p-3.5">
                {!speechCheck.verifiedLocal ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 space-y-1.5">
                    <div className="font-bold">
                      Cloud Speech Recognition Blocked (Child Voice Privacy Protection)
                    </div>
                    <p>
                      {speechCheck.reason === 'no-speech-api'
                        ? 'This browser does not expose an on-device speech recognition engine.'
                        : speechCheck.reason === 'local-language-pack-unavailable'
                          ? `An offline on-device ${LANGUAGES[readingLang].name} speech pack is not installed in this browser.`
                          : 'This browser’s Web Speech API routes audio to external cloud servers without verified local processing (processLocally). SabiSTEM blocks cloud speech transmission to protect children’s voices.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMethod('word-check')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Use Offline Word Check Instead</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-emerald-800">
                        Verified On-Device Speech Engine Ready (Permission:{' '}
                        {micPermission})
                      </span>
                      {!isRecording ? (
                        <button
                          type="button"
                          onClick={() => void startVerifiedLocalMic()}
                          className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                        >
                          <Mic className="h-4 w-4" /> {tr('startMicBtn', language)}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={stopVerifiedLocalMic}
                          className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                        >
                          <Square className="h-4 w-4" />{' '}
                          {tr('stopScoreBtn', language)} ({durationSec}s)
                        </button>
                      )}
                    </div>
                    {spokenText && (
                      <div className="rounded-lg bg-[#f5f5f7] p-2.5 text-xs text-[#1d1d1f]">
                        {spokenText}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {micStatus && (
              <p className="text-xs font-medium text-[#6e6e73]">{micStatus}</p>
            )}

            {/* Calibration Preview Row (Never writes fake data to learner history) */}
            <div className="border-t border-black/[0.06] pt-3">
              <div className="mb-1.5 text-[11px] font-semibold text-[#86868b]">
                Calibration Examples (Preview Diagnostics Only · Not Saved to Learner Record):
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => simulateReadingPreview('fluent')}
                  className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                >
                  {tr('simFluentBtn', language)}
                </button>
                <button
                  type="button"
                  onClick={() => simulateReadingPreview('developing')}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  {tr('simDevelopingBtn', language)}
                </button>
                <button
                  type="button"
                  onClick={() => simulateReadingPreview('needs-support')}
                  className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100"
                >
                  {tr('simNeedsSupportBtn', language)}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="apple-panel space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-[#1d1d1f]">
              {tr('fluencyDiagnosticsTitle', language)}
            </h3>
            {result && isPreviewOnly && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                Calibration Preview (Not Saved)
              </span>
            )}
          </div>

          {result ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                  <div className="text-[11px] font-semibold text-emerald-800">
                    WCPM
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-950">
                    {result.wcpm}
                  </div>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-center">
                  <div className="text-[11px] font-semibold text-blue-800">
                    {tr('accuracyLabel', language)}
                  </div>
                  <div className="text-2xl font-extrabold text-blue-950">
                    {result.accuracyPercent}%
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center">
                  <div className="text-[11px] font-semibold text-amber-800">
                    {tr('bandLabel', language)}
                  </div>
                  <div className="text-lg font-extrabold text-amber-950">
                    {pickText(
                      FLUENCY_BAND_LABELS[result.fluencyBand],
                      language
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap gap-3 text-[11px] font-semibold text-stone-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />{' '}
                    {tr('correctWordTag', language)} ({result.correctWords})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />{' '}
                    {tr('substitutedWordTag', language)} (
                    {result.substitutedWords})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />{' '}
                    {tr('omittedWordTag', language)} ({result.omittedWords})
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 rounded-xl border border-stone-200 bg-stone-50 p-3.5">
                  {result.alignedTokens.map((tok, i) => {
                    const cls =
                      tok.status === 'correct'
                        ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                        : tok.status === 'substituted'
                          ? 'bg-amber-100 text-amber-900 border-amber-300'
                          : tok.status === 'omitted'
                            ? 'bg-rose-100 text-rose-900 border-rose-300 line-through'
                            : 'bg-stone-200 text-stone-700 border-stone-300';
                    const label = tok.expected ?? tok.spoken ?? '';
                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleSpeakLocalOnly(label)}
                        title={
                          tok.status === 'substituted'
                            ? `Expected "${tok.expected}"`
                            : tok.status
                        }
                        className={`rounded-lg border px-2 py-1 text-xs font-semibold ${cls}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs text-stone-700">
                {result.fluencyBand === 'Fluent' ||
                result.fluencyBand === 'Advanced' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                )}
                <div>
                  <span className="font-bold">
                    {tr('readingCoachPrefix', language)}{' '}
                  </span>
                  {result.coachingTip}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center text-sm text-stone-500">
              {tr('readingEmptyState', language)}
            </div>
          )}

          {student.orfHistory.length > 0 && (
            <div className="border-t border-black/[0.06] pt-3">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#86868b]">
                {tr('savedOrfHistory', language)} ({student.alias})
              </h4>
              <div className="space-y-1.5">
                {student.orfHistory
                  .slice(-4)
                  .reverse()
                  .map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between rounded-lg bg-[#f5f5f7] px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-[#1d1d1f]">
                        {h.classId.toUpperCase()} • {h.language.toUpperCase()} •{' '}
                        {pickText(FLUENCY_BAND_LABELS[h.fluencyBand], language)}
                      </span>
                      <span className="font-bold text-emerald-800">
                        {h.wcpm} WCPM ({h.accuracyPercent}%)
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
