import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  BookOpen,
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

  const readinessPct = computeClassReadinessScore(
    activeClassId,
    allLessons,
    student.masteryMap
  );
  const recommendation = recommendNextLesson(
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
    <div className="space-y-9">
      {/* Calm Apple Hero */}
      <section className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6e6e73]">
            <span className="text-[#0071e3]">
              {LANGUAGES[language].nativeName} ({student.regionLabel})
            </span>
            {bridgeMode && (
              <>
                <span className="text-[#d2d2d7]">·</span>
                <span>{UI_STRINGS.bridgeLabel[language]}</span>
              </>
            )}
          </div>
          <h2 className="text-[clamp(24px,3.6vw,34px)] leading-[1.14] font-bold tracking-[-0.03em] text-[#1d1d1f]">
            {LANGUAGES[language].sampleGreeting}
          </h2>
          <p className="max-w-2xl text-[15px] leading-relaxed text-[#6e6e73]">
            {pickText(classDef.labelByLang, language)} ({classDef.ageRange}) —{' '}
            {pickText(classDef.nerdcFocus, language)}
          </p>
        </div>

        {/* Quiet Tabular Metrics */}
        <div className="flex shrink-0 items-center gap-6 rounded-[18px] bg-white px-5 py-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.05)]">
          <div>
            <div className="text-[11px] font-medium text-[#86868b]">
              {pickText(classDef.labelByLang, language)} ·{' '}
              {tr('bktReadiness', language)}
            </div>
            <div className="tabular text-2xl font-bold tracking-[-0.02em] text-[#1d1d1f]">
              {readinessPct}%
            </div>
          </div>
          <div className="h-8 w-px bg-black/[0.07]" />
          <div>
            <div className="text-[11px] font-medium text-[#86868b]">
              {tr('orfTarget', language)}
            </div>
            <div className="tabular text-xl font-semibold tracking-[-0.02em] text-[#1d1d1f]">
              {classDef.targetWcpmBenchmark}{' '}
              <span className="text-xs font-medium text-[#86868b]">WCPM</span>
            </div>
          </div>
        </div>
      </section>

      {/* Unified Class Selector Panel (One White Panel + Hairlines) */}
      <section className="apple-panel grid divide-y divide-black/[0.07] md:grid-cols-3 md:divide-x md:divide-y-0">
        {tiers.map((tier) => {
          const tierClasses = NERDC_CLASSES.filter((c) => c.tier === tier.id);
          return (
            <div key={tier.id} className="p-4 sm:p-5">
              <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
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
                      className={`min-h-[40px] rounded-full px-2.5 py-2 text-xs font-semibold transition ${
                        isSelected
                          ? 'bg-[#1d1d1f] text-white'
                          : 'bg-[#f5f5f7] text-[#424245] hover:bg-[#e8e8ed] hover:text-[#1d1d1f]'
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
      </section>

      {/* Signature Liquid-Glass CTA (Only Colored Block + Frosted Chip) */}
      {recommendation && (
        <section className="apple-cta relative overflow-hidden p-6 text-white sm:p-7">
          <div
            className="pointer-events-none absolute -top-12 -right-10 h-44 w-44 rounded-full bg-white/25 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-14 left-12 h-40 w-40 rounded-full bg-sky-300/25 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <div className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white">
                <Sparkles className="h-3.5 w-3.5" />
                {UI_STRINGS.recommendedNext[language]}
              </div>
              <h3 className="text-[clamp(18px,2.4vw,22px)] font-bold tracking-[-0.02em]">
                {pickText(recommendation.lesson.title, language)}
              </h3>
              {bridgeMode && language !== 'en' && (
                <p className="text-xs text-white/80">
                  {tr('englishExamBridgePrefix', language)}:{' '}
                  {recommendation.lesson.title.en}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onOpenLesson(recommendation.lesson.id)}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#1d1d1f] shadow-sm transition hover:bg-white/90"
            >
              <span>{UI_STRINGS.startLesson[language]}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* Unified NERDC Modules Panel List (Hairline Dividers, Zero Card Clutter) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">
            {pickText(classDef.labelByLang, language)} ·{' '}
            {tr('nerdcModulesTitle', language)}{' '}
            <span className="tabular font-normal text-[#86868b]">
              ({filteredLessons.length})
            </span>
          </h3>
          <div className="flex flex-wrap items-center rounded-full bg-[#e8e8ed] p-0.5">
            {(['all', 'math', 'basic-science', 'digital-tech'] as const).map(
              (fid) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => setSubjectFilter(fid)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    subjectFilter === fid
                      ? 'bg-white text-[#1d1d1f] shadow-xs'
                      : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                  }`}
                >
                  {pickText(SUBJECT_FILTER_LABELS[fid], language)}
                </button>
              )
            )}
          </div>
        </div>

        <div className="apple-panel divide-y divide-black/[0.07] overflow-hidden">
          {filteredLessons.map((lesson) => {
            const masteryState = student.masteryMap[lesson.id];
            const prob = masteryState?.probability ?? 0;
            const band = classifyMastery(prob, masteryState?.attempts ?? 0);
            const subj = SUBJECT_LABELS[lesson.subject];

            return (
              <article
                key={lesson.id}
                className="flex flex-col justify-between gap-4 p-5 transition hover:bg-[#fbfbfd] sm:flex-row sm:items-center sm:p-6"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#86868b]">
                    <span className="font-semibold text-[#424245]">
                      {pickText(subj, language)}
                    </span>
                    <span className="text-[#d2d2d7]">·</span>
                    <span className="font-mono text-[11px]">
                      {lesson.nerdcCode}
                    </span>
                    <span className="text-[#d2d2d7]">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {lesson.estimatedMinutes}m
                    </span>
                    <span className="text-[#d2d2d7]">·</span>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3 w-3" /> {lesson.quiz.length}{' '}
                      {tr('quizItemsSuffix', language)}
                    </span>
                    {lesson.isCustom && (
                      <span className="rounded-full bg-[#0071e3]/10 px-2 py-0.5 text-[11px] font-semibold text-[#0071e3]">
                        {tr('customSchoolBadge', language)}
                        {lesson.schoolLocation
                          ? ` · ${lesson.schoolLocation}`
                          : ''}
                      </span>
                    )}
                  </div>

                  <h4 className="text-[16px] font-semibold tracking-[-0.01em] text-[#1d1d1f]">
                    {pickText(lesson.title, language)}
                  </h4>

                  {bridgeMode && language !== 'en' && (
                    <p className="text-xs font-medium text-[#0066cc]">
                      {tr('englishExamBridgePrefix', language)}:{' '}
                      {lesson.title.en}
                    </p>
                  )}

                  <p className="max-w-2xl text-[13.5px] leading-relaxed text-[#6e6e73]">
                    {pickText(lesson.objective, language)}
                  </p>
                </div>

                {/* Right Mastery Meter + Action */}
                <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2.5">
                  <div className="w-36 space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#86868b]">
                        {tr('bktMasteryProb', language)}
                      </span>
                      <span className="tabular font-semibold text-[#1d1d1f]">
                        {band === 'not-started'
                          ? tr('newLabel', language)
                          : `${Math.round(prob * 100)}%`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8e8ed]">
                      <div
                        className="h-full rounded-full bg-[#0071e3] transition-all"
                        style={{
                          width: `${
                            band === 'not-started'
                              ? 0
                              : Math.max(8, Math.round(prob * 100))
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0066cc]"
                  >
                    {band === 'mastered' && (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>{UI_STRINGS.startLesson[language]}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
