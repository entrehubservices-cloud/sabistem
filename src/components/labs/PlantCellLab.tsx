import React, { useState } from 'react';
import { LanguageCode, LocalizedText } from '../../types/curriculum';
import { Volume2 } from 'lucide-react';
import { speakTextOffline } from '../../ai/orfEngine';
import { UI_STRINGS, pickText } from '../../data/languages';
import { tr } from '../../data/uiTranslations';

interface Props {
  language: LanguageCode;
  bridgeMode: boolean;
}

interface OrganelleNode {
  id: string;
  label: LocalizedText;
  role: LocalizedText;
  color: string;
}

const PARTS: OrganelleNode[] = [
  {
    id: 'nucleus',
    label: { en: 'Nucleus (Control Centre)', ha: 'Nucleus (Cibiyar Kula)', yo: 'Nucleus (Ààrin Àkóso)', ig: 'Nucleus (Isi Njikwa)' },
    role: {
      en: 'Directs all cell activities and stores hereditary DNA.',
      ha: 'Yana sarrafa ayyukan cell kuma yana adana bayanan gado (DNA).',
      yo: 'Ó ń darí iṣẹ́ sẹ́ẹ̀lì ó sì ń pa ìtàn ìran DNA mọ́.',
      ig: 'Ọ na-achịkwa ọrụ selụ niile ma chekwaa DNA.',
    },
    color: 'bg-violet-600',
  },
  {
    id: 'chloroplast',
    label: { en: 'Chloroplast / Green Leaf', ha: 'Chloroplast / Koren Ganye', yo: 'Chloroplast / Ewé Tútù', ig: 'Chloroplast / Akwụkwọ Ndụ' },
    role: {
      en: 'Captures sunlight energy to cook plant food (photosynthesis).',
      ha: 'Yana kama hasken rana don yin abincin shuka.',
      yo: 'Ó ń gba ìmọ́lẹ̀ oòrùn láti ṣe oúnjẹ ewéko.',
      ig: 'Ọ na-ejide ìhè anyanwụ iji mepụta nri osisi.',
    },
    color: 'bg-emerald-600',
  },
  {
    id: 'root',
    label: { en: 'Plant Root & Cell Wall', ha: 'Saiwa da Bangon Cell', yo: 'Gbòǹgbò àti Ògiri Sẹ́ẹ̀lì', ig: 'Mgbọrọgwụ na Mgbidi Selụ' },
    role: {
      en: 'Roots absorb water from loamy soil; Cell walls give plant cells rigid strength.',
      ha: 'Saiwa tana shan ruwa daga ƙasa; bangon cell yana ba shuka ƙarfi.',
      yo: 'Gbòǹgbò ń fa omi láti inú ilẹ̀; ògiri sẹ́ẹ̀lì ń fún igi ní okun.',
      ig: 'Mgbọrọgwụ na-amị mmiri n’ala; mgbidi selụ na-enye ike.',
    },
    color: 'bg-amber-600',
  },
];

export const PlantCellLab: React.FC<Props> = ({ language, bridgeMode }) => {
  const [selectedId, setSelectedId] = useState<string>('nucleus');
  const active = PARTS.find((p) => p.id === selectedId) ?? PARTS[0];

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div>
        <h4 className="font-semibold text-stone-900">
          {pickText(
            {
              en: 'Interactive Plant & Living Cell Explorer',
              ha: 'Gwajin Shuka da Ƙwayar Halitta (Cell)',
              yo: 'Àyẹ̀wò Ohun Ọ̀gbìn àti Sẹ́ẹ̀lì Alààyè',
              ig: 'Nnwale Osisi na Selụ Dị Ndụ',
              pcm: 'Crop & Living Cell Lab',
            },
            language
          )}
        </h4>
        {bridgeMode && language !== 'en' && (
          <p className="text-xs text-stone-500">
            {tr('englishExamBridgePrefix', language)}: Tap each living part to inspect &amp; hear its function
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex items-center justify-center rounded-xl border border-stone-200 bg-white p-4">
          <svg viewBox="0 0 220 170" className="h-44 w-full max-w-xs">
            <rect
              x="20"
              y="18"
              width="180"
              height="134"
              rx="22"
              fill="#ECFDF5"
              stroke="#047857"
              strokeWidth="6"
              className="cursor-pointer"
              onClick={() => setSelectedId('root')}
            />
            <rect x="30" y="28" width="160" height="114" rx="16" fill="#D1FAE5" />
            <circle
              cx="80"
              cy="85"
              r="26"
              fill={selectedId === 'nucleus' ? '#7C3AED' : '#8B5CF6'}
              stroke="#FFFFFF"
              strokeWidth="3"
              className="cursor-pointer"
              onClick={() => setSelectedId('nucleus')}
            />
            <text x="58" y="89" fill="#FFFFFF" fontSize="10" fontWeight="700" pointerEvents="none">
              Nucleus
            </text>
            <ellipse
              cx="148"
              cy="60"
              rx="22"
              ry="12"
              fill={selectedId === 'chloroplast' ? '#047857' : '#10B981'}
              stroke="#FFFFFF"
              strokeWidth="2"
              className="cursor-pointer"
              onClick={() => setSelectedId('chloroplast')}
            />
            <ellipse
              cx="148"
              cy="112"
              rx="22"
              ry="12"
              fill={selectedId === 'chloroplast' ? '#047857' : '#10B981'}
              stroke="#FFFFFF"
              strokeWidth="2"
              className="cursor-pointer"
              onClick={() => setSelectedId('chloroplast')}
            />
          </svg>
        </div>

        <div className="flex flex-col justify-between space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex flex-wrap gap-2">
            {PARTS.map((part) => (
              <button
                key={part.id}
                type="button"
                onClick={() => setSelectedId(part.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selectedId === part.id
                    ? `${part.color} text-white`
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {pickText(part.label, language)}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-stone-50 p-3.5">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-sm font-bold text-stone-900">
                {pickText(active.label, language)}
              </span>
              <button
                type="button"
                onClick={() => speakTextOffline(pickText(active.role, language), language)}
                className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
              >
                <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
                {UI_STRINGS.listenAudio[language]}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-stone-700">{pickText(active.role, language)}</p>
            {bridgeMode && language !== 'en' && (
              <p className="mt-1.5 border-t border-stone-200 pt-1.5 text-[11px] text-stone-500">
                EN: {active.label.en} — {active.role.en}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
