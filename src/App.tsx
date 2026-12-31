import React, { useEffect, useMemo, useState } from 'react';
import { Header, ActiveTab } from './components/Header';
import { CurriculumView } from './components/CurriculumView';
import { LessonPlayer } from './components/LessonPlayer';
import { ReadingLabView } from './components/ReadingLabView';
import { LexiconTranslatorView } from './components/LexiconTranslatorView';
import { TutorView } from './components/TutorView';
import { TeacherHubView } from './components/TeacherHubView';
import { TeacherLoginView } from './components/teacher/TeacherLoginView';
import { StudentAssignmentsView } from './components/StudentAssignmentsView';
import { ALL_LESSONS } from './data/nerdcCurriculum';
import { getStateInfo } from './data/nigeriaRegions';
import { tr } from './data/uiTranslations';
import { DEFAULT_BKT_PARAMS, updateMastery } from './ai/bktEngine';
import {
  broadcastClassroomEvent,
  subscribeClassroomEvents,
} from './sync/offlinePackCodec';
import {
  getValidTeacherSession,
  isTeacherEnrolled,
  lockTeacherSession,
  touchTeacherSessionActivity,
} from './auth/teacherAuth';
import {
  DEFAULT_CLASSROOM_ENV,
  SEED_ASSIGNMENTS,
  SEED_CUSTOM_LESSONS,
  SEED_STUDENTS,
  SEED_SUBMISSIONS,
  createPseudonymousProfile,
  importClassroomPackToDb,
  loadClassroomData,
  loadClassroomEnvironment,
  loadCustomMinorityTerms,
  loadProfiles,
  markAssignmentsSynced,
  saveActiveStudentId,
  saveAssignment,
  saveClassroomEnvironment,
  saveCustomLesson,
  saveCustomMinorityTerm,
  saveProfile,
  saveSubmission,
} from './storage/localDb';
import {
  AppRole,
  AssignmentSubmission,
  ClassId,
  ClassroomEnvironmentConfig,
  CustomMinorityTerm,
  LanguageCode,
  Lesson,
  MinorityPackId,
  OfflineClassroomPack,
  OrfAttempt,
  PracticeAssignment,
  RegionalLanguageCode,
  StudentProfile,
} from './types/curriculum';

const VALID_CLASSES: ClassId[] = [
  'p1',
  'p2',
  'p3',
  'p4',
  'p5',
  'p6',
  'jss1',
  'jss2',
  'jss3',
];

function detectPortalFromLocation(): AppRole {
  if (typeof window === 'undefined') return 'student';
  return window.location.pathname.toLowerCase().startsWith('/teacher')
    ? 'teacher'
    : 'student';
}

export const App: React.FC = () => {
  const [role, setRole] = useState<AppRole>(() => detectPortalFromLocation());
  const [teacherAuthed, setTeacherAuthed] = useState<boolean>(
    () => getValidTeacherSession() !== null
  );
  const [classroomEnv, setClassroomEnv] = useState<ClassroomEnvironmentConfig>(
    DEFAULT_CLASSROOM_ENV
  );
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
  const [customMinorityTerms, setCustomMinorityTerms] = useState<
    CustomMinorityTerm[]
  >([]);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const navigatePortal = (nextRole: AppRole) => {
    const targetPath = nextRole === 'teacher' ? '/teacher' : '/';
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRole(nextRole);
    setActiveLessonId(null);
    if (nextRole === 'student') {
      setActiveTab('curriculum');
    }
  };

  const ensureActiveTeacherSession = (): boolean => {
    const valid = getValidTeacherSession() !== null;
    if (!valid) {
      setTeacherAuthed(false);
    }
    return valid;
  };

  useEffect(() => {
    const onPopState = () => {
      const nextRole = detectPortalFromLocation();
      setRole(nextRole);
      if (nextRole === 'teacher') {
        setTeacherAuthed(getValidTeacherSession() !== null);
      }
      setActiveLessonId(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Automatic 15-minute inactivity session lock & visibility re-check for Teacher Portal
  useEffect(() => {
    if (!teacherAuthed) return;

    let lastTouch = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - lastTouch < 15_000) return;
      lastTouch = now;
      if (!touchTeacherSessionActivity(now)) {
        setTeacherAuthed(false);
      }
    };

    const onCheckExpiry = () => {
      if (getValidTeacherSession() === null) {
        setTeacherAuthed(false);
      }
    };

    window.addEventListener('pointerdown', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity);
    document.addEventListener('visibilitychange', onCheckExpiry);
    const watchdog = window.setInterval(onCheckExpiry, 15_000);

    return () => {
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
      document.removeEventListener('visibilitychange', onCheckExpiry);
      window.clearInterval(watchdog);
    };
  }, [teacherAuthed]);

  const reloadAllStateFromStorage = async () => {
    const [{ profiles: loaded, activeId }, env, data, terms] = await Promise.all([
      loadProfiles(),
      loadClassroomEnvironment(),
      loadClassroomData(),
      loadCustomMinorityTerms(),
    ]);
    setProfiles(loaded);
    setActiveStudentId(activeId);
    setClassroomEnv(env);
    setCustomLessons(data.customLessons);
    setAssignments(data.assignments);
    setSubmissions(data.submissions);
    setCustomMinorityTerms(terms);
  };

  const refreshClassroomData = async () => {
    const [data, env] = await Promise.all([
      loadClassroomData(),
      loadClassroomEnvironment(),
    ]);
    setCustomLessons(data.customLessons);
    setAssignments(data.assignments);
    setSubmissions(data.submissions);
    setClassroomEnv(env);
  };

  useEffect(() => {
    Promise.all([
      loadProfiles(),
      loadClassroomEnvironment(),
      isTeacherEnrolled(),
    ]).then(([{ profiles: loaded, activeId }, loadedEnv, enrolledOnDevice]) => {
      // Only allow URL query params (?state=Kano&classes=p6) to initialize student-only tablets
      // that do NOT have a local enrolled teacher account, preventing URL tampering on shared teacher devices.
      let resolvedEnv = loadedEnv;
      if (typeof window !== 'undefined' && !enrolledOnDevice) {
        const qs = new URLSearchParams(window.location.search);
        const stateParam = qs.get('state');
        const classesParam = qs.get('classes');
        if (stateParam || classesParam) {
          const info = stateParam ? getStateInfo(stateParam) : null;
          const parsedClasses = classesParam
            ? classesParam
                .split(',')
                .map((x) => x.trim().toLowerCase() as ClassId)
                .filter((c) => VALID_CLASSES.includes(c))
            : [];
          resolvedEnv = {
            ...loadedEnv,
            ...(info
              ? {
                  stateName: info.state,
                  geopoliticalZone: info.zone,
                  regionLabel: `${info.state} • ${info.zoneLabel}`,
                  registeredLocalLanguage: info.defaultLang,
                  minorityPackId: info.suggestedMinorityPacks[0] ?? 'none',
                }
              : {}),
            ...(parsedClasses.length > 0
              ? { assignedClasses: parsedClasses }
              : {}),
          };
          void saveClassroomEnvironment(resolvedEnv);
        }
      }
      setClassroomEnv(resolvedEnv);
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

  const rawActiveStudent =
    profiles.find((p) => p.id === activeStudentId) ?? profiles[0];

  // Propagate Teacher's Classroom Environment to Students under their jurisdiction
  const activeStudent: StudentProfile = useMemo(() => {
    if (role === 'teacher') return rawActiveStudent;
    const validClassId = classroomEnv.assignedClasses.includes(
      rawActiveStudent.classId
    )
      ? rawActiveStudent.classId
      : classroomEnv.assignedClasses[0];
    const validLang: LanguageCode =
      rawActiveStudent.preferredLanguage === 'en'
        ? 'en'
        : classroomEnv.registeredLocalLanguage;
    return {
      ...rawActiveStudent,
      stateName: classroomEnv.stateName,
      geopoliticalZone: classroomEnv.geopoliticalZone,
      regionLabel: classroomEnv.regionLabel,
      registeredLocalLanguage: classroomEnv.registeredLocalLanguage,
      minorityPackId: classroomEnv.minorityPackId,
      classId: validClassId,
      preferredLanguage: validLang,
    };
  }, [role, rawActiveStudent, classroomEnv]);

  const updateActiveStudent = (
    updater: (prev: StudentProfile) => StudentProfile
  ) => {
    setProfiles((prevList) =>
      prevList.map((p) => {
        if (p.id !== rawActiveStudent.id) return p;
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

  const handleSaveClassroomEnv = (nextEnv: ClassroomEnvironmentConfig) => {
    if (!ensureActiveTeacherSession()) return;
    setClassroomEnv(nextEnv);
    // Sync all profiles' preferred local language & class under jurisdiction cleanly
    setProfiles((prev) =>
      prev.map((p) => {
        const updated: StudentProfile = {
          ...p,
          stateName: nextEnv.stateName,
          geopoliticalZone: nextEnv.geopoliticalZone,
          regionLabel: nextEnv.regionLabel,
          registeredLocalLanguage: nextEnv.registeredLocalLanguage,
          minorityPackId: nextEnv.minorityPackId,
          classId: nextEnv.assignedClasses.includes(p.classId)
            ? p.classId
            : nextEnv.assignedClasses[0],
          preferredLanguage:
            p.preferredLanguage === 'en'
              ? 'en'
              : nextEnv.registeredLocalLanguage,
        };
        void saveProfile(updated);
        return updated;
      })
    );
    void saveClassroomEnvironment(nextEnv).then(() => {
      broadcastClassroomEvent({ type: 'env-updated' });
    });
  };

  const handleRecordQuizAnswer = (
    lessonId: string,
    isCorrect: boolean
  ): number => {
    const prevState = rawActiveStudent.masteryMap[lessonId];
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
    if (!ensureActiveTeacherSession()) return;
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
    if (!ensureActiveTeacherSession()) return;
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

  const handleAddCustomMinorityTerm = (term: CustomMinorityTerm) => {
    if (!ensureActiveTeacherSession()) return;
    setCustomMinorityTerms((prev) => {
      const filtered = prev.filter(
        (t) => !(t.packId === term.packId && t.lexiconId === term.lexiconId)
      );
      return [...filtered, term];
    });
    void saveCustomMinorityTerm(term);
  };

  const handlePublishCustomLesson = (lesson: Lesson) => {
    if (!ensureActiveTeacherSession()) return;
    setCustomLessons((prev) => {
      const filtered = prev.filter((x) => x.id !== lesson.id);
      return [...filtered, lesson];
    });
    void saveCustomLesson(lesson).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const handleCreateAssignment = (assignment: PracticeAssignment) => {
    if (!ensureActiveTeacherSession()) return;
    setAssignments((prev) => [assignment, ...prev]);
    void saveAssignment(assignment).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const handleImportPack = (pack: OfflineClassroomPack) => {
    // Student pack import: only update local classroom environment if no local teacher is enrolled on this device
    void isTeacherEnrolled().then((enrolledOnDevice) => {
      const packToPersist: OfflineClassroomPack = enrolledOnDevice
        ? { ...pack, environment: undefined }
        : pack;
      if (packToPersist.environment) {
        setClassroomEnv(packToPersist.environment);
      }
      setCustomLessons((prev) => {
        const map = new Map(prev.map((l) => [l.id, l]));
        for (const cl of packToPersist.customLessons) map.set(cl.id, cl);
        return Array.from(map.values());
      });
      setAssignments((prev) => {
        const map = new Map(prev.map((a) => [a.id, a]));
        for (const a of packToPersist.assignments) map.set(a.id, a);
        return Array.from(map.values());
      });
      void importClassroomPackToDb(packToPersist).then(() => {
        broadcastClassroomEvent({ type: 'pack-updated' });
      });
    });
  };

  const handleSaveStudentSubmission = (sub: AssignmentSubmission) => {
    setSubmissions((prev) => {
      const filtered = prev.filter((x) => x.id !== sub.id);
      return [sub, ...filtered];
    });
    void saveSubmission(sub).then(() => {
      broadcastClassroomEvent({ type: 'submission-updated' });
    });
  };

  const handleImportTeacherSubmission = (sub: AssignmentSubmission) => {
    if (!ensureActiveTeacherSession()) return;
    handleSaveStudentSubmission(sub);
  };

  const handleSyncBriefQueue = () => {
    if (!ensureActiveTeacherSession()) return;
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
      setActiveTab('curriculum');
    }
  };

  // Dedicated Teacher Portal Login Gate on /teacher (fail-closed if session expired)
  const sessionStillValid =
    role === 'teacher' && teacherAuthed && getValidTeacherSession() !== null;

  if (role === 'teacher' && !sessionStillValid) {
    return (
      <TeacherLoginView
        currentEnv={classroomEnv}
        onAuthenticated={(updatedEnv) => {
          setTeacherAuthed(true);
          if (updatedEnv) {
            handleSaveClassroomEnv(updatedEnv);
          }
        }}
        onAfterFactoryReset={reloadAllStateFromStorage}
        onGoToStudentPortal={() => navigatePortal('student')}
      />
    );
  }

  const openLesson = activeLessonId
    ? combinedLessons.find((l) => l.id === activeLessonId)
    : undefined;

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      <Header
        role={role}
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
        classroomEnv={classroomEnv}
        assignmentCount={assignments.length}
        onOpenStudentPortal={() => navigatePortal('student')}
        onTeacherSignOut={() => {
          lockTeacherSession();
          setTeacherAuthed(false);
        }}
      />

      <main className="mx-auto max-w-[1080px] px-[22px] py-8">
        {role === 'teacher' ? (
          <TeacherHubView
            language={activeStudent.preferredLanguage}
            classroomEnv={classroomEnv}
            profiles={profiles}
            activeStudent={activeStudent}
            allLessons={combinedLessons}
            customLessons={customLessons}
            assignments={assignments}
            submissions={submissions}
            customMinorityTerms={customMinorityTerms}
            onSaveEnvironment={handleSaveClassroomEnv}
            onOpenStudentPortal={() => navigatePortal('student')}
            onSelectStudent={handleSelectStudent}
            onAddStudent={handleAddStudent}
            onPublishLesson={handlePublishCustomLesson}
            onCreateAssignment={handleCreateAssignment}
            onImportSubmission={handleImportTeacherSubmission}
            onSyncBriefQueue={handleSyncBriefQueue}
            onAddCustomMinorityTerm={handleAddCustomMinorityTerm}
            onVerifySession={ensureActiveTeacherSession}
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
                classroomEnv={classroomEnv}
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
                onSubmitAssignment={handleSaveStudentSubmission}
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
        <div className="mx-auto flex max-w-[1080px] flex-wrap items-center justify-between gap-2 px-[22px]">
          <span>{tr('footerText', activeStudent.preferredLanguage)}</span>
          {role === 'student' && (
            <button
              type="button"
              onClick={() => navigatePortal('teacher')}
              className="font-medium text-[#6e6e73] transition hover:text-[#1d1d1f]"
            >
              Teacher Portal (/teacher) →
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};

export default App;
