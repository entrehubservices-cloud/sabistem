import React, { useEffect, useMemo, useState } from 'react';
import { Header, ActiveTab } from './components/Header';
import { CurriculumView } from './components/CurriculumView';
import { LessonPlayer } from './components/LessonPlayer';
import { ReadingLabView } from './components/ReadingLabView';
import { LexiconTranslatorView } from './components/LexiconTranslatorView';
import { TutorView } from './components/TutorView';
import { TeacherHubView } from './components/TeacherHubView';
import { StudentAssignmentsView } from './components/StudentAssignmentsView';
import { RegionSetupModal } from './components/RegionSetupModal';
import { ALL_LESSONS } from './data/nerdcCurriculum';
import { tr } from './data/uiTranslations';
import { DEFAULT_BKT_PARAMS, updateMastery } from './ai/bktEngine';
import {
  broadcastClassroomEvent,
  subscribeClassroomEvents,
} from './sync/offlinePackCodec';
import {
  SEED_ASSIGNMENTS,
  SEED_CUSTOM_LESSONS,
  SEED_STUDENTS,
  SEED_SUBMISSIONS,
  createPseudonymousProfile,
  importClassroomPackToDb,
  loadClassroomData,
  loadCustomMinorityTerms,
  loadProfiles,
  markAssignmentsSynced,
  saveActiveStudentId,
  saveAssignment,
  saveCustomLesson,
  saveCustomMinorityTerm,
  saveProfile,
  saveSubmission,
} from './storage/localDb';
import {
  AppRole,
  AssignmentSubmission,
  ClassId,
  CustomMinorityTerm,
  GeopoliticalZone,
  LanguageCode,
  Lesson,
  MinorityPackId,
  OfflineClassroomPack,
  OrfAttempt,
  PracticeAssignment,
  RegionalLanguageCode,
  StudentProfile,
} from './types/curriculum';

export const App: React.FC = () => {
  const [role, setRole] = useState<AppRole>('student');
  const [profiles, setProfiles] = useState<StudentProfile[]>(SEED_STUDENTS);
  const [activeStudentId, setActiveStudentId] = useState<string>(
    SEED_STUDENTS[0].id
  );
  const [customLessons, setCustomLessons] =
    useState<Lesson[]>(SEED_CUSTOM_LESSONS);
  const [assignments, setAssignments] =
    useState<PracticeAssignment[]>(SEED_ASSIGNMENTS);
  const [submissions, setSubmissions] =
    useState<AssignmentSubmission[]>(SEED_SUBMISSIONS);

  const [activeTab, setActiveTab] = useState<ActiveTab>('curriculum');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [lessonPracticeEnglish, setLessonPracticeEnglish] = useState(false);
  const [readingInitialLessonId, setReadingInitialLessonId] = useState<
    string | undefined
  >(undefined);
  const [regionModalOpen, setRegionModalOpen] = useState(false);
  const [customMinorityTerms, setCustomMinorityTerms] = useState<
    CustomMinorityTerm[]
  >([]);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const refreshClassroomData = async () => {
    const data = await loadClassroomData();
    setCustomLessons(data.customLessons);
    setAssignments(data.assignments);
    setSubmissions(data.submissions);
  };

  useEffect(() => {
    loadProfiles().then(({ profiles: loaded, activeId }) => {
      setProfiles(loaded);
      setActiveStudentId(activeId);
    });
    void loadCustomMinorityTerms().then(setCustomMinorityTerms);
    void refreshClassroomData();

    const unsub = subscribeClassroomEvents(() => {
      void refreshClassroomData();
    });
    return unsub;
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const combinedLessons = useMemo(
    () => [...ALL_LESSONS, ...customLessons],
    [customLessons]
  );

  const activeStudent =
    profiles.find((p) => p.id === activeStudentId) ?? profiles[0];

  const updateActiveStudent = (
    updater: (prev: StudentProfile) => StudentProfile
  ) => {
    setProfiles((prevList) =>
      prevList.map((p) => {
        if (p.id !== activeStudent.id) return p;
        const updated = updater(p);
        void saveProfile(updated);
        return updated;
      })
    );
  };

  const handleSelectLanguage = (lang: LanguageCode) => {
    updateActiveStudent((s) => ({ ...s, preferredLanguage: lang }));
  };

  const handleToggleBridge = () => {
    updateActiveStudent((s) => ({ ...s, bridgeMode: !s.bridgeMode }));
  };

  const handleSelectClass = (classId: ClassId) => {
    updateActiveStudent((s) => ({ ...s, classId }));
    setActiveLessonId(null);
  };

  const handleRecordQuizAnswer = (
    lessonId: string,
    isCorrect: boolean
  ): number => {
    const prevState = activeStudent.masteryMap[lessonId];
    const prior = prevState?.probability ?? DEFAULT_BKT_PARAMS.pInit;
    const nextProb = updateMastery(prior, isCorrect);

    updateActiveStudent((s) => {
      const existing = s.masteryMap[lessonId];
      return {
        ...s,
        masteryMap: {
          ...s.masteryMap,
          [lessonId]: {
            lessonId,
            probability: nextProb,
            attempts: (existing?.attempts ?? 0) + 1,
            correctCount: (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0),
            lastPracticedAt: new Date().toISOString(),
          },
        },
      };
    });

    return nextProb;
  };

  const handleSaveOrfAttempt = (attempt: OrfAttempt) => {
    updateActiveStudent((s) => ({
      ...s,
      orfHistory: [...s.orfHistory, attempt],
    }));
  };

  const handleSelectStudent = (studentId: string) => {
    setActiveStudentId(studentId);
    setActiveLessonId(null);
    void saveActiveStudentId(studentId);
  };

  const handleAddStudent = (params: {
    alias: string;
    stateName: string;
    classId: ClassId;
    registeredLocalLanguage: RegionalLanguageCode;
    minorityPackId: MinorityPackId;
  }) => {
    const created = createPseudonymousProfile({
      alias: params.alias,
      stateName: params.stateName,
      classId: params.classId,
      registeredLocalLanguage: params.registeredLocalLanguage,
      preferredLanguage: params.registeredLocalLanguage,
      minorityPackId: params.minorityPackId,
    });
    setProfiles((prev) => [...prev, created]);
    setActiveStudentId(created.id);
    void saveProfile(created);
    void saveActiveStudentId(created.id);
  };

  const handleSaveRegion = (update: {
    stateName: string;
    geopoliticalZone: GeopoliticalZone;
    regionLabel: string;
    registeredLocalLanguage: RegionalLanguageCode;
    minorityPackId: MinorityPackId;
  }) => {
    updateActiveStudent((s) => ({
      ...s,
      stateName: update.stateName,
      geopoliticalZone: update.geopoliticalZone,
      regionLabel: update.regionLabel,
      registeredLocalLanguage: update.registeredLocalLanguage,
      minorityPackId: update.minorityPackId,
      preferredLanguage: update.registeredLocalLanguage,
    }));
  };

  const handleAddCustomMinorityTerm = (term: CustomMinorityTerm) => {
    setCustomMinorityTerms((prev) => {
      const filtered = prev.filter(
        (t) => !(t.packId === term.packId && t.lexiconId === term.lexiconId)
      );
      return [...filtered, term];
    });
    void saveCustomMinorityTerm(term);
  };

  const handlePublishCustomLesson = (lesson: Lesson) => {
    setCustomLessons((prev) => {
      const filtered = prev.filter((x) => x.id !== lesson.id);
      return [...filtered, lesson];
    });
    void saveCustomLesson(lesson).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const handleCreateAssignment = (assignment: PracticeAssignment) => {
    setAssignments((prev) => [assignment, ...prev]);
    void saveAssignment(assignment).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const handleImportPack = (pack: OfflineClassroomPack) => {
    setCustomLessons((prev) => {
      const map = new Map(prev.map((l) => [l.id, l]));
      for (const cl of pack.customLessons) map.set(cl.id, cl);
      return Array.from(map.values());
    });
    setAssignments((prev) => {
      const map = new Map(prev.map((a) => [a.id, a]));
      for (const a of pack.assignments) map.set(a.id, a);
      return Array.from(map.values());
    });
    void importClassroomPackToDb(pack).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const handleSaveSubmission = (sub: AssignmentSubmission) => {
    setSubmissions((prev) => {
      const filtered = prev.filter((x) => x.id !== sub.id);
      return [sub, ...filtered];
    });
    void saveSubmission(sub).then(() => {
      broadcastClassroomEvent({ type: 'submission-updated' });
    });
  };

  const handleSyncBriefQueue = () => {
    void markAssignmentsSynced(assignments).then((updated) => {
      setAssignments(updated);
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const openLessonFromAnywhere = (
    lessonId: string,
    requireEnglish = false
  ) => {
    const found = combinedLessons.find((l) => l.id === lessonId);
    if (found) {
      updateActiveStudent((s) => ({ ...s, classId: found.classId }));
      setLessonPracticeEnglish(requireEnglish);
      setActiveLessonId(found.id);
      setRole('student');
      setActiveTab('curriculum');
    }
  };

  const openLesson = activeLessonId
    ? combinedLessons.find((l) => l.id === activeLessonId)
    : undefined;

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      <Header
        role={role}
        onChangeRole={(nextRole) => {
          setRole(nextRole);
          if (nextRole === 'teacher') {
            setActiveTab('teacher');
            setActiveLessonId(null);
          } else {
            if (activeTab === 'teacher') setActiveTab('curriculum');
            if (
              activeStudent.preferredLanguage !== 'en' &&
              activeStudent.preferredLanguage !==
                activeStudent.registeredLocalLanguage
            ) {
              handleSelectLanguage(activeStudent.registeredLocalLanguage);
            }
          }
        }}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'curriculum') setActiveLessonId(null);
        }}
        language={activeStudent.preferredLanguage}
        onChangeLanguage={handleSelectLanguage}
        bridgeMode={activeStudent.bridgeMode}
        onToggleBridge={handleToggleBridge}
        isOnline={isOnline}
        activeStudent={activeStudent}
        assignmentCount={assignments.length}
        onOpenRegionSetup={() => setRegionModalOpen(true)}
      />

      <main className="mx-auto max-w-[1080px] px-[22px] py-8">
        {role === 'teacher' ? (
          <TeacherHubView
            language={activeStudent.preferredLanguage}
            profiles={profiles}
            activeStudent={activeStudent}
            allLessons={combinedLessons}
            customLessons={customLessons}
            assignments={assignments}
            submissions={submissions}
            customMinorityTerms={customMinorityTerms}
            onSelectStudent={handleSelectStudent}
            onAddStudent={handleAddStudent}
            onPublishLesson={handlePublishCustomLesson}
            onCreateAssignment={handleCreateAssignment}
            onImportSubmission={handleSaveSubmission}
            onSyncBriefQueue={handleSyncBriefQueue}
            onAddCustomMinorityTerm={handleAddCustomMinorityTerm}
          />
        ) : (
          <>
            {activeTab === 'curriculum' && !openLesson && (
              <CurriculumView
                language={activeStudent.preferredLanguage}
                bridgeMode={activeStudent.bridgeMode}
                activeClassId={activeStudent.classId}
                onSelectClass={handleSelectClass}
                student={activeStudent}
                allLessons={combinedLessons}
                onOpenLesson={(id) => {
                  setLessonPracticeEnglish(false);
                  setActiveLessonId(id);
                }}
              />
            )}

            {activeTab === 'curriculum' && openLesson && (
              <LessonPlayer
                key={`${openLesson.id}-${lessonPracticeEnglish ? 'en' : 'loc'}`}
                lesson={openLesson}
                language={activeStudent.preferredLanguage}
                bridgeMode={activeStudent.bridgeMode}
                student={activeStudent}
                customMinorityTerms={customMinorityTerms}
                initialPracticeInEnglish={lessonPracticeEnglish}
                masteryState={activeStudent.masteryMap[openLesson.id]}
                onBack={() => setActiveLessonId(null)}
                onRecordQuizAnswer={handleRecordQuizAnswer}
                onOpenReadingLab={(lessonId) => {
                  setReadingInitialLessonId(lessonId);
                  setActiveTab('reading');
                }}
              />
            )}

            {activeTab === 'assignments' && (
              <StudentAssignmentsView
                language={activeStudent.preferredLanguage}
                bridgeMode={activeStudent.bridgeMode}
                student={activeStudent}
                allLessons={combinedLessons}
                assignments={assignments}
                submissions={submissions}
                onOpenAssignedLesson={(lessonId, reqEn) =>
                  openLessonFromAnywhere(lessonId, reqEn)
                }
                onImportPack={handleImportPack}
                onSubmitAssignment={handleSaveSubmission}
              />
            )}

            {activeTab === 'reading' && (
              <ReadingLabView
                language={activeStudent.preferredLanguage}
                bridgeMode={activeStudent.bridgeMode}
                activeClassId={activeStudent.classId}
                initialLessonId={readingInitialLessonId}
                student={activeStudent}
                onSaveOrfAttempt={handleSaveOrfAttempt}
              />
            )}

            {activeTab === 'lexicon' && (
              <LexiconTranslatorView
                language={activeStudent.preferredLanguage}
                student={activeStudent}
                customMinorityTerms={customMinorityTerms}
              />
            )}

            {activeTab === 'tutor' && (
              <TutorView
                language={activeStudent.preferredLanguage}
                activeClassId={activeStudent.classId}
                onOpenLesson={(id) => openLessonFromAnywhere(id, false)}
              />
            )}
          </>
        )}
      </main>

      <footer className="mt-14 border-t border-black/[0.07] py-6 text-center text-xs text-[#86868b]">
        <div className="mx-auto max-w-[1080px] px-[22px]">
          {tr('footerText', activeStudent.preferredLanguage)}
        </div>
      </footer>

      <RegionSetupModal
        isOpen={regionModalOpen}
        onClose={() => setRegionModalOpen(false)}
        activeStudent={activeStudent}
        language={activeStudent.preferredLanguage}
        onSaveRegion={handleSaveRegion}
      />
    </div>
  );
};

export default App;
