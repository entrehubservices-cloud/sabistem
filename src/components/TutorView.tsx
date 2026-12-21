import React, { useEffect, useState } from 'react';
import { ShieldCheck, Send, Bot, ArrowRight } from 'lucide-react';
import { askSocraticTutor, TutorResponse } from '../ai/socraticTutor';
import { UI_STRINGS, pickText } from '../data/languages';
import { tr } from '../data/uiTranslations';
import { ClassId, LanguageCode, LocalizedText } from '../types/curriculum';

interface TutorViewProps {
  language: LanguageCode;
  activeClassId: ClassId;
  onOpenLesson: (lessonId: string) => void;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'ai';
  text: string;
  response?: TutorResponse;
}

const WELCOME_BY_LANG: LocalizedText = {
  en: 'Hello! I am SabiSTEM’s offline Socratic AI Tutor. Ask me any NERDC STEM question (robotics, solar panels, fractions, living cells, binary, or clean water) in English, Hausa, Yorùbá, Igbo, or Pidgin!',
  ha: 'Barka! Ni ne Malamin AI na SabiSTEM mai aiki ba tare da intanet ba. Yi min tambaya kan Robot, Solar, Lissafi ko Kimiyya da Hausa, Turanci, Yorùbá, ko Igbo!',
  yo: 'Pẹ̀lẹ́ o! Èmi ni Olùkọ́ AI SabiSTEM láìsí íńtánẹ́ẹ̀tì. Béèrè ìbéèrè Róbọ́ọ̀tì, Sáyẹ́ǹsì tàbí Ìṣirò ní Yorùbá, Gẹ̀ẹ́sì, Hausa, tàbí Igbo!',
  ig: 'Nnọọ! Abụ m Onye Nkuzi AI SabiSTEM na-adịghị mkpa ịntanetị. Jụọ m ajụjụ Robotics, Sayensị ma ọ bụ Mgbakọ n’Igbo, Bekee, Hausa, ma ọ bụ Yorùbá!',
  pcm: 'How far! I be SabiSTEM offline AI Ticha. Ask me any NERDC STEM question (robot, solar, fraction, living cell, binary, or clean water) inside Pidgin or English!',
};

const STARTERS: LocalizedText[] = [
  {
    en: 'How does a solar farm robot detect obstacles?',
    ha: 'Ta yaya robot na gona yake gano cikas?',
    yo: 'Báwo ni róbọ́ọ̀tì oko ṣe ń rí ìdènà?',
    ig: 'Kedu ka rọbọtị ubi si achọpụta ihe mgbochi?',
    pcm: 'How solar farm robot dey take see stone or obstacle?',
  },
  {
    en: 'Why does solar panel energy power a bulb?',
    ha: 'Me ya sa fanal na rana yake kunna fitila?',
    yo: 'Kí ló dé tí pánẹ́lì oòrùn fi ń tan gílóòbù?',
    ig: 'Gịnị mere panelụ anyanwụ ji enye ọkụ?',
    pcm: 'Why solar panel pawa dey light up bulb?',
  },
  {
    en: 'Explain fractions 1/2 and 1/4',
    ha: 'Bayyana kashi 1/2 da 1/4',
    yo: 'Ṣàlàyé ìdá 1/2 àti 1/4',
    ig: 'Kọwaa nkebi 1/2 na 1/4',
    pcm: 'Explain fraction 1/2 and 1/4 give me',
  },
  {
    en: 'What is binary 0 and 1 in computers?',
    ha: 'Menene binary 0 da 1 a kwamfuta?',
    yo: 'Kí ni binary 0 àti 1 nínú kọ̀mpútà?',
    ig: 'Gịnị bụ binary 0 na 1 na kọmputa?',
    pcm: 'Wetin be binary 0 and 1 inside computer?',
  },
];

export const TutorView: React.FC<TutorViewProps> = ({
  language,
  activeClassId,
  onOpenLesson,
}) => {
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'ai',
      text: pickText(WELCOME_BY_LANG, language),
    },
  ]);

  useEffect(() => {
    setTurns((prev) =>
      prev.map((t) =>
        t.id === 'welcome' ? { ...t, text: pickText(WELCOME_BY_LANG, language) } : t
      )
    );
  }, [language]);

  const handleAsk = (questionText: string) => {
    const q = questionText.trim();
    if (!q) return;
    const res = askSocraticTutor(q, language, activeClassId);
    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: q },
      {
        id: `a-${Date.now() + 1}`,
        role: 'ai',
        text: res.reply,
        response: res,
      },
    ]);
    setInput('');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-950">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
        <div className="space-y-1">
          <div className="font-bold">
            {tr('unicefComplianceTitle', language)}
          </div>
          <p>{UI_STRINGS.aiDisclosure[language]}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-5">
        <div className="mb-4 flex flex-wrap gap-2">
          {STARTERS.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAsk(pickText(s, language))}
              className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700 hover:border-emerald-300 hover:bg-emerald-50"
            >
              {pickText(s, language)}
            </button>
          ))}
        </div>

        <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
          {turns.map((t) => (
            <div
              key={t.id}
              className={`flex ${t.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  t.role === 'user'
                    ? 'bg-emerald-700 text-white'
                    : t.response?.blocked
                      ? 'border border-amber-300 bg-amber-50 text-amber-950'
                      : 'border border-stone-200 bg-stone-50 text-stone-900'
                }`}
              >
                {t.role === 'ai' && (
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-emerald-800">
                    <Bot className="h-3.5 w-3.5" />
                    <span>
                      {t.response?.disclosure ?? tr('navTutor', language)}
                    </span>
                  </div>
                )}

                <p className="whitespace-pre-line leading-relaxed">{t.text}</p>

                {t.response?.bridgeTerm && (
                  <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/80 px-2.5 py-1.5 text-xs font-semibold text-amber-900">
                    {t.response.bridgeTerm}
                  </div>
                )}

                {t.response?.followUpQuestion && (
                  <p className="mt-2 border-t border-stone-200 pt-2 text-xs font-medium text-stone-700">
                    🤔 {t.response.followUpQuestion}
                  </p>
                )}

                {t.response?.matchedLesson && (
                  <button
                    type="button"
                    onClick={() => onOpenLesson(t.response!.matchedLesson!.id)}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <span>
                      {UI_STRINGS.startLesson[language]} ({t.response.matchedLesson.classId.toUpperCase()}):{' '}
                      {pickText(t.response.matchedLesson.title, language)}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk(input);
          }}
          className="mt-4 flex gap-2 border-t border-stone-100 pt-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={tr('tutorPlaceholder', language)}
            className="flex-1 rounded-xl border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm text-stone-900 focus:border-emerald-600 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
          >
            <Send className="h-4 w-4" /> {tr('askBtn', language)}
          </button>
        </form>
      </div>
    </div>
  );
};
