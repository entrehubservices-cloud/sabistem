import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  FlaskConical,
  Mic,
  CheckSquare,
  Volume2,
  Lightbulb,
  CheckCircle2,
  XCircle,
  Languages,
} from 'lucide-react';
import {
  CustomMinorityTerm,
  LanguageCode,
  Lesson,
  StudentProfile,
  TopicMasteryState,
} from '../types/curriculum';
import { LEXICON_BY_ID } from '../data/stemLexicon';
import { SUBJECT_LABELS } from '../data/nerdcCurriculum';
import { LANGUAGES, UI_STRINGS, pickText } from '../data/languages';
import { getMinorityTerm } from '../data/minorityLanguagePacks';
import { tr } from '../data/uiTranslations';
import { StemLabRenderer } from './labs/StemLabRenderer';
import { LessonVisualAid } from './visuals/LessonVisualAid';
import { speakTextOffline } from '../ai/orfEngine';
import { DEFAULT_BKT_PARAMS } from '../ai/bktEngine';

interface LessonPlayerProps {
  lesson: Lesson;
  language: LanguageCode;
  bridgeMode: boolean;
  student: StudentProfile;
  customMinorityTerms?: CustomMinorityTerm[];
  initialPracticeInEnglish?: boolean;
  masteryState?: TopicMasteryState;
  onBack: () => void;
  onRecordQuizAnswer: (lessonId: string, isCorrect: boolean) => number;
  onOpenReadingLab: (lessonId: string) => void;
}

type LessonTab = 'concept' | 'lab' | 'reading' | 'quiz';

export const LessonPlayer: React.FC<LessonPlayerProps> = ({
  lesson,
  language,
  bridgeMode,
  student,
  customMinorityTerms = [],
  initialPracticeInEnglish = false,
  masteryState,
  onBack,
  onRecordQuizAnswer,
  onOpenReadingLab,
}) => {
  const [tab, setTab] = useState<LessonTab>('concept');
  const [qIndex, setQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [practiceInEnglish, setPracticeInEnglish] = useState(
    initialPracticeInEnglish
  );
  const [submittedResult, setSubmittedResult] = useState<{
    isCorrect: boolean;
    prevProb: number;
    nextProb: number;
  } | null>(null);

  const currentQuestion = lesson.quiz[qIndex];
  const currentProb = masteryState?.probability ?? DEFAULT_BKT_PARAMS.pInit;
  const subj = SUBJECT_LABELS[lesson.subject];

  // When a Hausa/Yoruba/Igbo learner activates "Practice in English", primary quiz/reading
  // text switches to English while keeping mother-tongue bridge & hints visible!
  const effectivePracticeLang: LanguageCode =
    practiceInEnglish && language !== 'en' ? 'en' : language;

  const handleCheckAnswer = () => {
    if (selectedOption === null || !currentQuestion) return;
    const isCorrect = selectedOption === currentQuestion.correctIndex;
    const prevProb = currentProb;
    const nextProb = onRecordQuizAnswer(lesson.id, isCorrect);
    setSubmittedResult({ isCorrect, prevProb, nextProb });
  };

  const handleNextQuestion = () => {
    setSelectedOption(null);
    setShowHint(false);
    setSubmittedResult(null);
    setQIndex((prev) => (prev + 1) % lesson.quiz.length);
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {tr('backToClasses', language)}
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${subj.badgeClass}`}>
              {pickText(subj, language)}
            </span>
            <span className="font-mono text-xs text-stone-500">
              {lesson.nerdcCode}
            </span>
          </div>
          <h2 className="text-xl font-bold text-stone-900">
            {pickText(lesson.title, language)}
          </h2>
          {bridgeMode && language !== 'en' && (
            <p className="text-xs font-medium text-amber-800">
              {tr('englishExamBridgePrefix', language)}: {lesson.title.en}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
            {tr('liveBktLabel', language)}
          </div>
          <div className="text-2xl font-extrabold text-emerald-950">
            {Math.round(currentProb * 100)}%
          </div>
        </div>
      </div>

      {/* Lesson Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'concept', label: tr('tabConcept', language), icon: <BookOpen className="h-4 w-4" /> },
            { id: 'lab', label: tr('tabLab', language), icon: <FlaskConical className="h-4 w-4" /> },
            { id: 'reading', label: tr('tabReading', language), icon: <Mic className="h-4 w-4" /> },
            { id: 'quiz', label: tr('tabQuiz', language), icon: <CheckSquare className="h-4 w-4" /> },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
              tab === t.id
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-100'
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: VISUAL AID + CONCEPT & BRIDGE */}
      {tab === 'concept' && (
        <div className="space-y-5">
          {/* Animated STEM Visual Aid for EVERY lesson */}
          <LessonVisualAid
            visualAid={lesson.visualAid}
            language={language}
            bridgeMode={bridgeMode}
            onOpenLab={() => setTab('lab')}
          />

          {lesson.sections.map((section) => (
            <div
              key={section.id}
              className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-stone-900">
                    {pickText(section.heading, language)}
                  </h3>
                  {bridgeMode && language !== 'en' && (
                    <p className="text-xs font-medium text-amber-800">
                      EN: {section.heading.en}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakTextOffline(pickText(section.explanation, language), language)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  <Volume2 className="h-4 w-4 text-emerald-700" />
                  {UI_STRINGS.listenAudio[language]}
                </button>
              </div>

              <div className={bridgeMode && language !== 'en' ? 'grid gap-4 md:grid-cols-2' : ''}>
                <div className="rounded-xl bg-stone-50 p-4 text-sm leading-relaxed text-stone-800">
                  {pickText(section.explanation, language)}
                </div>
                {bridgeMode && language !== 'en' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-sm leading-relaxed text-stone-800">
                    <div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-amber-800">
                      {tr('englishExamBridgePrefix', language)}
                    </div>
                    {section.explanation.en}
                  </div>
                )}
              </div>

              {section.formulaOrRule && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 font-mono text-sm font-bold text-blue-900">
                  {section.formulaOrRule}
                </div>
              )}

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950">
                <span className="font-bold">🇳🇬 {tr('nigerianContextLabel', language)} </span>
                {pickText(section.nigerianContext, language)}
              </div>
            </div>
          ))}

          {/* Key STEM Vocabulary Bridge Chips (Scoped to State Registered Language + English + Optional Minority Pack) */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <h4 className="mb-3 text-sm font-bold text-stone-900">
              {tr('keyVocabTitle', language)}
            </h4>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {lesson.keyTermIds.map((termId) => {
                const entry = LEXICON_BY_ID[termId];
                if (!entry) return null;
                const localCode = student.registeredLocalLanguage;
                const localLabel = LANGUAGES[localCode].name;
                const localTerm = pickText(entry.terms, localCode);
                const activeTerm = pickText(entry.terms, language);
                const minority = getMinorityTerm(
                  student.minorityPackId,
                  entry.id,
                  customMinorityTerms
                );
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => speakTextOffline(activeTerm, language)}
                    className="flex flex-col items-start rounded-xl border border-stone-200 bg-stone-50 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/50"
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="text-sm font-bold text-stone-900">
                        {activeTerm}
                      </span>
                      <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
                    </div>
                    <span className="mt-0.5 text-xs font-medium text-amber-800">
                      {language === 'en'
                        ? `${localLabel}: ${localTerm}`
                        : `EN: ${entry.terms.en}`}
                    </span>
                    {minority && (
                      <span className="mt-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-950">
                        {minority.packName}: {minority.term}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HANDS-ON STEM LAB */}
      {tab === 'lab' && (
        <StemLabRenderer
          labType={lesson.labType}
          language={language}
          bridgeMode={bridgeMode}
        />
      )}

      {/* TAB 3: READ-ALOUD LITERACY BRIDGE */}
      {tab === 'reading' && (
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          {language !== 'en' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <Languages className="h-4 w-4" />
                {tr('practiceInEnglishLabel', language)}
              </span>
              <button
                type="button"
                onClick={() => setPracticeInEnglish((v) => !v)}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                  practiceInEnglish
                    ? 'bg-emerald-700 text-white'
                    : 'border border-amber-300 bg-white text-amber-900'
                }`}
              >
                {practiceInEnglish ? tr('onLabel', language) : tr('offLabel', language)}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-stone-900">
                {lesson.readingPassage.title[effectivePracticeLang]}
              </h3>
              <p className="text-xs text-stone-500">
                {tr('targetBenchmarkLabel', language)}: {lesson.readingPassage.targetWcpm} WCPM
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                speakTextOffline(
                  pickText(lesson.readingPassage.text, effectivePracticeLang),
                  effectivePracticeLang
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <Volume2 className="h-4 w-4 text-emerald-700" /> {tr('modelPronunciation', language)}
            </button>
          </div>

          <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] p-5 text-base leading-relaxed font-medium text-stone-900">
            {pickText(lesson.readingPassage.text, effectivePracticeLang)}
          </div>

          {bridgeMode && language !== 'en' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-sm text-stone-800">
              <div className="mb-1 text-xs font-bold uppercase text-amber-800">
                {practiceInEnglish
                  ? tr('bridgeToggle', language)
                  : tr('englishExamBridgePrefix', language)}
              </div>
              {practiceInEnglish
                ? pickText(lesson.readingPassage.text, language)
                : lesson.readingPassage.text.en}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-1.5">
              {lesson.readingPassage.keyFocusWords.map((w) => (
                <span
                  key={w}
                  className="rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-700"
                >
                  {w}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onOpenReadingLab(lesson.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <Mic className="h-4 w-4" /> {tr('assessInReadingLab', language)}
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: ADAPTIVE BKT QUIZ */}
      {tab === 'quiz' && currentQuestion && (
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
          {language !== 'en' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <Languages className="h-4 w-4" />
                {tr('practiceInEnglishLabel', language)}
              </span>
              <button
                type="button"
                onClick={() => setPracticeInEnglish((v) => !v)}
                className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                  practiceInEnglish
                    ? 'bg-emerald-700 text-white'
                    : 'border border-amber-300 bg-white text-amber-900'
                }`}
              >
                {practiceInEnglish ? tr('onLabel', language) : tr('offLabel', language)}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-emerald-700">
              {tr('questionWord', language)} {qIndex + 1} {tr('ofWord', language)} {lesson.quiz.length}
            </span>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {UI_STRINGS.showHint[language]}
            </button>
          </div>

          <div>
            <h3 className="text-lg font-bold text-stone-900">
              {pickText(currentQuestion.prompt, effectivePracticeLang)}
            </h3>
            {bridgeMode && language !== 'en' && (
              <p className="mt-1 text-xs text-stone-500">
                {practiceInEnglish
                  ? `${language.toUpperCase()}: ${pickText(currentQuestion.prompt, language)}`
                  : `EN: ${currentQuestion.prompt.en}`}
              </p>
            )}
          </div>

          {showHint && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              💡 <strong>{tr('socraticHintPrefix', language)}</strong> {pickText(currentQuestion.hint, language)}
              {practiceInEnglish && language !== 'en' && (
                <div className="mt-1 opacity-80">EN: {currentQuestion.hint.en}</div>
              )}
            </div>
          )}

          <div className="space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectOption = idx === currentQuestion.correctIndex;
              let style =
                'border-stone-200 bg-stone-50 text-stone-800 hover:border-emerald-300';
              if (submittedResult) {
                if (isCorrectOption) {
                  style = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                } else if (isSelected) {
                  style = 'border-rose-400 bg-rose-50 text-rose-950';
                }
              } else if (isSelected) {
                style = 'border-emerald-700 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-700';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={submittedResult !== null}
                  onClick={() => setSelectedOption(idx)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left text-sm font-medium transition ${style}`}
                >
                  <div>
                    <div>{pickText(opt, effectivePracticeLang)}</div>
                    {bridgeMode && language !== 'en' && opt.en !== pickText(opt, language) && (
                      <div className="text-xs opacity-75">
                        {practiceInEnglish
                          ? `${language.toUpperCase()}: ${pickText(opt, language)}`
                          : `EN: ${opt.en}`}
                      </div>
                    )}
                  </div>
                  {submittedResult && isCorrectOption && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  )}
                  {submittedResult && isSelected && !isCorrectOption && (
                    <XCircle className="h-5 w-5 text-rose-600" />
                  )}
                </button>
              );
            })}
          </div>

          {submittedResult && (
            <div
              className={`rounded-xl border p-4 text-sm ${
                submittedResult.isCorrect
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                  : 'border-amber-200 bg-amber-50 text-amber-950'
              }`}
            >
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2 font-bold">
                <span>
                  {submittedResult.isCorrect
                    ? `✅ ${tr('correctMasteryMsg', language)}`
                    : tr('incorrectMasteryMsg', language)}
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-stone-800">
                  BKT P(L): {Math.round(submittedResult.prevProb * 100)}% →{' '}
                  {Math.round(submittedResult.nextProb * 100)}%
                </span>
              </div>
              <p className="text-xs leading-relaxed">
                {pickText(currentQuestion.explanation, language)}
              </p>
              {practiceInEnglish && language !== 'en' && (
                <p className="mt-1 text-xs opacity-80">
                  EN: {currentQuestion.explanation.en}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            {submittedResult === null ? (
              <button
                type="button"
                disabled={selectedOption === null}
                onClick={handleCheckAnswer}
                className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-40"
              >
                {UI_STRINGS.checkAnswer[language]}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNextQuestion}
                className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-stone-800"
              >
                {tr('nextQuestionBtn', language)}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
