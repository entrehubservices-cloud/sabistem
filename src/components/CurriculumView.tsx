import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  BookOpen,
  Layers,
} from 'lucide-react';
import {
  CLASS_BY_ID,
  NERDC_CLASSES,
  SUBJECT_LABELS,
} from '../data/nerdcCurriculum';
import { LANGUAGES, UI_STRINGS, pickText } from '../data/languages';
import { SUBJECT_FILTER_LABELS, tr } from '../data/uiTranslations';
import {
  classifyMastery,
  computeClassReadinessScore,
  recommendNextLesson,
} from '../ai/bktEngine';
import {
  ClassId,
  EducationTier,
  LanguageCode,
  Lesson,
  StudentProfile,
  SubjectId,
} from '../types/curriculum';

interface CurriculumViewProps {
  language: LanguageCode;
  bridgeMode: boolean;
  activeClassId: ClassId;
  onSelectClass: (classId: ClassId) => void;
  student: StudentProfile;
  allLessons: Lesson[];
  onOpenLesson: (lessonId: string) => void;
}

export const CurriculumView: React.FC<CurriculumViewProps> = ({
  language,
  bridgeMode,
  activeClassId,
  onSelectClass,
  student,
  allLessons,
  onOpenLesson,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');

  const classDef = CLASS_BY_ID[activeClassId];
  const classLessons = allLessons.filter((l) => l.classId === activeClassId);
  const filteredLessons =
    subjectFilter === 'all'
      ? classLessons
      : classLessons.filter((l) => l.subject === subjectFilter);

  const recommendation = recommendNextLesson(
    activeClassId,
    allLessons,
    student.masteryMap
  );
  const readinessPct = computeClassReadinessScore(
    activeClassId,
    allLessons,
    student.masteryMap
  );

  const tiers: Array<{ id: EducationTier; title: string }> = [
    { id: 'lower-basic', title: tr('tierLower', language) },
    { id: 'middle-basic', title: tr('tierMiddle', language) },
    { id: 'upper-basic', title: tr('tierUpper', language) },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${LANGUAGES[language].badgeClass}`}>
                {LANGUAGES[language].nativeName} ({student.regionLabel})
              </span>
              {bridgeMode && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {UI_STRINGS.bridgeLabel[language]}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-stone-900 sm:text-2xl">
              {LANGUAGES[language].sampleGreeting}
            </h2>
            <p className="max-w-3xl text-sm text-stone-600">
              {pickText(classDef.labelByLang, language)} ({classDef.ageRange}) — {pickText(classDef.nerdcFocus, language)}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                {pickText(classDef.labelByLang, language)} • {tr('bktReadiness', language)}
              </div>
              <div className="text-2xl font-extrabold text-emerald-950">
                {readinessPct}%
              </div>
            </div>
            <div className="h-10 w-px bg-emerald-200" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                {tr('orfTarget', language)}
              </div>
              <div className="text-lg font-bold text-emerald-900">
                {classDef.targetWcpmBenchmark} WCPM
              </div>
            </div>
          </div>
        </div>

        {/* 9-Class NERDC Selector */}
        <div className="mt-5 grid gap-3 border-t border-stone-100 pt-4 md:grid-cols-3">
          {tiers.map((tier) => {
            const tierClasses = NERDC_CLASSES.filter((c) => c.tier === tier.id);
            return (
              <div
                key={tier.id}
                className="rounded-xl border border-stone-200 bg-stone-50/60 p-2.5"
              >
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  <Layers className="h-3.5 w-3.5 text-emerald-700" />
                  {tier.title}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {tierClasses.map((c) => {
                    const isSelected = c.id === activeClassId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onSelectClass(c.id)}
                        className={`rounded-lg px-2 py-2 text-xs font-bold transition ${
                          isSelected
                            ? 'bg-emerald-700 text-white shadow-xs'
                            : 'border border-stone-200 bg-white text-stone-700 hover:border-emerald-300 hover:bg-emerald-50'
                        }`}
                      >
                        {pickText(c.labelByLang, language)}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* AI BKT Recommendation Card */}
      {recommendation && (
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-800 to-teal-800 p-5 text-white shadow-sm sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-100">
              <Sparkles className="h-3.5 w-3.5" />
              {UI_STRINGS.recommendedNext[language]}
            </div>
            <h3 className="text-lg font-bold">
              {pickText(recommendation.lesson.title, language)}
            </h3>
            {bridgeMode && language !== 'en' && (
              <p className="text-xs text-emerald-100/90">
                {tr('englishExamBridgePrefix', language)}: {recommendation.lesson.title.en}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onOpenLesson(recommendation.lesson.id)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-stone-950 transition hover:bg-amber-300"
          >
            <span>{UI_STRINGS.startLesson[language]}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* Subject Filter + Lesson Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-stone-900">
            {pickText(classDef.labelByLang, language)} • {tr('nerdcModulesTitle', language)} ({filteredLessons.length})
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'math', 'basic-science', 'digital-tech'] as const).map((fid) => (
              <button
                key={fid}
                type="button"
                onClick={() => setSubjectFilter(fid)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  subjectFilter === fid
                    ? 'bg-stone-900 text-white'
                    : 'border border-stone-200 bg-white text-stone-600 hover:bg-stone-100'
                }`}
              >
                {pickText(SUBJECT_FILTER_LABELS[fid], language)}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {filteredLessons.map((lesson) => {
            const masteryState = student.masteryMap[lesson.id];
            const prob = masteryState?.probability ?? 0;
            const band = classifyMastery(prob, masteryState?.attempts ?? 0);
            const subj = SUBJECT_LABELS[lesson.subject];

            return (
              <article
                key={lesson.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs transition hover:border-emerald-300 hover:shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${subj.badgeClass}`}
                      >
                        {pickText(subj, language)}
                      </span>
                      {lesson.isCustom && (
                        <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                          {tr('customSchoolBadge', language)}
                          {lesson.schoolLocation ? ` • ${lesson.schoolLocation}` : ''}
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-[11px] font-medium text-stone-500">
                      {lesson.nerdcCode}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-lg font-bold text-stone-900">
                      {pickText(lesson.title, language)}
                    </h4>
                    {bridgeMode && language !== 'en' && (
                      <p className="mt-0.5 text-xs font-medium text-amber-800">
                        {tr('englishExamBridgePrefix', language)}: {lesson.title.en}
                      </p>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-stone-600">
                    {pickText(lesson.objective, language)}
                  </p>
                </div>

                <div className="mt-5 space-y-3 border-t border-stone-100 pt-4">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-stone-600">
                        {tr('bktMasteryProb', language)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-bold text-stone-900">
                        {band === 'mastered' && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        )}
                        {masteryState ? `${Math.round(prob * 100)}%` : tr('notStarted', language)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          band === 'mastered'
                            ? 'bg-emerald-600'
                            : band === 'approaching'
                              ? 'bg-blue-600'
                              : 'bg-amber-500'
                        }`}
                        style={{ width: `${Math.round(prob * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {lesson.estimatedMinutes} {tr('minutesShort', language)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" /> {tr('visualLabQuizMeta', language)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
                    >
                      <span>{UI_STRINGS.startLesson[language]}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
