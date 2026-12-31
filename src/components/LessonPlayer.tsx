import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FlaskConical,
  HelpCircle,
  Languages,
  Mic,
  Volume2,
  XCircle,
} from 'lucide-react';
import { LANGUAGES, UI_STRINGS, pickText } from '../data/languages';
import { getMinorityTerm, MINORITY_PACK_BY_ID } from '../data/minorityLanguagePacks';
import { STEM_LEXICON } from '../data/stemLexicon';
import { speakTextVerifiedLocal } from '../ai/orfEngine';
import { StemLabRenderer } from './labs/StemLabRenderer';
import { LessonVisualAid } from './visuals/LessonVisualAid';
import {
  CustomMinorityTerm,
  LanguageCode,
  Lesson,
  LessonProgressRecord,
  StudentProfile,
  TopicMasteryState,
} from '../types/curriculum';

interface LessonPlayerProps {
  lesson: Lesson;
  language: LanguageCode;
  bridgeMode: boolean;
  student?: StudentProfile;
  customMinorityTerms?: CustomMinorityTerm[];
  initialPracticeInEnglish?: boolean;
  masteryState?: TopicMasteryState;
  savedProgress?: LessonProgressRecord;
  onBack: () => void;
  onStepProgress?: (lessonId: string, stepIndex: number, completed: boolean) => void;
  onRecordQuizAnswer: (lessonId: string, isCorrect: boolean) => number;
  onOpenReadingLab: (lessonId: string) => void;
}

const STEP_LABELS = ['Learn', 'Activity', 'Quiz', 'Finish'] as const;

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  lesson,
  language,
  bridgeMode,
  student,
  customMinorityTerms = [],
  initialPracticeInEnglish = false,
  masteryState,
  savedProgress,
  onBack,
  onStepProgress,
  onRecordQuizAnswer,
  onOpenReadingLab,
}) => {
  const initialStep =
    savedProgress && !savedProgress.completed && savedProgress.currentStep > 0 && savedProgress.currentStep < 3
      ? savedProgress.currentStep
      : 0;

  const [step, setStep] = useState<number>(initialStep);
  const [practiceInEnglish, setPracticeInEnglish] = useState(
    initialPracticeInEnglish
  );
  const [qIndex, setQIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionAnswered, setSessionAnswered] = useState(0);
  const [latestProb, setLatestProb] = useState<number>(
    masteryState?.probability ?? 0.25
  );
  const [saveConfirmMsg, setSaveConfirmMsg] = useState('');
  const [ttsNotice, setTtsNotice] = useState('');

  useEffect(() => {
    onStepProgress?.(lesson.id, step, step === 3);
  }, [lesson.id, step]);

  const effectiveLang: LanguageCode = practiceInEnglish ? 'en' : language;
  const activeQuestion = lesson.quiz[qIndex];
  const lessonTerms = STEM_LEXICON.filter((t) =>
    lesson.keyTermIds.includes(t.id)
  );
  const activeMinorityPack =
    student?.minorityPackId && student.minorityPackId !== 'none'
      ? MINORITY_PACK_BY_ID[student.minorityPackId]
      : undefined;

  const handleSpeak = (text: string, langCode: LanguageCode) => {
    const res = speakTextVerifiedLocal(text, langCode);
    if (!res.ok) {
      setTtsNotice(
        `No local offline ${LANGUAGES[langCode].name} voice is installed on this device.`
      );
    } else {
      setTtsNotice('');
    }
  };

  const handleChooseOption = (idx: number) => {
    if (selectedIdx !== null) return;
    setSelectedIdx(idx);
    const isCorrect = idx === activeQuestion.correctIndex;
    setSessionAnswered((n) => n + 1);
    if (isCorrect) setSessionCorrect((n) => n + 1);
    const updatedProb = onRecordQuizAnswer(lesson.id, isCorrect);
    setLatestProb(updatedProb);
    setSaveConfirmMsg('Progress saved offline on this device.');
  };

  const handleNextQuestion = () => {
    if (qIndex + 1 < lesson.quiz.length) {
      setQIndex((prev) => prev + 1);
      setSelectedIdx(null);
      setShowHint(false);
    } else {
      setStep(3);
      onStepProgress?.(lesson.id, 3, true);
      setSaveConfirmMsg('Lesson completed and saved offline.');
    }
  };

  const handleCompleteLesson = () => {
    setStep(3);
    onStepProgress?.(lesson.id, 3, true);
    setSaveConfirmMsg('Lesson completed and saved offline.');
  };

  const stepPct = Math.round(((step + 1) / STEP_LABELS.length) * 100);

  return (
    <div className="space-y-5">
      {/* Top Lesson Header + Progress */}
      <section className="sabi-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to My Lessons</span>
          </button>

          {language !== 'en' && (
            <button
              type="button"
              onClick={() => setPracticeInEnglish((v) => !v)}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold ${
                practiceInEnglish
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                  : 'border-[#CBD5E1] bg-white text-[#334155]'
              }`}
            >
              <Languages className="h-4 w-4" aria-hidden="true" />
              <span>
                {practiceInEnglish
                  ? 'Practicing in English'
                  : 'Practice in English'}
              </span>
            </button>
          )}
        </div>

        <div>
          <div className="text-xs font-semibold text-[#0F766E]">
            {lesson.classId.toUpperCase()} · {lesson.nerdcCode} · Step {step + 1} of{' '}
            {STEP_LABELS.length}: {STEP_LABELS[step]}
          </div>
          <h1 className="mt-1 text-xl font-bold text-[#0F172A]">
            {pickText(lesson.title, effectiveLang)}
          </h1>
          {bridgeMode && effectiveLang !== 'en' && (
            <p className="mt-0.5 text-xs text-[#475569]">
              English: {lesson.title.en}
            </p>
          )}
        </div>

        {/* Step Progress Bar */}
        <div
          role="progressbar"
          aria-label="Lesson step progress"
          aria-valuenow={stepPct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]"
        >
          <div
            className="h-full rounded-full bg-[#0F766E]"
            style={{ width: `${stepPct}%` }}
          />
        </div>

        {saveConfirmMsg && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs font-semibold text-[#15803D]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{saveConfirmMsg}</span>
          </div>
        )}

        {ttsNotice && (
          <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-xs text-[#B45309]">
            {ttsNotice}
          </div>
        )}
      </section>

      {/* STEP 0: Learn & Visual Illustration (One activity at a time) */}
      {step === 0 && (
        <div className="space-y-4">
          <LessonVisualAid
            visualAid={lesson.visualAid}
            language={effectiveLang}
            bridgeMode={bridgeMode}
          />

          <section className="sabi-surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <BookOpen className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                <span>Lesson Explanation</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleSpeak(
                    `${pickText(lesson.title, effectiveLang)}. ${pickText(lesson.objective, effectiveLang)}`,
                    effectiveLang
                  )
                }
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <Volume2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                <span>{UI_STRINGS.listenAudio[effectiveLang]}</span>
              </button>
            </div>

            <p className="text-[15px] leading-relaxed text-[#0F172A]">
              {pickText(lesson.objective, effectiveLang)}
            </p>

            {lesson.sections.map((sec) => (
              <div
                key={sec.id}
                className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
              >
                <h2 className="text-base font-bold text-[#0F172A]">
                  {pickText(sec.heading, effectiveLang)}
                </h2>
                <p className="text-[15px] leading-relaxed text-[#0F172A]">
                  {pickText(sec.explanation, effectiveLang)}
                </p>
                {bridgeMode && effectiveLang !== 'en' && (
                  <p className="text-xs text-[#475569]">
                    <strong>English:</strong> {sec.explanation.en}
                  </p>
                )}
                <p className="rounded-lg bg-white p-3 text-xs text-[#334155] ring-1 ring-[#E2E8F0]">
                  <strong>Nigerian Context:</strong>{' '}
                  {pickText(sec.nigerianContext, effectiveLang)}
                </p>
                {sec.formulaOrRule && (
                  <div className="rounded-lg bg-[#0F172A] px-3 py-2 font-mono text-xs text-white">
                    {sec.formulaOrRule}
                  </div>
                )}
              </div>
            ))}

            {lessonTerms.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#475569]">
                  Key STEM Words
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {lessonTerms.map((term) => {
                    const minority = getMinorityTerm(
                      student?.minorityPackId,
                      term.id,
                      customMinorityTerms
                    );
                    return (
                      <div
                        key={term.id}
                        className="rounded-lg border border-[#E2E8F0] bg-white p-3 text-xs"
                      >
                        <div className="font-bold text-[#0F172A]">
                          {pickText(term.terms, effectiveLang)}
                        </div>
                        <div className="text-[#475569]">
                          English: {term.terms.en}
                          {minority && activeMinorityPack
                            ? ` · ${activeMinorityPack.name}: ${minority.term}`
                            : ''}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* STEP 1: Interactive STEM Lab */}
      {step === 1 && (
        <section className="sabi-surface p-5 space-y-4">
          <div className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
            <FlaskConical className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
            <span>Interactive STEM Activity</span>
          </div>
          <StemLabRenderer
            labType={lesson.labType}
            language={effectiveLang}
            bridgeMode={bridgeMode}
          />
        </section>
      )}

      {/* STEP 2: Focused Quiz Check */}
      {step === 2 && activeQuestion && (
        <section className="sabi-surface p-5 space-y-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569]">
            <span>
              Question {qIndex + 1} of {lesson.quiz.length}
            </span>
            <span className="tabular text-[#0F766E]">
              Saved Mastery: {Math.round(latestProb * 100)}%
            </span>
          </div>

          <h2 className="text-base font-bold text-[#0F172A]">
            {pickText(activeQuestion.prompt, effectiveLang)}
          </h2>
          {bridgeMode && effectiveLang !== 'en' && (
            <p className="text-xs text-[#475569]">
              English: {activeQuestion.prompt.en}
            </p>
          )}

          <div className="space-y-2.5">
            {activeQuestion.options.map((opt, idx) => {
              const isSelected = selectedIdx === idx;
              const isRight = idx === activeQuestion.correctIndex;
              let btnClass =
                'border-[#CBD5E1] bg-white text-[#0F172A] hover:border-[#0F766E]';
              if (selectedIdx !== null) {
                if (isRight) {
                  btnClass =
                    'border-[#15803D] bg-[#F0FDF4] text-[#15803D] font-bold';
                } else if (isSelected) {
                  btnClass =
                    'border-[#B91C1C] bg-[#FEF2F2] text-[#B91C1C] font-bold';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedIdx !== null}
                  onClick={() => handleChooseOption(idx)}
                  className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors ${btnClass}`}
                >
                  <span>{pickText(opt, effectiveLang)}</span>
                  {selectedIdx !== null && isRight && (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  {selectedIdx !== null && isSelected && !isRight && (
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedIdx === null ? (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              <span>{showHint ? 'Hide Hint' : 'Need a Hint?'}</span>
            </button>
          ) : (
            <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm">
              <p className="font-semibold text-[#0F172A]">
                {selectedIdx === activeQuestion.correctIndex
                  ? 'Well done! That is correct.'
                  : 'Good try! Review the explanation below.'}
              </p>
              <p className="text-xs text-[#334155]">
                {pickText(activeQuestion.explanation, effectiveLang)}
              </p>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0F766E] px-4 text-xs font-bold text-white hover:bg-[#115E59]"
              >
                <span>
                  {qIndex + 1 < lesson.quiz.length
                    ? 'Next Question'
                    : 'Finish Quiz'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {showHint && selectedIdx === null && (
            <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#B45309]">
              <strong>Hint:</strong> {pickText(activeQuestion.hint, effectiveLang)}
            </div>
          )}
        </section>
      )}

      {/* STEP 3: Lesson Complete Summary */}
      {step === 3 && (
        <section className="sabi-surface p-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">
            Lesson Saved Offline!
          </h2>
          <p className="mx-auto max-w-md text-sm text-[#475569]">
            {sessionAnswered > 0
              ? `You answered ${sessionCorrect} of ${sessionAnswered} quiz question${sessionAnswered === 1 ? '' : 's'} correctly. Your saved mastery is ${Math.round(latestProb * 100)}%.`
              : 'You completed the lesson steps. You can take the quiz anytime to record a mastery score.'}
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenReadingLab(lesson.id)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              <Mic className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
              <span>Practice Reading Passage</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0F766E] px-5 text-xs font-bold text-white hover:bg-[#115E59]"
            >
              <span>Return to My Lessons</span>
            </button>
          </div>
        </section>
      )}

      {/* Bottom Step Controls (Previous / Next / Complete) */}
      {step < 3 && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 text-xs font-bold text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Previous</span>
          </button>

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0F766E] px-5 text-xs font-bold text-white hover:bg-[#115E59]"
            >
              <span>Next: {STEP_LABELS[step + 1]}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCompleteLesson}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-5 text-xs font-bold text-white hover:bg-[#1E40AF]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Complete Lesson</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
