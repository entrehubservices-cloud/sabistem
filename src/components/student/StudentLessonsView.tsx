import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Bot,
  CheckCircle2,
  Mic,
  Play,
} from 'lucide-react';
import { CLASS_BY_ID } from '../../data/nerdcCurriculum';
import { pickText } from '../../data/languages';
import {
  SUBJECT_DISPLAY,
  getLessonHierarchyMeta,
} from '../../data/teacherGuides';
import { getAssignedLessonsForStudent } from '../../data/accessControl';
import { ReadingLabView } from '../ReadingLabView';
import { LexiconTranslatorView } from '../LexiconTranslatorView';
import { TutorView } from '../TutorView';
import {
  CustomMinorityTerm,
  LanguageCode,
  Lesson,
  OrfAttempt,
  PracticeAssignment,
  StudentProfile,
  SubjectId,
} from '../../types/curriculum';

interface StudentLessonsViewProps {
  student: StudentProfile;
  language: LanguageCode;
  bridgeMode: boolean;
  allLessons: Lesson[];
  assignments: PracticeAssignment[];
  customMinorityTerms: CustomMinorityTerm[];
  initialTool?: 'assigned' | 'reading' | 'glossary' | 'helper';
  readingInitialLessonId?: string;
  onOpenLesson: (lessonId: string) => void;
  onSaveOrfAttempt: (attempt: OrfAttempt) => void;
}

export const StudentLessonsView: React.FC<StudentLessonsViewProps> = ({
  student,
  language,
  bridgeMode,
  allLessons,
  assignments,
  customMinorityTerms,
  initialTool = 'assigned',
  readingInitialLessonId,
  onOpenLesson,
  onSaveOrfAttempt,
}) => {
  const [subView, setSubView] = useState<
    'assigned' | 'reading' | 'glossary' | 'helper'
  >(initialTool);
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');

  const classDef = CLASS_BY_ID[student.classId];
  const assignedLessons = useMemo(
    () => getAssignedLessonsForStudent(student, assignments, allLessons),
    [student, assignments, allLessons]
  );

  const availableSubjects = useMemo(() => {
    const set = new Set<SubjectId>();
    for (const l of assignedLessons) set.add(l.subject);
    return Array.from(set);
  }, [assignedLessons]);

  const filteredLessons =
    subjectFilter === 'all'
      ? assignedLessons
      : assignedLessons.filter((l) => l.subject === subjectFilter);

  const groupedBySubject = useMemo(() => {
    const groups = new Map<SubjectId, Lesson[]>();
    for (const lesson of filteredLessons) {
      const list = groups.get(lesson.subject) ?? [];
      list.push(lesson);
      groups.set(lesson.subject, list);
    }
    return Array.from(groups.entries());
  }, [filteredLessons]);

  const progressMap = student.lessonProgressMap ?? {};

  return (
    <div className="space-y-5">
      <section className="sabi-surface p-5">
        <h1 className="text-xl font-bold text-[#0F172A]">
          My Lessons ({pickText(classDef.labelByLang, language)})
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Only lessons assigned to your class by your teacher appear here. Everything works offline.
        </p>

        {/* Focused Tool Switcher */}
        <div
          className="mt-4 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Lesson workspace sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'assigned'}
            onClick={() => setSubView('assigned')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              subView === 'assigned'
                ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Assigned Lessons ({assignedLessons.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subView === 'reading'}
            onClick={() => setSubView('reading')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              subView === 'reading'
                ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
            }`}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Reading Practice</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subView === 'glossary'}
            onClick={() => setSubView('glossary')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              subView === 'glossary'
                ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
            }`}
          >
            <BookMarked className="h-4 w-4" aria-hidden="true" />
            <span>Word Book</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subView === 'helper'}
            onClick={() => setSubView('helper')}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
              subView === 'helper'
                ? 'border-[#0F766E] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#CBD5E1] bg-white text-[#334155] hover:bg-[#F8FAFC]'
            }`}
          >
            <Bot className="h-4 w-4" aria-hidden="true" />
            <span>Study Helper</span>
          </button>
        </div>
      </section>

      {subView === 'assigned' && (
        <div className="space-y-4">
          {availableSubjects.length > 1 && (
            <div className="flex flex-wrap gap-2" aria-label="Filter by subject">
              <button
                type="button"
                onClick={() => setSubjectFilter('all')}
                className={`min-h-[44px] rounded-full border px-4 text-xs font-semibold ${
                  subjectFilter === 'all'
                    ? 'border-[#0F766E] bg-[#0F766E] text-white'
                    : 'border-[#CBD5E1] bg-white text-[#334155]'
                }`}
              >
                All Subjects
              </button>
              {availableSubjects.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubjectFilter(sub)}
                  className={`min-h-[44px] rounded-full border px-4 text-xs font-semibold ${
                    subjectFilter === sub
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#CBD5E1] bg-white text-[#334155]'
                  }`}
                >
                  {SUBJECT_DISPLAY[sub]}
                </button>
              ))}
            </div>
          )}

          {groupedBySubject.length === 0 ? (
            <div className="sabi-surface p-6 text-center text-sm text-[#475569]">
              No lessons are assigned to {classDef.label} yet. Once your teacher assigns lessons or shares a `SABI-PACK`, they will appear here in topic order.
            </div>
          ) : (
            groupedBySubject.map(([subjectId, lessons]) => (
              <section key={subjectId} className="sabi-surface p-5 space-y-3">
                <h2 className="text-base font-bold text-[#0F172A]">
                  {SUBJECT_DISPLAY[subjectId]}
                </h2>

                <ol className="space-y-3">
                  {lessons.map((lesson, idx) => {
                    const meta = getLessonHierarchyMeta(lesson);
                    const prog = progressMap[lesson.id];
                    const mastery = student.masteryMap[lesson.id];
                    const isDone =
                      prog?.completed || (mastery?.probability ?? 0) >= 0.85;
                    const masteryPct =
                      mastery && mastery.attempts > 0
                        ? Math.round(mastery.probability * 100)
                        : null;

                    return (
                      <li
                        key={lesson.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                            <span className="rounded bg-white px-2 py-0.5 font-semibold text-[#0F766E] ring-1 ring-[#E2E8F0]">
                              Lesson {idx + 1} · Term {meta.term}
                            </span>
                            <span>{meta.topic}</span>
                            <span>· {lesson.estimatedMinutes} min</span>
                          </div>
                          <h3 className="text-base font-bold text-[#0F172A]">
                            {pickText(lesson.title, language)}
                          </h3>
                          {bridgeMode && language !== 'en' && (
                            <p className="text-xs text-[#475569]">
                              English: {lesson.title.en}
                            </p>
                          )}
                          {masteryPct !== null && (
                            <p className="text-xs font-semibold text-[#0F766E]">
                              Saved quiz mastery: {masteryPct}%
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenLesson(lesson.id)}
                          className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                            isDone
                              ? 'border border-[#15803D] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                              : 'bg-[#0F766E] text-white hover:bg-[#115E59]'
                          }`}
                        >
                          {isDone ? (
                            <>
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              <span>Review</span>
                            </>
                          ) : prog && prog.currentStep > 0 ? (
                            <>
                              <Play className="h-4 w-4" aria-hidden="true" />
                              <span>Resume (Step {prog.currentStep + 1})</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4" aria-hidden="true" />
                              <span>Start Lesson</span>
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))
          )}
        </div>
      )}

      {subView === 'reading' && (
        <ReadingLabView
          language={language}
          bridgeMode={bridgeMode}
          activeClassId={student.classId}
          initialLessonId={readingInitialLessonId}
          student={student}
          onSaveOrfAttempt={onSaveOrfAttempt}
        />
      )}

      {subView === 'glossary' && (
        <LexiconTranslatorView
          language={language}
          student={student}
          customMinorityTerms={customMinorityTerms}
        />
      )}

      {subView === 'helper' && (
        <TutorView
          language={language}
          activeClassId={student.classId}
          onOpenLesson={(id) => onOpenLesson(id)}
        />
      )}
    </div>
  );
};
