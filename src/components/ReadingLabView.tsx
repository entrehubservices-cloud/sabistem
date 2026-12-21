import React, { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Play,
  Volume2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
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
  speakTextOffline,
} from '../ai/orfEngine';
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

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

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
  const [spokenText, setSpokenText] = useState<string>('');
  const [durationSec, setDurationSec] = useState<number>(20);
  const [isRecording, setIsRecording] = useState(false);
  const [micStatus, setMicStatus] = useState<string>('');
  const [result, setResult] = useState<OrfAssessmentResult | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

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

  const referenceText = pickText(activeLesson.readingPassage.text, readingLang);

  const handleClassChange = (cid: ClassId) => {
    setSelectedClass(cid);
    const list = getLessonsForClass(cid);
    if (list[0]) setSelectedLessonId(list[0].id);
    setResult(null);
    setSpokenText('');
  };

  const evaluateAndSave = (transcript: string, elapsedSec: number) => {
    const scored = scoreOralReading(
      referenceText,
      transcript,
      elapsedSec,
      activeLesson.readingPassage.targetWcpm,
      readingLang
    );
    setResult(scored);

    const attempt: OrfAttempt = {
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
    };
    onSaveOrfAttempt(attempt);
  };

  const startMicAssessment = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setMicStatus(
        pickText(
          {
            en: 'Browser speech recognition unavailable here. Use the Simulate buttons or type transcript below.',
            ha: 'Ba a sami makirufo na browser ba. Yi amfani da maɓallan Kwaikwayo a ƙasa.',
            yo: 'Gbohùngbohùn kò ṣiṣẹ́ níhìn-ín. Lo àwọn bọ́tìnì Àpẹẹrẹ ní ìsàlẹ̀.',
            ig: 'Maịkrofon adịghị ebe a. Jiri bọtịnụ Nlereanya n’okpuru.',
            pcm: 'Browser mic no dey work here. Use Simulate button or type wetin you read below.',
          },
          language
        )
      );
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = LANGUAGES[readingLang].speechLang;
      rec.continuous = true;
      rec.interimResults = true;
      setSpokenText('');
      setResult(null);
      setMicStatus(
        pickText(
          {
            en: 'Listening... Read the STEM passage aloud clearly.',
            ha: 'Ana sauraro... Karanta rubutun da ƙarfi a sarari.',
            yo: 'Ń gbọ́... Ka ìwé náà sókè dáadáa.',
            ig: 'Na-ege ntị... Gụọ ederede a n’olu dara ụda.',
            pcm: 'We dey hear you... Read di STEM story loud and clear.',
          },
          language
        )
      );
      startTimeRef.current = Date.now();
      setDurationSec(1);

      timerRef.current = window.setInterval(() => {
        setDurationSec(Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)));
      }, 500);

      let latestTranscript = '';
      rec.onresult = (event) => {
        let combined = '';
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0].transcript + ' ';
        }
        latestTranscript = combined.trim();
        setSpokenText(latestTranscript);
      };

      rec.onerror = (err) => {
        setMicStatus(`Mic: ${err.error}`);
        setIsRecording(false);
        if (timerRef.current) window.clearInterval(timerRef.current);
      };

      rec.onend = () => {
        setIsRecording(false);
        if (timerRef.current) window.clearInterval(timerRef.current);
      };

      recognitionRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      setMicStatus('Mic error.');
    }
  };

  const stopMicAssessment = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (timerRef.current) window.clearInterval(timerRef.current);
    setIsRecording(false);
    const elapsed = Math.max(4, Math.round((Date.now() - startTimeRef.current) / 1000));
    setDurationSec(elapsed);
    if (spokenText.trim()) {
      evaluateAndSave(spokenText, elapsed);
    }
  };

  const simulateReading = (tier: 'fluent' | 'developing' | 'needs-support') => {
    const words = referenceText.split(/\s+/).filter(Boolean);
    let simulatedWords: string[] = [];
    let simSeconds = 18;

    if (tier === 'fluent') {
      simulatedWords = words.map((w, i) => (i === words.length - 3 ? 'science' : w));
      simSeconds = Math.max(
        10,
        Math.round((words.length / Math.max(activeLesson.readingPassage.targetWcpm, 30)) * 60)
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
    setSpokenText(transcript);
    setDurationSec(simSeconds);
    setMicStatus(
      pickText(
        {
          en: `Simulated ${tier.replace('-', ' ')} learner reading scored via DP alignment.`,
          ha: `An auna gwajin kwaikwayon karatu (${tier}) da injin DP.`,
          yo: `A ṣàyẹ̀wò àpẹẹrẹ kíkà (${tier}) pẹ̀lú DP alignment.`,
          ig: `E nyochara ọgụgụ nlereanya (${tier}) site na DP alignment.`,
          pcm: `Simulated ${tier.replace('-', ' ')} reading don check finish with DP alignment.`,
        },
        language
      )
    );
    evaluateAndSave(transcript, simSeconds);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" /> {tr('readingLabBadge', language)}
            </span>
            <h2 className="mt-1.5 text-xl font-bold text-stone-900">
              {tr('readingLabTitle', language)}
            </h2>
            <p className="text-sm text-stone-600">
              {tr('readingLabDesc', language)}
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs">
            <div className="text-stone-500">
              {tr('targetBenchmarkLabel', language)} ({pickText(CLASS_BY_ID[selectedClass].labelByLang, language)})
            </div>
            <div className="text-base font-bold text-emerald-800">
              {activeLesson.readingPassage.targetWcpm} WCPM
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-t border-stone-100 pt-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {tr('nerdcClassLabel', language)}
            </label>
            <select
              value={selectedClass}
              onChange={(e) => handleClassChange(e.target.value as ClassId)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-800"
            >
              {NERDC_CLASSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {pickText(c.labelByLang, language)} ({c.ageRange})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {tr('passageTopicLabel', language)}
            </label>
            <select
              value={activeLesson.id}
              onChange={(e) => {
                setSelectedLessonId(e.target.value);
                setResult(null);
                setSpokenText('');
              }}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-800"
            >
              {classLessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {pickText(l.readingPassage.title, readingLang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-600">
              {tr('readingLanguageLabel', language)}
            </label>
            <select
              value={readingLang}
              onChange={(e) => {
                setReadingLang(e.target.value as LanguageCode);
                setResult(null);
              }}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-800"
            >
              {[LANGUAGES[student.registeredLocalLanguage], LANGUAGES.en].map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName} ({l.name})
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-stone-900">
              {pickText(activeLesson.readingPassage.title, readingLang)}
            </h3>
            <button
              type="button"
              onClick={() => speakTextOffline(referenceText, readingLang)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <Volume2 className="h-3.5 w-3.5 text-emerald-700" /> {tr('hearModelBtn', language)}
            </button>
          </div>

          <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-4 text-base leading-relaxed font-medium text-stone-900">
            {referenceText}
          </div>

          {bridgeMode && readingLang !== 'en' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-stone-700">
              <strong>{tr('englishExamBridgePrefix', language)}:</strong>{' '}
              {activeLesson.readingPassage.text.en}
            </div>
          )}

          <div className="space-y-3 border-t border-stone-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startMicAssessment}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  <Mic className="h-4 w-4" /> {tr('startMicBtn', language)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopMicAssessment}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <Square className="h-4 w-4" /> {tr('stopScoreBtn', language)} ({durationSec}s)
                </button>
              )}

              <button
                type="button"
                onClick={() => evaluateAndSave(spokenText, durationSec)}
                disabled={!spokenText.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-bold text-stone-800 hover:bg-stone-100 disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5 text-emerald-700" /> {tr('scoreTranscriptBtn', language)}
              </button>
            </div>

            <div>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                {tr('simHeaderLabel', language)}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => simulateReading('fluent')}
                  className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                >
                  {tr('simFluentBtn', language)}
                </button>
                <button
                  type="button"
                  onClick={() => simulateReading('developing')}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  {tr('simDevelopingBtn', language)}
                </button>
                <button
                  type="button"
                  onClick={() => simulateReading('needs-support')}
                  className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100"
                >
                  {tr('simNeedsSupportBtn', language)}
                </button>
              </div>
            </div>

            {micStatus && (
              <p className="text-xs font-medium text-stone-600">{micStatus}</p>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                {tr('transcriptLabel', language)} ({durationSec}s)
              </label>
              <textarea
                rows={3}
                value={spokenText}
                onChange={(e) => setSpokenText(e.target.value)}
                placeholder={tr('transcriptPlaceholder', language)}
                className="w-full rounded-xl border border-stone-300 bg-white p-3 text-sm text-stone-800"
              />
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="font-bold text-stone-900">
            {tr('fluencyDiagnosticsTitle', language)}
          </h3>

          {result ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-center">
                  <div className="text-[11px] font-semibold text-emerald-800">WCPM</div>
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
                    {pickText(FLUENCY_BAND_LABELS[result.fluencyBand], language)}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap gap-3 text-[11px] font-semibold text-stone-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> {tr('correctWordTag', language)} ({result.correctWords})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> {tr('substitutedWordTag', language)} ({result.substitutedWords})
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> {tr('omittedWordTag', language)} ({result.omittedWords})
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
                        onClick={() => speakTextOffline(label, readingLang)}
                        title={
                          tok.status === 'substituted'
                            ? `Expected "${tok.expected}", heard "${tok.spoken}"`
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
                {result.fluencyBand === 'Fluent' || result.fluencyBand === 'Advanced' ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                )}
                <div>
                  <span className="font-bold">{tr('readingCoachPrefix', language)} </span>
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
            <div className="border-t border-stone-100 pt-3">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500">
                {tr('savedOrfHistory', language)} ({student.alias})
              </h4>
              <div className="space-y-1.5">
                {student.orfHistory.slice(-4).reverse().map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between rounded-lg bg-stone-50 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-stone-800">
                      {h.classId.toUpperCase()} • {h.language.toUpperCase()} • {pickText(FLUENCY_BAND_LABELS[h.fluencyBand], language)}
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
