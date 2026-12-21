import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe2,
  MapPin,
  School,
  Sparkles,
} from 'lucide-react';
import { LANGUAGES, pickText } from '../../data/languages';
import {
  COMMUNITY_MINORITY_PACKS,
  MINORITY_PACK_BY_ID,
} from '../../data/minorityLanguagePacks';
import { NERDC_CLASSES } from '../../data/nerdcCurriculum';
import {
  NIGERIA_ZONES,
  getStateInfo,
  getZoneDefinition,
} from '../../data/nigeriaRegions';
import {
  ClassId,
  ClassroomEnvironmentConfig,
  GeopoliticalZone,
  LanguageCode,
  Lesson,
  MinorityPackId,
  RegionalLanguageCode,
} from '../../types/curriculum';

interface TeacherEnvironmentPanelProps {
  language: LanguageCode;
  environment: ClassroomEnvironmentConfig;
  allLessons: Lesson[];
  onSaveEnvironment: (next: ClassroomEnvironmentConfig) => void;
  onOpenStudentPortal: () => void;
}

const REGIONAL_LANGS: RegionalLanguageCode[] = ['ha', 'yo', 'ig', 'pcm'];

export const TeacherEnvironmentPanel: React.FC<
  TeacherEnvironmentPanelProps
> = ({
  language,
  environment,
  allLessons,
  onSaveEnvironment,
  onOpenStudentPortal,
}) => {
  const [teacherName, setTeacherName] = useState(environment.teacherName);
  const [schoolName, setSchoolName] = useState(environment.schoolName);
  const [zone, setZone] = useState<GeopoliticalZone>(
    environment.geopoliticalZone
  );
  const [stateName, setStateName] = useState(environment.stateName);
  const [localLang, setLocalLang] = useState<RegionalLanguageCode>(
    environment.registeredLocalLanguage
  );
  const [minorityPack, setMinorityPack] = useState<MinorityPackId>(
    environment.minorityPackId
  );
  const [assignedClasses, setAssignedClasses] = useState<ClassId[]>(
    environment.assignedClasses
  );
  const [activeLessonIds, setActiveLessonIds] = useState<string[]>(
    environment.activeLessonIds
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const zoneDef = getZoneDefinition(zone);
  const stateInfo = getStateInfo(stateName);
  const suggestedIds = new Set(stateInfo.suggestedMinorityPacks);

  const lessonsInAssignedClasses = useMemo(
    () => allLessons.filter((l) => assignedClasses.includes(l.classId)),
    [allLessons, assignedClasses]
  );

  const handleZoneSelect = (nextZone: GeopoliticalZone) => {
    setZone(nextZone);
    const nextDef = getZoneDefinition(nextZone);
    const firstState = getStateInfo(nextDef.states[0]);
    setStateName(firstState.state);
    setLocalLang(firstState.defaultLang);
    setMinorityPack(firstState.suggestedMinorityPacks[0] ?? 'none');
  };

  const handleStateSelect = (nextState: string) => {
    const info = getStateInfo(nextState);
    setStateName(info.state);
    setZone(info.zone);
    setLocalLang(info.defaultLang);
    setMinorityPack(info.suggestedMinorityPacks[0] ?? 'none');
  };

  const toggleClass = (cid: ClassId) => {
    setAssignedClasses((prev) => {
      if (prev.includes(cid)) {
        if (prev.length === 1) return prev; // Keep at least 1 class
        return prev.filter((x) => x !== cid);
      }
      return [...prev, cid];
    });
  };

  const toggleActiveLesson = (lessonId: string) => {
    setActiveLessonIds((prev) =>
      prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const info = getStateInfo(stateName);
    const validActiveLessons = activeLessonIds.filter((id) =>
      lessonsInAssignedClasses.some((l) => l.id === id)
    );
    const fallbackActive =
      validActiveLessons.length > 0
        ? validActiveLessons
        : lessonsInAssignedClasses.slice(0, 1).map((l) => l.id);

    onSaveEnvironment({
      ...environment,
      teacherName: teacherName.trim() || environment.teacherName,
      schoolName: schoolName.trim() || environment.schoolName,
      stateName: info.state,
      geopoliticalZone: info.zone,
      regionLabel: `${info.state} • ${info.zoneLabel}`,
      registeredLocalLanguage: localLang,
      minorityPackId: minorityPack,
      assignedClasses,
      activeLessonIds: fallbackActive,
      updatedAt: new Date().toISOString(),
    });
    setActiveLessonIds(fallbackActive);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3500);
  };

  const studentPortalUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined'
        ? window.location.origin
        : 'https://sabistem.ng';
    const params = new URLSearchParams({
      state: stateName,
      classes: assignedClasses.join(','),
    });
    return `${origin}/?${params.toString()}`;
  }, [stateName, assignedClasses]);

  const handleCopyStudentLink = async () => {
    try {
      await navigator.clipboard.writeText(studentPortalUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      {/* Direct Portal Links Banner */}
      <section className="apple-panel flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
            Dedicated Student Link (Separate from Teacher Portal)
          </div>
          <div className="font-mono text-xs font-semibold text-[#1d1d1f] break-all">
            {studentPortalUrl}
          </div>
          <p className="text-xs text-[#6e6e73]">
            Students opening this link automatically inherit{' '}
            <strong>{stateName}</strong> ({LANGUAGES[localLang].name} + English),{' '}
            <strong>
              {assignedClasses.map((c) => c.toUpperCase()).join(', ')}
            </strong>
            , and your pinned topics.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyStudentLink}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#f5f5f7] px-4 py-2 text-xs font-semibold text-[#1d1d1f] transition hover:bg-[#e8e8ed]"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-[#30d158]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedLink ? 'Copied Link' : 'Copy Student Link'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenStudentPortal}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white transition hover:bg-black/80"
          >
            <span>Preview Student View</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Main Classroom Environment Form */}
      <form onSubmit={handleSave} className="apple-panel divide-y divide-black/[0.07]">
        {/* 1. School & Teacher Identity */}
        <div className="grid gap-4 p-6 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#424245]">
              <School className="h-3.5 w-3.5 text-[#0071e3]" />
              School / Village Name
            </label>
            <input
              type="text"
              value={schoolName}
              onChange={(e) => setSchoolName(e.target.value)}
              className="w-full rounded-[12px] border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-sm text-[#1d1d1f]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#424245]">
              Teacher Name
            </label>
            <input
              type="text"
              value={teacherName}
              onChange={(e) => setTeacherName(e.target.value)}
              className="w-full rounded-[12px] border border-black/[0.1] bg-[#fbfbfd] px-3.5 py-2.5 text-sm text-[#1d1d1f]"
            />
          </div>
        </div>

        {/* 2. State, Geopolitical Zone & Default Language */}
        <div className="space-y-4 p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1d1d1f]">
            <MapPin className="h-4 w-4 text-[#0071e3]" />
            <span>1. School State, Region &amp; Student Language</span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {NIGERIA_ZONES.map((z) => {
              const selected = z.id === zone;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => handleZoneSelect(z.id)}
                  className={`rounded-[12px] px-3 py-2 text-left transition ${
                    selected
                      ? 'bg-[#0071e3]/10 text-[#1d1d1f] ring-1.5 ring-[#0071e3]'
                      : 'bg-[#f5f5f7] text-[#424245] hover:bg-[#e8e8ed]'
                  }`}
                >
                  <div className="text-xs font-semibold">{z.label}</div>
                  <div className="text-[10px] text-[#86868b]">
                    {LANGUAGES[z.defaultLocalLanguage].name}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {zoneDef.states.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => handleStateSelect(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  st === stateName
                    ? 'bg-[#1d1d1f] text-white'
                    : 'bg-[#f5f5f7] text-[#424245] hover:bg-[#e8e8ed]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-xs font-semibold text-[#6e6e73]">
                Regional Student Language (with English)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {REGIONAL_LANGS.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLocalLang(code)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      localLang === code
                        ? 'bg-[#0071e3] text-white'
                        : 'bg-[#f5f5f7] text-[#424245] hover:bg-[#e8e8ed]'
                    }`}
                  >
                    {LANGUAGES[code].nativeName}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#6e6e73]">
                <Globe2 className="h-3.5 w-3.5 text-[#0071e3]" />
                Optional Community Minority Pack
              </label>
              <select
                value={minorityPack}
                onChange={(e) =>
                  setMinorityPack(e.target.value as MinorityPackId)
                }
                className="w-full rounded-[12px] border border-black/[0.1] bg-[#fbfbfd] px-3 py-2 text-xs font-medium text-[#1d1d1f]"
              >
                <option value="none">
                  None — {LANGUAGES[localLang].name} &amp; English only
                </option>
                {COMMUNITY_MINORITY_PACKS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.primaryStates})
                    {suggestedIds.has(p.id) ? ' ★ Suggested' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 3. Single or Multiple Class Jurisdiction */}
        <div className="space-y-3 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-semibold text-[#1d1d1f]">
                2. Assigned Class(es) Under Your Jurisdiction
              </div>
              <p className="text-xs text-[#6e6e73]">
                Pick a single class (e.g., Primary 6 only) or multiple classes if you teach across grades. Students only see the classes you assign.
              </p>
            </div>
            <span className="tabular rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-semibold text-[#1d1d1f]">
              {assignedClasses.length}{' '}
              {assignedClasses.length === 1 ? 'class' : 'classes'} assigned
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {NERDC_CLASSES.map((c) => {
              const selected = assignedClasses.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleClass(c.id)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? 'bg-[#1d1d1f] text-white'
                      : 'bg-[#f5f5f7] text-[#424245] hover:bg-[#e8e8ed]'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" />}
                  <span>{pickText(c.labelByLang, language)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Active Topic(s) Set for Students */}
        <div className="space-y-3 p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#1d1d1f]">
            <Sparkles className="h-4 w-4 text-[#0071e3]" />
            <span>3. Active Topic(s) Shown First to Your Students</span>
          </div>
          <div className="grid max-h-60 gap-2 overflow-y-auto sm:grid-cols-2">
            {lessonsInAssignedClasses.map((lesson) => {
              const checked = activeLessonIds.includes(lesson.id);
              return (
                <label
                  key={lesson.id}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-[14px] p-3 text-xs transition ${
                    checked
                      ? 'bg-[#0071e3]/10 ring-1 ring-[#0071e3]'
                      : 'bg-[#f5f5f7] hover:bg-[#e8e8ed]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleActiveLesson(lesson.id)}
                    className="mt-0.5 accent-[#0071e3]"
                  />
                  <div>
                    <div className="font-semibold text-[#1d1d1f]">
                      {pickText(lesson.title, language)}
                    </div>
                    <div className="text-[11px] text-[#6e6e73]">
                      {lesson.classId.toUpperCase()} · {lesson.nerdcCode}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-6">
          <div className="text-xs text-[#6e6e73]">
            Students in <strong>{schoolName}</strong> will see{' '}
            <strong>
              {LANGUAGES[localLang].name} | English
            </strong>
            {minorityPack !== 'none' && MINORITY_PACK_BY_ID[minorityPack]
              ? ` (+${MINORITY_PACK_BY_ID[minorityPack].name})`
              : ''}
            .
          </div>
          <div className="flex items-center gap-3">
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#30d158]">
                <CheckCircle2 className="h-4 w-4" /> Applied to all student views
              </span>
            )}
            <button
              type="submit"
              className="min-h-[44px] rounded-full bg-[#0071e3] px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-[#0066cc]"
            >
              Save &amp; Apply Classroom Environment
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
