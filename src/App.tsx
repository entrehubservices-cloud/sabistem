import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Home,
  LayoutDashboard,
  Library,
  Settings,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import { AppShell, NavItem } from './components/AppShell';
import { LessonPlayer } from './components/LessonPlayer';
import { TeacherLoginView } from './components/teacher/TeacherLoginView';
import { StudentHomeView } from './components/student/StudentHomeView';
import { StudentLessonsView } from './components/student/StudentLessonsView';
import { StudentProgressView } from './components/student/StudentProgressView';
import { StudentProfileView } from './components/student/StudentProfileView';
import { TeacherDashboardView } from './components/teacher/TeacherDashboardView';
import { TeacherClassesView } from './components/teacher/TeacherClassesView';
import { TeacherLessonLibraryView } from './components/teacher/TeacherLessonLibraryView';
import { TeacherReportsView } from './components/teacher/TeacherReportsView';
import { TeacherSettingsView } from './components/teacher/TeacherSettingsView';
import { ALL_LESSONS } from './data/nerdcCurriculum';
import { getStateInfo } from './data/nigeriaRegions';
import { DEFAULT_BKT_PARAMS, updateMastery } from './ai/bktEngine';
import {
  canStudentAccessLesson,
  isClassAuthorizedForTeacher,
  mergeUniqueAssignments,
  mergeUniqueLessons,
  mergeUniqueSubmissions,
} from './data/accessControl';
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

type StudentNavId = 'home' | 'lessons' | 'progress' | 'profile';
type TeacherNavId = 'dashboard' | 'classes' | 'library' | 'reports' | 'settings';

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
  const [customMinorityTerms, setCustomMinorityTerms] = useState<
    CustomMinorityTerm[]
  >([]);

  const [studentNav, setStudentNav] = useState<StudentNavId>('home');
  const [teacherNav, setTeacherNav] = useState<TeacherNavId>('dashboard');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [lessonPracticeEnglish, setLessonPracticeEnglish] = useState(false);
  const [lessonsInitialTool, setLessonsInitialTool] = useState<
    'assigned' | 'reading' | 'glossary' | 'helper'
  >('assigned');
  const [readingInitialLessonId, setReadingInitialLessonId] = useState<
    string | undefined
  >(undefined);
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
      setStudentNav('home');
    } else {
      setTeacherAuthed(getValidTeacherSession() !== null);
    }
  };

  const ensureActiveTeacherSession = (): boolean => {
    const valid = getValidTeacherSession() !== null;
    if (!valid) setTeacherAuthed(false);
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

  // Automatic 15-minute inactivity session lock for Teacher Portal
  useEffect(() => {
    if (!teacherAuthed) return;
    let lastTouch = 0;
    const onActivity = () => {
      const now = Date.now();
      if (now - lastTouch < 15_000) return;
      lastTouch = now;
      if (!touchTeacherSessionActivity(now)) setTeacherAuthed(false);
    };
    const onCheckExpiry = () => {
      if (getValidTeacherSession() === null) setTeacherAuthed(false);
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

  const handleStepProgress = (
    lessonId: string,
    stepIndex: number,
    completed: boolean
  ) => {
    updateActiveStudent((s) => ({
      ...s,
      lessonProgressMap: {
        ...(s.lessonProgressMap ?? {}),
        [lessonId]: {
          currentStep: stepIndex,
          completed: completed || Boolean(s.lessonProgressMap?.[lessonId]?.completed),
          completedAt: completed
            ? new Date().toISOString()
            : s.lessonProgressMap?.[lessonId]?.completedAt,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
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

  // Data-layer guard: students can ONLY open lessons assigned to their class
  const openAssignedLessonForStudent = (
    lessonId: string,
    requireEnglish = false
  ) => {
    if (!canStudentAccessLesson(activeStudent, lessonId, assignments)) {
      return;
    }
    setLessonPracticeEnglish(requireEnglish);
    setActiveLessonId(lessonId);
    setStudentNav('lessons');
  };

  // Teacher-guarded handlers (verified active PBKDF2 session + authorized classes)
  const handleSaveClassroomEnv = (nextEnv: ClassroomEnvironmentConfig) => {
    if (!ensureActiveTeacherSession()) return;
    setClassroomEnv(nextEnv);
    setProfiles((prev) =>
      prev.map((p) => {
        const updated: StudentProfile = {
          ...p,
          stateName: nextEnv.stateName,
          geopoliticalZone: nextEnv.geopoliticalZone,
          regionLabel: nextEnv.regionLabel,
          registeredLocalLanguage: nextEnv.registeredLocalLanguage,
          minorityPackId: nextEnv.minorityPackId,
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

  const handleAddStudent = (params: {
    alias: string;
    stateName: string;
    classId: ClassId;
    registeredLocalLanguage: RegionalLanguageCode;
    minorityPackId: MinorityPackId;
  }) => {
    if (!ensureActiveTeacherSession()) return;
    if (!isClassAuthorizedForTeacher(params.classId, classroomEnv)) return;
    const created = createPseudonymousProfile({
      alias: params.alias,
      stateName: params.stateName,
      classId: params.classId,
      registeredLocalLanguage: params.registeredLocalLanguage,
      preferredLanguage: params.registeredLocalLanguage,
      minorityPackId: params.minorityPackId,
    });
    setProfiles((prev) => [...prev, created]);
    void saveProfile(created);
    void saveActiveStudentId(created.id);
  };

  const handlePublishCustomLesson = (lesson: Lesson) => {
    if (!ensureActiveTeacherSession()) return;
    setCustomLessons((prev) => mergeUniqueLessons(prev, [lesson]).merged);
    void saveCustomLesson(lesson).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const handleCreateAssignment = (assignment: PracticeAssignment) => {
    if (!ensureActiveTeacherSession()) return;
    if (!isClassAuthorizedForTeacher(assignment.classId, classroomEnv)) return;
    setAssignments((prev) => mergeUniqueAssignments(prev, [assignment]).merged);
    void saveAssignment(assignment).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const handleUpdateAssignment = (assignment: PracticeAssignment) => {
    if (!ensureActiveTeacherSession()) return;
    if (!isClassAuthorizedForTeacher(assignment.classId, classroomEnv)) return;
    setAssignments((prev) =>
      prev.map((a) => (a.id === assignment.id ? assignment : a))
    );
    void saveAssignment(assignment).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
  };

  const handleWithdrawAssignment = (assignmentId: string) => {
    if (!ensureActiveTeacherSession()) return;
    const target = assignments.find((a) => a.id === assignmentId);
    if (!target || !isClassAuthorizedForTeacher(target.classId, classroomEnv)) {
      return;
    }
    const withdrawn: PracticeAssignment = {
      ...target,
      status: 'withdrawn',
      updatedAt: new Date().toISOString(),
    };
    setAssignments((prev) =>
      prev.map((a) => (a.id === assignmentId ? withdrawn : a))
    );
    void saveAssignment(withdrawn).then(() => {
      broadcastClassroomEvent({ type: 'pack-updated' });
    });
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

  const handleImportPackStudent = (pack: OfflineClassroomPack) => {
    const lessonRes = mergeUniqueLessons(customLessons, pack.customLessons);
    const assignRes = mergeUniqueAssignments(assignments, pack.assignments);
    setCustomLessons(lessonRes.merged);
    setAssignments(assignRes.merged);

    void isTeacherEnrolled().then((enrolledOnDevice) => {
      const packToPersist: OfflineClassroomPack = enrolledOnDevice
        ? { ...pack, environment: undefined }
        : pack;
      if (packToPersist.environment) {
        setClassroomEnv(packToPersist.environment);
      }
      void importClassroomPackToDb(packToPersist).then(() => {
        broadcastClassroomEvent({ type: 'pack-updated' });
      });
    });

    return {
      addedAssignments: assignRes.addedCount,
      skippedDuplicates: assignRes.skippedDuplicates,
    };
  };

  const handleSaveStudentSubmission = (sub: AssignmentSubmission) => {
    const res = mergeUniqueSubmissions(submissions, [sub]);
    setSubmissions(res.merged);
    if (res.addedCount > 0) {
      void saveSubmission(sub).then(() => {
        broadcastClassroomEvent({ type: 'submission-updated' });
      });
    }
  };

  const handleImportTeacherSubmission = (sub: AssignmentSubmission) => {
    if (!ensureActiveTeacherSession()) return { added: false, duplicate: false };
    const res = mergeUniqueSubmissions(submissions, [sub]);
    setSubmissions(res.merged);
    if (res.addedCount > 0) {
      void saveSubmission(sub).then(() => {
        broadcastClassroomEvent({ type: 'submission-updated' });
      });
      return { added: true, duplicate: false };
    }
    return { added: false, duplicate: true };
  };

  // Dedicated Teacher Portal Login Gate on /teacher (fail-closed)
  const sessionStillValid =
    role === 'teacher' && teacherAuthed && getValidTeacherSession() !== null;

  if (role === 'teacher' && !sessionStillValid) {
    return (
      <TeacherLoginView
        currentEnv={classroomEnv}
        onAuthenticated={(updatedEnv) => {
          setTeacherAuthed(true);
          if (updatedEnv) handleSaveClassroomEnv(updatedEnv);
        }}
        onAfterFactoryReset={reloadAllStateFromStorage}
        onGoToStudentPortal={() => navigatePortal('student')}
      />
    );
  }

  const studentNavItems: NavItem[] = [
    { id: 'home', label: 'Home', icon: <Home className="h-5 w-5" /> },
    {
      id: 'lessons',
      label: 'My Lessons',
      shortLabel: 'Lessons',
      icon: <BookOpen className="h-5 w-5" />,
    },
    {
      id: 'progress',
      label: 'Progress',
      icon: <TrendingUp className="h-5 w-5" />,
    },
    { id: 'profile', label: 'Profile', icon: <User className="h-5 w-5" /> },
  ];

  const teacherNavItems: NavItem[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      shortLabel: 'Home',
      icon: <LayoutDashboard className="h-5 w-5" />,
    },
    { id: 'classes', label: 'Classes', icon: <Users className="h-5 w-5" /> },
    {
      id: 'library',
      label: 'Lesson Library',
      shortLabel: 'Library',
      icon: <Library className="h-5 w-5" />,
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: <BarChart3 className="h-5 w-5" />,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="h-5 w-5" />,
    },
  ];

  const openLesson =
    activeLessonId &&
    canStudentAccessLesson(activeStudent, activeLessonId, assignments)
      ? combinedLessons.find((l) => l.id === activeLessonId)
      : undefined;

  if (role === 'teacher') {
    return (
      <AppShell
        role="teacher"
        subtitle={classroomEnv.schoolName}
        navItems={teacherNavItems}
        activeNavId={teacherNav}
        onSelectNav={(id) => setTeacherNav(id as TeacherNavId)}
        isOnline={isOnline}
        language={activeStudent.preferredLanguage}
        registeredLocalLanguage={classroomEnv.registeredLocalLanguage}
        onLockTeacherPortal={() => {
          lockTeacherSession();
          setTeacherAuthed(false);
        }}
      >
        {teacherNav === 'dashboard' && (
          <TeacherDashboardView
            classroomEnv={classroomEnv}
            profiles={profiles}
            assignments={assignments}
            submissions={submissions}
            onQuickAssignLesson={() => setTeacherNav('library')}
            onQuickViewProgress={() => setTeacherNav('reports')}
            onQuickManageClass={() => setTeacherNav('classes')}
          />
        )}

        {teacherNav === 'classes' && (
          <TeacherClassesView
            classroomEnv={classroomEnv}
            profiles={profiles}
            customLessons={customLessons}
            assignments={assignments}
            onAddStudent={handleAddStudent}
            onImportSubmission={handleImportTeacherSubmission}
          />
        )}

        {teacherNav === 'library' && (
          <TeacherLessonLibraryView
            language={activeStudent.preferredLanguage}
            classroomEnv={classroomEnv}
            allLessons={combinedLessons}
            customLessons={customLessons}
            assignments={assignments}
            onPublishLesson={handlePublishCustomLesson}
            onCreateAssignment={handleCreateAssignment}
            onUpdateAssignment={handleUpdateAssignment}
            onWithdrawAssignment={handleWithdrawAssignment}
          />
        )}

        {teacherNav === 'reports' && (
          <TeacherReportsView
            classroomEnv={classroomEnv}
            profiles={profiles}
            allLessons={combinedLessons}
            assignments={assignments}
            submissions={submissions}
            onVerifySession={ensureActiveTeacherSession}
          />
        )}

        {teacherNav === 'settings' && (
          <TeacherSettingsView
            language={activeStudent.preferredLanguage}
            classroomEnv={classroomEnv}
            allLessons={combinedLessons}
            customMinorityTerms={customMinorityTerms}
            onSaveEnvironment={handleSaveClassroomEnv}
            onOpenStudentPortal={() => navigatePortal('student')}
            onAddCustomMinorityTerm={handleAddCustomMinorityTerm}
            onLockPortal={() => {
              lockTeacherSession();
              setTeacherAuthed(false);
            }}
          />
        )}
      </AppShell>
    );
  }

  return (
    <AppShell
      role="student"
      subtitle={`${activeStudent.classId.toUpperCase()} · ${classroomEnv.schoolName}`}
      navItems={studentNavItems}
      activeNavId={studentNav}
      onSelectNav={(id) => {
        setStudentNav(id as StudentNavId);
        setActiveLessonId(null);
        if (id === 'lessons') setLessonsInitialTool('assigned');
      }}
      isOnline={isOnline}
      language={activeStudent.preferredLanguage}
      registeredLocalLanguage={activeStudent.registeredLocalLanguage}
      onChangeLanguage={handleSelectLanguage}
    >
      {openLesson ? (
        <LessonPlayer
          key={`${openLesson.id}-${lessonPracticeEnglish ? 'en' : 'loc'}`}
          lesson={openLesson}
          language={activeStudent.preferredLanguage}
          bridgeMode={activeStudent.bridgeMode}
          student={activeStudent}
          customMinorityTerms={customMinorityTerms}
          initialPracticeInEnglish={lessonPracticeEnglish}
          masteryState={activeStudent.masteryMap[openLesson.id]}
          savedProgress={activeStudent.lessonProgressMap?.[openLesson.id]}
          onBack={() => setActiveLessonId(null)}
          onStepProgress={handleStepProgress}
          onRecordQuizAnswer={handleRecordQuizAnswer}
          onOpenReadingLab={(lessonId) => {
            setActiveLessonId(null);
            setReadingInitialLessonId(lessonId);
            setLessonsInitialTool('reading');
            setStudentNav('lessons');
          }}
        />
      ) : (
        <>
          {studentNav === 'home' && (
            <StudentHomeView
              student={activeStudent}
              classroomEnv={classroomEnv}
              language={activeStudent.preferredLanguage}
              bridgeMode={activeStudent.bridgeMode}
              isOnline={isOnline}
              allLessons={combinedLessons}
              assignments={assignments}
              submissions={submissions}
              onOpenLesson={openAssignedLessonForStudent}
              onGoToLessons={() => {
                setLessonsInitialTool('assigned');
                setStudentNav('lessons');
              }}
              onGoToProgress={() => setStudentNav('progress')}
              onGoToProfile={() => setStudentNav('profile')}
            />
          )}

          {studentNav === 'lessons' && (
            <StudentLessonsView
              student={activeStudent}
              language={activeStudent.preferredLanguage}
              bridgeMode={activeStudent.bridgeMode}
              allLessons={combinedLessons}
              assignments={assignments}
              customMinorityTerms={customMinorityTerms}
              initialTool={lessonsInitialTool}
              readingInitialLessonId={readingInitialLessonId}
              onOpenLesson={(id) => openAssignedLessonForStudent(id, false)}
              onSaveOrfAttempt={handleSaveOrfAttempt}
            />
          )}

          {studentNav === 'progress' && (
            <StudentProgressView
              student={activeStudent}
              language={activeStudent.preferredLanguage}
              allLessons={combinedLessons}
              assignments={assignments}
              submissions={submissions}
              onSubmitAssignment={handleSaveStudentSubmission}
            />
          )}

          {studentNav === 'profile' && (
            <StudentProfileView
              student={activeStudent}
              classroomEnv={classroomEnv}
              language={activeStudent.preferredLanguage}
              bridgeMode={activeStudent.bridgeMode}
              isOnline={isOnline}
              onChangeLanguage={handleSelectLanguage}
              onToggleBridge={handleToggleBridge}
              onImportPack={handleImportPackStudent}
              onGoToTeacherPortal={() => navigatePortal('teacher')}
            />
          )}
        </>
      )}
    </AppShell>
  );
};

export default App;
