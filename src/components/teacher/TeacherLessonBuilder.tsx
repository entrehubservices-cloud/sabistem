import React, { useState } from 'react';
import {
  MapPin,
  Sparkles,
  Languages,
  CheckCircle2,
  BookPlus,
} from 'lucide-react';
import { NERDC_CLASSES } from '../../data/nerdcCurriculum';
import { pickText } from '../../data/languages';
import { tr } from '../../data/uiTranslations';
import { translateStemOfflineInstant } from '../../ai/instantTranslator';
import { encodeOfflinePack } from '../../sync/offlinePackCodec';
import { QrCodeCard } from '../QrCodeCard';
import {
  ClassId,
  InteractiveLabType,
  LanguageCode,
  Lesson,
  OfflineClassroomPack,
  SubjectId,
  VisualAidType,
} from '../../types/curriculum';

interface TeacherLessonBuilderProps {
  language: LanguageCode;
  customLessons: Lesson[];
  onPublishLesson: (lesson: Lesson) => void;
}

const VISUAL_AID_OPTIONS: Array<{ id: VisualAidType; label: string }> = [
  { id: 'solar-circuit-flow', label: 'Solar Energy & Circuit Flow' },
  { id: 'equations-tank', label: 'Balanced Equation & Water Tank' },
  { id: 'robotics-rover', label: 'Solar Agri-Bot & Ultrasonic Sensor' },
  { id: 'fraction-melon', label: 'Fraction Slices & Percentages' },
  { id: 'water-cycle', label: 'Water Cycle & Evaporation' },
  { id: 'states-of-matter', label: 'States of Matter Particles' },
  { id: 'plant-roots-soil', label: 'Plant Roots & Loamy Soil' },
  { id: 'binary-switches', label: 'Binary Switches (0 & 1)' },
  { id: 'pythagoras-squares', label: 'Pythagoras Right-Triangle' },
  { id: 'ratios-rainfall', label: 'Rainfall Bar Chart & Ratios' },
];

const LAB_OPTIONS: Array<{ id: InteractiveLabType; label: string }> = [
  { id: 'circuit-solar', label: 'Solar PV & Electric Circuit Simulator' },
  { id: 'robotics-rover', label: 'Live Robotics Rover Simulator' },
  { id: 'naira-fractions', label: 'Naira Counter & Fraction Slicer' },
  { id: 'water-matter', label: 'States of Matter Temperature Lab' },
  { id: 'geometry-pythagoras', label: 'Geometry & Tank Volume / Pythagoras' },
  { id: 'binary-logic', label: '8-Bit Binary & Logic Gate Lab' },
  { id: 'plant-cell', label: 'Plant & Living Cell Explorer' },
  { id: 'data-chart', label: 'Rainfall Bar Chart & Statistics' },
];

export const TeacherLessonBuilder: React.FC<TeacherLessonBuilderProps> = ({
  language,
  customLessons,
  onPublishLesson,
}) => {
  const [schoolLocation, setSchoolLocation] = useState(
    'Dawakin Tofa Primary School, Kano'
  );
  const [teacherAlias, setTeacherAlias] = useState('Malam Ibrahim (P6 Teacher)');
  const [classId, setClassId] = useState<ClassId>('p6');
  const [subject, setSubject] = useState<SubjectId>('basic-science');
  const [visualAid, setVisualAid] = useState<VisualAidType>('solar-circuit-flow');
  const [labType, setLabType] = useState<InteractiveLabType>('circuit-solar');

  const [titleLocal, setTitleLocal] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [explanationLocal, setExplanationLocal] = useState('');
  const [explanationEn, setExplanationEn] = useState('');
  const [contextLocal, setContextLocal] = useState('');
  const [readingTextEn, setReadingTextEn] = useState('');
  const [quizPromptEn, setQuizPromptEn] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);

  const [publishedPack, setPublishedPack] = useState<OfflineClassroomPack | null>(
    null
  );

  const loadKanoSample = () => {
    setSchoolLocation('Kura Village Primary School, Kano');
    setTeacherAlias('Malama Zainab (P6 STEM)');
    setClassId('p6');
    setSubject('basic-science');
    setVisualAid('solar-circuit-flow');
    setLabType('circuit-solar');
    setTitleLocal('Noman Rani da Famfon Solar a Kura (Firamare 6)');
    setTitleEn('Dry-Season Solar Irrigation & Water Volume in Kura Village');
    setExplanationLocal(
      'Fanal na rana yana mayar da hasken rana zuwa wutar lantarki mai tura ruwa zuwa gonakin shinkafa da tumatir a Kura.'
    );
    setExplanationEn(
      'Solar panels convert bright sunlight into electricity to pump water from canals into Kura rice and tomato farms.'
    );
    setContextLocal(
      'A ƙauyen Kura a jihar Kano, famfon solar yana cika tanki mai girman 3m × 2m × 1m (lita 6,000) ba tare da man fetur ba.'
    );
    setReadingTextEn(
      'Solar pumps help Kura farmers irrigate green tomato fields without expensive fuel. Six thousand litres of water fill the tank cleanly.'
    );
    setQuizPromptEn(
      'What is the volume of a Kura farm tank measuring 3m long, 2m wide, and 1m high?'
    );
    setOptA('6 m³ (6,000 litres)');
    setOptB('5 m³ (5,000 litres)');
    setOptC('12 m³ (12,000 litres)');
    setCorrectIndex(0);
    setPublishedPack(null);
  };

  const handleAutoBridge = () => {
    const srcLang: LanguageCode = language === 'en' ? 'ha' : language;
    if (titleLocal && !titleEn) {
      setTitleEn(translateStemOfflineInstant(titleLocal, srcLang, 'en').translatedText);
    } else if (titleEn && !titleLocal) {
      setTitleLocal(translateStemOfflineInstant(titleEn, 'en', srcLang).translatedText);
    }
    if (explanationLocal && !explanationEn) {
      setExplanationEn(
        translateStemOfflineInstant(explanationLocal, srcLang, 'en').translatedText
      );
    } else if (explanationEn && !explanationLocal) {
      setExplanationLocal(
        translateStemOfflineInstant(explanationEn, 'en', srcLang).translatedText
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeTitleEn = titleEn.trim() || titleLocal.trim() || 'Village STEM Lesson';
    const safeTitleLocal = titleLocal.trim() || safeTitleEn;
    const safeExpEn =
      explanationEn.trim() ||
      explanationLocal.trim() ||
      'Hands-on STEM practice aligned to NERDC.';
    const safeExpLocal = explanationLocal.trim() || safeExpEn;
    const safeContext =
      contextLocal.trim() ||
      `Created locally for learners in ${schoolLocation}.`;
    const safeReading =
      readingTextEn.trim() ||
      `${safeTitleEn}. ${safeExpEn}`;

    const mkLocalized = (localStr: string, enStr: string) => ({
      en: enStr,
      ha: language === 'ha' || language === 'en' ? localStr : enStr,
      yo: language === 'yo' ? localStr : enStr,
      ig: language === 'ig' ? localStr : enStr,
      pcm: language === 'pcm' ? localStr : enStr,
    });

    const newLesson: Lesson = {
      id: `custom-${classId}-${Date.now().toString(36)}`,
      classId,
      subject,
      nerdcCode: `LOCAL-${classId.toUpperCase()}-${String(customLessons.length + 1).padStart(2, '0')}`,
      estimatedMinutes: 15,
      prerequisiteIds: [],
      labType,
      visualAid,
      isCustom: true,
      schoolLocation: schoolLocation.trim() || 'Nigeria Village School',
      authorName: teacherAlias.trim() || 'Class Teacher',
      title: mkLocalized(safeTitleLocal, safeTitleEn),
      objective: mkLocalized(safeExpLocal, safeExpEn),
      sections: [
        {
          id: `sec-${Date.now().toString(36)}`,
          heading: mkLocalized(safeTitleLocal, safeTitleEn),
          explanation: mkLocalized(safeExpLocal, safeExpEn),
          nigerianContext: mkLocalized(safeContext, safeContext),
        },
      ],
      keyTermIds: ['solar-energy', 'water', 'volume'],
      readingPassage: {
        id: `read-${Date.now().toString(36)}`,
        title: mkLocalized(safeTitleLocal, safeTitleEn),
        text: mkLocalized(safeReading, safeReading),
        targetWcpm: 70,
        keyFocusWords: ['solar', 'water', 'tank', 'volume'],
      },
      quiz: [
        {
          id: `q-${Date.now().toString(36)}`,
          prompt: mkLocalized(
            quizPromptEn.trim() || `What did we learn in ${safeTitleLocal}?`,
            quizPromptEn.trim() || `What is the key concept in ${safeTitleEn}?`
          ),
          options: [
            mkLocalized(optA.trim() || 'Option A (Correct)', optA.trim() || 'Option A (Correct)'),
            mkLocalized(optB.trim() || 'Option B', optB.trim() || 'Option B'),
            mkLocalized(optC.trim() || 'Option C', optC.trim() || 'Option C'),
          ],
          correctIndex,
          hint: mkLocalized(safeExpLocal, safeExpEn),
          explanation: mkLocalized(safeExpLocal, safeExpEn),
        },
      ],
    };

    onPublishLesson(newLesson);

    setPublishedPack({
      version: 1,
      kind: 'SABI-PACK',
      exportedAt: new Date().toISOString(),
      schoolLocation: newLesson.schoolLocation!,
      customLessons: [newLesson],
      assignments: [],
    });
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-stone-900">
              <MapPin className="h-5 w-5 text-emerald-700" />
              <span>{tr('teacherSubLessonStudio', language)}</span>
            </h3>
            <p className="text-xs text-stone-600">
              Author localized STEM lessons for your exact school or village (e.g., Primary 6 in Kano) with visual aids and interactive labs—then push offline to student tablets.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={loadKanoSample}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {tr('loadKanoSampleBtn', language)}
            </button>
            <button
              type="button"
              onClick={handleAutoBridge}
              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-900 hover:bg-blue-100"
            >
              <Languages className="h-3.5 w-3.5" />
              {tr('autoBridgeBtn', language)}
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                {tr('schoolLocationLabel', language)}
              </label>
              <input
                type="text"
                required
                value={schoolLocation}
                onChange={(e) => setSchoolLocation(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium text-stone-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Teacher Alias
              </label>
              <input
                type="text"
                value={teacherAlias}
                onChange={(e) => setTeacherAlias(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium text-stone-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                {tr('nerdcClassLabel', language)}
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value as ClassId)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-800"
              >
                {NERDC_CLASSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pickText(c.labelByLang, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value as SubjectId)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-bold text-stone-800"
              >
                <option value="basic-science">Basic / Intermediate Science</option>
                <option value="math">Mathematics</option>
                <option value="digital-tech">Digital Tech &amp; Robotics</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Animated Visual Aid
              </label>
              <select
                value={visualAid}
                onChange={(e) => setVisualAid(e.target.value as VisualAidType)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800"
              >
                {VISUAL_AID_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Hands-On Interactive STEM Lab
              </label>
              <select
                value={labType}
                onChange={(e) => setLabType(e.target.value as InteractiveLabType)}
                className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-800"
              >
                {LAB_OPTIONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Lesson Title (Local / Hausa / Mother Tongue)
              </label>
              <input
                type="text"
                value={titleLocal}
                onChange={(e) => setTitleLocal(e.target.value)}
                placeholder="e.g., Noman Rani da Famfon Solar a Kura"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Lesson Title (English Exam Bridge)
              </label>
              <input
                type="text"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="e.g., Dry-Season Solar Irrigation & Tank Volume"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-sm text-stone-800"
              />
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Concept Explanation (Mother Tongue)
              </label>
              <textarea
                rows={2}
                value={explanationLocal}
                onChange={(e) => setExplanationLocal(e.target.value)}
                placeholder="Explain the STEM idea simply in Hausa / Yorùbá / Igbo..."
                className="w-full rounded-xl border border-stone-300 p-2.5 text-sm text-stone-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Concept Explanation (English Bridge)
              </label>
              <textarea
                rows={2}
                value={explanationEn}
                onChange={(e) => setExplanationEn(e.target.value)}
                placeholder="Explain in English for national exam readiness..."
                className="w-full rounded-xl border border-stone-300 p-2.5 text-sm text-stone-800"
              />
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                Local Village Real-World Context
              </label>
              <input
                type="text"
                value={contextLocal}
                onChange={(e) => setContextLocal(e.target.value)}
                placeholder="e.g., Our village solar borehole fills a 4,000L tank..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-600">
                English Read-Aloud Practice Sentence
              </label>
              <input
                type="text"
                value={readingTextEn}
                onChange={(e) => setReadingTextEn(e.target.value)}
                placeholder="Short English sentence for Oral Reading Fluency..."
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-800"
              />
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-stone-700">
              Custom Practice Question (English / Bridge Quiz)
            </div>
            <input
              type="text"
              value={quizPromptEn}
              onChange={(e) => setQuizPromptEn(e.target.value)}
              placeholder="Question prompt..."
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs text-stone-800"
            />
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                placeholder="Option A"
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                placeholder="Option B"
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                type="text"
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                placeholder="Option C"
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-stone-600">Correct Option:</span>
              {[0, 1, 2].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCorrectIndex(idx)}
                  className={`rounded-md px-2.5 py-1 font-bold ${
                    correctIndex === idx
                      ? 'bg-emerald-700 text-white'
                      : 'border border-stone-300 bg-white text-stone-700'
                  }`}
                >
                  {['A', 'B', 'C'][idx]}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
          >
            <BookPlus className="h-4 w-4" />
            {tr('publishLessonBtn', language)}
          </button>
        </form>
      </section>

      {publishedPack && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            <span>
              Lesson published locally to {publishedPack.customLessons[0].classId.toUpperCase()} &amp; broadcast to Student tablets!
            </span>
          </div>
          <QrCodeCard
            title={`Offline Lesson Sync Pack (${publishedPack.schoolLocation})`}
            subtitle="Students scan this QR or import .sabipack.json offline to add this lesson to their tablet."
            codeString={encodeOfflinePack(publishedPack)}
            jsonContent={JSON.stringify(publishedPack, null, 2)}
            filename={`sabistem-${publishedPack.customLessons[0].classId}-lesson.sabipack.json`}
          />
        </div>
      )}

      {/* Existing Custom School Lessons */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5">
        <h4 className="mb-3 text-sm font-bold text-stone-900">
          Published Custom Village / School Lessons ({customLessons.length})
        </h4>
        <div className="grid gap-3 md:grid-cols-2">
          {customLessons.map((l) => (
            <div
              key={l.id}
              className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-900">
                  {l.classId.toUpperCase()}
                </span>
                <span className="font-medium text-stone-500">{l.schoolLocation}</span>
              </div>
              <div className="mt-1.5 text-sm font-bold text-stone-900">
                {pickText(l.title, language)}
              </div>
              {language !== 'en' && (
                <div className="text-amber-800">EN: {l.title.en}</div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
