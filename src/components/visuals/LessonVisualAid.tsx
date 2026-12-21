import React, { useState } from 'react';
import { Eye, FlaskConical, Pause, Play } from 'lucide-react';
import { pickText } from '../../data/languages';
import { LanguageCode, LocalizedText, VisualAidType } from '../../types/curriculum';
import { tr } from '../../data/uiTranslations';

interface LessonVisualAidProps {
  visualAid: VisualAidType;
  language: LanguageCode;
  bridgeMode: boolean;
  onOpenLab?: () => void;
}

const VISUAL_CAPTIONS: Record<VisualAidType, LocalizedText> = {
  'counting-bundles': {
    en: '2 bundles of Ten (20) + 4 single units = 24 oranges',
    ha: 'Dami 2 na Goma (20) + guda 4 = Lemu 24',
    yo: 'Ìdì Mẹ́wàá 2 (20) + ẹyọ 4 = Ọsàn 24',
    ig: 'Otu iri 2 (20) + otu 4 = Oroma 24',
  },
  'living-vs-nonliving': {
    en: 'Living things grow, breathe & feed; stones stay still',
    ha: 'Masu rai suna girma da numfashi; dutse baya motsi',
    yo: 'Alààyè ń dàgbà tí ó sì ń mí; òkúta wà níbìkan',
    ig: 'Ihe dị ndụ na-eto ma na-eku ume; okwute na-anọ otu ebe',
  },
  'naira-market': {
    en: '₦500 Paid − ₦200 Books = ₦300 Exact Change',
    ha: 'An biya ₦500 − Littattafai ₦200 = Canji ₦300',
    yo: 'San ₦500 − Ìwé ₦200 = Ṣẹ́ńjì ₦300',
    ig: 'Kwụọ ₦500 − Akwụkwọ ₦200 = Ego Fọdụrụ ₦300',
  },
  'plant-roots-soil': {
    en: 'Roots absorb water upward; green leaves capture sunlight',
    ha: 'Saiwa tana shan ruwa sama; ganye yana kama hasken rana',
    yo: 'Gbòǹgbò ń fa omi sókè; ewé tútù ń gba ìmọ́lẹ̀ oòrùn',
    ig: 'Mgbọrọgwụ na-amị mmiri elu; akwụkwọ na-ejide ìhè anyanwụ',
  },
  'fraction-melon': {
    en: '4 equal quarters make 1 whole; 2/4 equals 1/2 (Half)',
    ha: 'Rubu’i 4 daidai = 1 cikakke; 2/4 daidai yake da 1/2 (Rabi)',
    yo: 'Ìdámẹ́rin 4 = odidi 1; 2/4 dọ́gba pẹ̀lú 1/2 (Ìdajì)',
    ig: 'Anọ hà nhata = 1 zuru oke; 2/4 hà ka 1/2 (Ọkara)',
  },
  'water-cycle': {
    en: 'Sun heats river → Evaporation rises → Clouds → Rain falls',
    ha: 'Zafin rana → Tururi yana tashi → Gizagizai → Ruwan sama',
    yo: 'Ooru oòrùn → Èéfín ń gòkè → Ìkùukùu → Òjò ń rọ̀',
    ig: 'Anyanwụ → Uzuoku na-arịgo → Ígwé ojii → Mmiri ozuzo',
  },
  'area-perimeter-grid': {
    en: 'Perimeter = outer fence 2(L+W) = 20m | Area = 6×4 = 24 squares',
    ha: 'Zagaye = shingen waje 20m | Faɗin sarari = murabba’i 24',
    yo: 'Àyíká = ọgbà òde 20m | Ìwọ̀n ilẹ̀ = ààyè inú 24',
    ig: 'Okirikiri = ogige 20m | Mpaghara = akụkụ 24 dị n’ime',
  },
  'states-of-matter': {
    en: 'Solid (packed) ⇄ Liquid (flowing) ⇄ Gas (fast free steam)',
    ha: 'Kauri (a matse) ⇄ Ruwa (yana gudana) ⇄ Iska/Tururi (yaduwa)',
    yo: 'Líle (súnmọ́ra) ⇄ Omi (ń ṣàn) ⇄ Afẹ́fẹ́/Èéfín (ń fò)',
    ig: 'Siri ike (jikọtara) ⇄ Mmiri (na-agba) ⇄ Ikuku/Uzuoku (na-efega)',
  },
  'ratios-rainfall': {
    en: 'Monthly rainfall bars show July peak (40%) & 1:2 class ratios',
    ha: 'Jadawalin ruwan sama yana nuna Yuli ya fi yawa (40%)',
    yo: 'Àtẹ òjò ń fi oṣù Keje hàn gẹ́gẹ́ bí èyí tó pọ̀ jù (40%)',
    ig: 'Chaatị mmiri ozuzo na-egosi Julaị kacha elu (40%)',
  },
  'solar-circuit-flow': {
    en: 'Sunlight → Solar Panel → Closed Switch → Current lights bulb',
    ha: 'Hasken rana → Fanal → Makunni a rufe → Wuta tana kunna fitila',
    yo: 'Ìmọ́lẹ̀ oòrùn → Pánẹ́lì → Ìyípadà tó pa → Iná tan gílóòbù',
    ig: 'Anyanwụ → Panelụ → Mgba ọkụ mechiri → Ọkụ na-enwu bọọbụ',
  },
  'equations-tank': {
    en: 'Balanced Equation: x + 14 = 30 → x = 16 | Tank Volume = L×W×H',
    ha: 'Daidaitaccen Ma’auni: x + 14 = 30 → x = 16 | Girman ciki = L×W×H',
    yo: 'Ìdọ́gba: x + 14 = 30 → x = 16 | Ààyè àgbá = L×W×H',
    ig: 'Nhata: x + 14 = 30 → x = 16 | Olu tankị = L×W×H',
  },
  'computer-hardware-flow': {
    en: 'Input (Keyboard/Touch) → CPU Processing → Output (Screen)',
    ha: 'Shigarwa (Keyboard) → Sarrafawa (CPU) → Fitarwa (Allo)',
    yo: 'Ìgbéwọlé (Keyboard) → Ìṣiṣẹ́ (CPU) → Àbájáde (Screen)',
    ig: 'Ntinye (Keyboard) → Nhazi (CPU) → Nsonaazụ (Ihuenyo)',
  },
  'binary-switches': {
    en: 'Binary Switches ON(1) / OFF(0): 8 + 4 + 0 + 1 = 1101₂ = 13₁₀',
    ha: 'Makunnin Binary KUNNE(1)/KASHE(0): 8 + 4 + 0 + 1 = 1101₂ = 13',
    yo: 'Ìyípadà Binary TAN(1)/PA(0): 8 + 4 + 0 + 1 = 1101₂ = 13',
    ig: 'Mgba Binary Gbanye(1)/Gbanyụọ(0): 8 + 4 + 0 + 1 = 1101₂ = 13',
  },
  'plant-animal-cell': {
    en: 'Plant Cell adds rigid Cell Wall & green Chloroplasts around Nucleus',
    ha: 'Cell na shuka yana da Cell Wall da Chloroplast kusa da Nucleus',
    yo: 'Sẹ́ẹ̀lì ewéko ní Ògiri Sẹ́ẹ̀lì àti Chloroplast yí Nucleus ká',
    ig: 'Selụ osisi nwere Mgbidi Selụ na Chloroplast gburugburu Nucleus',
  },
  'pythagoras-squares': {
    en: 'Visual Proof: Square(3)=9 + Square(4)=16 equals Square(5)=25',
    ha: 'Tabbacin Gani: 3² (9) + 4² (16) = 5² (25)',
    yo: 'Ẹ̀rí Àwòrán: 3² (9) + 4² (16) = 5² (25)',
    ig: 'Ngosipụta Anya: 3² (9) + 4² (16) = 5² (25)',
  },
  'solar-pv-system': {
    en: 'Solar PV Chain: Panel → Charge Controller → 12V Battery → LED/Fan',
    ha: 'Tsarin Solar PV: Fanal → Charge Controller → Baturi 12V → Fitila',
    yo: 'Ètò Solar PV: Pánẹ́lì → Charge Controller → Bátìrì 12V → Gílóòbù',
    ig: 'Usoro Solar PV: Panelụ → Charge Controller → Batrị 12V → Ọkụ',
  },
  'stats-probability': {
    en: 'Mean, Median & Mode summarize data; Probability predicts rain odds',
    ha: 'Mean, Median da Mode suna nuna matsakaici; Yiwuwa tana hasashen ruwa',
    yo: 'Mean, Median & Mode ṣàkójọ dátà; Ìṣẹ̀lẹ̀-bóyá sọ àsọtẹ́lẹ̀ òjò',
    ig: 'Mean, Median & Mode na-achịkọta data; Ohere na-ebu amụma mmiri',
  },
  'ai-logic-gates': {
    en: 'Logic Gate AND(1,1)=1 + UNICEF AI v3.0 Child-Safety Shield',
    ha: 'Logic Gate AND(1,1)=1 + Garkuwar Kare Yara ta UNICEF AI v3.0',
    yo: 'Logic Gate AND(1,1)=1 + Ààbò Ọmọdé ti UNICEF AI v3.0',
    ig: 'Logic Gate AND(1,1)=1 + Nchekwa Ụmụaka UNICEF AI v3.0',
  },
  'robotics-rover': {
    en: 'Solar Agri-Bot: Ultrasonic Sensor scans rock → Algorithm turns Motors → Waters Crops',
    ha: 'Robot na Gona: Sensor yana ganin dutse → Algorithm yana juya motoci → Yana ba shuka ruwa',
    yo: 'Róbọ́ọ̀tì Oko: Sẹ́ńsọ̀ rí òkúta → Algorithm yí mọ́tò → Bomi rin àgbàdo',
    ig: 'Rọbọtị Ubi: Sensọ hụrụ okwute → Algorithm tụgharịa mọto → Gbaa ọka mmiri',
  },
};

export const LessonVisualAid: React.FC<LessonVisualAidProps> = ({
  visualAid,
  language,
  bridgeMode,
  onOpenLab,
}) => {
  const [playing, setPlaying] = useState(true);

  return (
    <div
      className={`rounded-2xl border border-emerald-200 bg-gradient-to-br from-white via-emerald-50/40 to-amber-50/40 p-4 shadow-2xs sm:p-5 ${
        playing ? '' : 'paused-animations'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-100/80 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
            <Eye className="h-3.5 w-3.5" />
            {tr('visualAidBadge', language)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{playing ? tr('pauseVisual', language) : tr('playVisual', language)}</span>
          </button>

          {onOpenLab && (
            <button
              type="button"
              onClick={onOpenLab}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-800"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              <span>{tr('openInteractiveLabBtn', language)}</span>
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white p-3">
        <svg
          viewBox="0 0 560 190"
          className="mx-auto h-44 w-full max-w-2xl sm:h-48"
          role="img"
          aria-label={pickText(VISUAL_CAPTIONS[visualAid], language)}
        >
          {renderDiagram(visualAid)}
        </svg>
      </div>

      <div className="mt-3 space-y-1">
        <p className="text-sm font-semibold text-stone-900">
          {pickText(VISUAL_CAPTIONS[visualAid], language)}
        </p>
        {bridgeMode && language !== 'en' && (
          <p className="text-xs font-medium text-amber-800">
            {tr('englishExamBridgePrefix', language)}: {VISUAL_CAPTIONS[visualAid].en}
          </p>
        )}
      </div>
    </div>
  );
};

function renderDiagram(type: VisualAidType): React.ReactNode {
  switch (type) {
    case 'counting-bundles':
      return (
        <g>
          {/* Bundle 1 */}
          <rect x="24" y="24" width="145" height="130" rx="14" fill="#ECFDF5" stroke="#047857" strokeWidth="2" />
          <text x="96" y="46" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">1 Ten (10)</text>
          {Array.from({ length: 10 }).map((_, i) => (
            <circle key={`b1-${i}`} cx={48 + (i % 5) * 24} cy={74 + Math.floor(i / 5) * 32} r="9" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
          ))}
          {/* Bundle 2 */}
          <rect x="188" y="24" width="145" height="130" rx="14" fill="#ECFDF5" stroke="#047857" strokeWidth="2" />
          <text x="260" y="46" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">1 Ten (10)</text>
          {Array.from({ length: 10 }).map((_, i) => (
            <circle key={`b2-${i}`} cx={212 + (i % 5) * 24} cy={74 + Math.floor(i / 5) * 32} r="9" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
          ))}
          {/* Units */}
          <rect x="355" y="24" width="180" height="130" rx="14" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
          <text x="445" y="46" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E40AF">+ 4 Units = 24</text>
          {Array.from({ length: 4 }).map((_, i) => (
            <circle key={`u-${i}`} cx={395 + i * 32} cy={98} r="11" className="animate-float-slow" fill="#FB923C" stroke="#C2410C" strokeWidth="2" />
          ))}
        </g>
      );

    case 'living-vs-nonliving':
      return (
        <g>
          <rect x="20" y="18" width="245" height="154" rx="16" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
          <text x="142" y="40" textAnchor="middle" fontSize="13" fontWeight="800" fill="#065F46">LIVING (Grows &amp; Breathes)</text>
          <rect x="136" y="88" width="12" height="58" rx="4" fill="#15803D" />
          <g className="animate-float-slow">
            <ellipse cx="116" cy="90" rx="26" ry="13" fill="#22C55E" />
            <ellipse cx="168" cy="86" rx="26" ry="13" fill="#16A34A" />
            <circle cx="142" cy="64" r="14" fill="#FBBF24" />
          </g>
          <path d="M55 120 Q72 105 85 120" fill="none" stroke="#0284C7" strokeWidth="2.5" className="animate-flow-dash" />
          <text x="70" y="140" textAnchor="middle" fontSize="10" fill="#0369A1" fontWeight="700">Air + Water</text>

          <rect x="295" y="18" width="245" height="154" rx="16" fill="#F5F5F4" stroke="#78716C" strokeWidth="2" />
          <text x="417" y="40" textAnchor="middle" fontSize="13" fontWeight="800" fill="#44403C">NON-LIVING (Static)</text>
          <polygon points="360,140 390,92 448,88 475,140" fill="#A8A29E" stroke="#57534E" strokeWidth="2.5" />
          <text x="417" y="160" textAnchor="middle" fontSize="11" fill="#57534E" fontWeight="600">Stone: No breathing, no growth</text>
        </g>
      );

    case 'naira-market':
      return (
        <g>
          <rect x="24" y="48" width="135" height="82" rx="10" fill="#D1FAE5" stroke="#047857" strokeWidth="2.5" />
          <text x="91" y="84" textAnchor="middle" fontSize="22" fontWeight="800" fill="#065F46">₦500</text>
          <text x="91" y="108" textAnchor="middle" fontSize="11" fontWeight="600" fill="#047857">Paid</text>
          <path d="M168 89 L222 89" stroke="#D97706" strokeWidth="3.5" className="animate-flow-dash" />
          <rect x="230" y="48" width="130" height="82" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
          <text x="295" y="84" textAnchor="middle" fontSize="20" fontWeight="800" fill="#92400E">− ₦200</text>
          <text x="295" y="108" textAnchor="middle" fontSize="11" fontWeight="600" fill="#B45309">Books + Pencil</text>
          <path d="M368 89 L418 89" stroke="#1D4ED8" strokeWidth="3.5" className="animate-flow-dash" />
          <rect x="424" y="48" width="114" height="82" rx="10" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2.5" />
          <text x="481" y="84" textAnchor="middle" fontSize="22" fontWeight="800" fill="#1E3A8A">₦300</text>
          <text x="481" y="108" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1D4ED8">Change</text>
        </g>
      );

    case 'plant-roots-soil':
      return (
        <g>
          <circle cx="485" cy="40" r="24" fill="#FBBF24" className="animate-pulse-beacon" />
          <path d="M460 55 L340 85" stroke="#F59E0B" strokeWidth="2.5" className="animate-flow-dash" />
          <rect x="40" y="122" width="480" height="52" rx="10" fill="#78350F" opacity="0.2" />
          <text x="115" y="156" fontSize="11" fontWeight="700" fill="#78350F">Loamy Soil + Water</text>
          <rect x="272" y="64" width="16" height="70" rx="5" fill="#15803D" />
          <ellipse cx="242" cy="78" rx="32" ry="14" fill="#22C55E" />
          <ellipse cx="318" cy="74" rx="32" ry="14" fill="#16A34A" />
          <path d="M280 134 L250 162 M280 134 L280 166 M280 134 L310 162" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
          <path d="M280 162 L280 72" stroke="#0284C7" strokeWidth="3" className="animate-flow-dash" />
        </g>
      );

    case 'fraction-melon':
      return (
        <g>
          <circle cx="145" cy="95" r="64" fill="#EF4444" stroke="#15803D" strokeWidth="8" />
          <path d="M145 31 L145 159 M81 95 L209 95" stroke="#FFFFFF" strokeWidth="4" />
          <path d="M145 95 L145 31 A64 64 0 0 1 209 95 Z" fill="#FBBF24" fillOpacity="0.85" className="animate-pulse-beacon" />
          <text x="176" y="74" textAnchor="middle" fontSize="14" fontWeight="800" fill="#78350F">1/4</text>
          <text x="270" y="98" fontSize="22" fontWeight="800" fill="#334155">+</text>
          <rect x="315" y="45" width="210" height="98" rx="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="330" y="75" width="88" height="44" rx="6" fill="#1D4ED8" />
          <rect x="422" y="75" width="88" height="44" rx="6" fill="#E2E8F0" />
          <text x="374" y="102" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFFFFF">2/4 = 1/2</text>
          <text x="466" y="102" textAnchor="middle" fontSize="13" fontWeight="700" fill="#475569">50%</text>
        </g>
      );

    case 'water-cycle':
      return (
        <g>
          <circle cx="72" cy="48" r="24" fill="#F59E0B" className="animate-pulse-beacon" />
          <rect x="28" y="138" width="220" height="36" rx="10" fill="#0284C7" />
          <text x="138" y="161" textAnchor="middle" fontSize="12" fontWeight="700" fill="#FFFFFF">River / Lake Water</text>
          <path d="M140 132 L175 68" stroke="#F97316" strokeWidth="3.5" className="animate-flow-dash" />
          <text x="132" y="102" fontSize="11" fontWeight="700" fill="#C2410C">Evaporation ↑</text>
          <g className="animate-float-slow">
            <ellipse cx="320" cy="54" rx="58" ry="24" fill="#94A3B8" />
            <ellipse cx="356" cy="46" rx="44" ry="22" fill="#CBD5E1" />
            <text x="340" y="58" textAnchor="middle" fontSize="11" fontWeight="800" fill="#1E293B">Condensation</text>
          </g>
          <path d="M310 82 L304 134 M340 82 L334 134 M370 82 L364 134" stroke="#2563EB" strokeWidth="3" className="animate-flow-dash" />
          <text x="455" y="114" fontSize="12" fontWeight="700" fill="#1D4ED8">Rain ↓</text>
        </g>
      );

    case 'area-perimeter-grid':
      return (
        <g>
          <rect x="75" y="28" width="240" height="136" fill="#ECFDF5" stroke="#D97706" strokeWidth="5" />
          {Array.from({ length: 24 }).map((_, i) => (
            <rect
              key={`cell-${i}`}
              x={79 + (i % 6) * 39}
              y={32 + Math.floor(i / 6) * 33}
              width="35"
              height="29"
              rx="4"
              fill="#10B981"
              fillOpacity="0.65"
            />
          ))}
          <text x="195" y="182" textAnchor="middle" fontSize="12" fontWeight="700" fill="#B45309">Length = 6 m</text>
          <text x="348" y="75" fontSize="13" fontWeight="800" fill="#065F46">Area = 6 × 4 = 24 m²</text>
          <text x="348" y="102" fontSize="13" fontWeight="800" fill="#B45309">Perimeter = 2(6+4) = 20 m</text>
          <text x="348" y="128" fontSize="11" fill="#475569">90° Right-Angle Corners</text>
        </g>
      );

    case 'states-of-matter':
      return (
        <g>
          {/* Solid */}
          <rect x="24" y="24" width="152" height="142" rx="14" fill="#ECFEFF" stroke="#0891B2" strokeWidth="2" />
          <text x="100" y="45" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0E7490">SOLID (0°C)</text>
          {Array.from({ length: 9 }).map((_, i) => (
            <circle key={`s-${i}`} cx={72 + (i % 3) * 26} cy={74 + Math.floor(i / 3) * 26} r="9" fill="#0891B2" />
          ))}
          {/* Liquid */}
          <rect x="204" y="24" width="152" height="142" rx="14" fill="#EFF6FF" stroke="#2563EB" strokeWidth="2" />
          <text x="280" y="45" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1D4ED8">LIQUID (28°C)</text>
          {Array.from({ length: 6 }).map((_, i) => (
            <circle key={`l-${i}`} cx={236 + (i % 3) * 42} cy={84 + Math.floor(i / 3) * 38} r="10" className="animate-float-slow" fill="#2563EB" />
          ))}
          {/* Gas */}
          <rect x="384" y="24" width="152" height="142" rx="14" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
          <text x="460" y="45" textAnchor="middle" fontSize="12" fontWeight="800" fill="#B45309">GAS (100°C)</text>
          {[{ x: 416, y: 74 }, { x: 495, y: 68 }, { x: 452, y: 108 }, { x: 412, y: 138 }, { x: 506, y: 132 }].map((pt, i) => (
            <circle key={`g-${i}`} cx={pt.x} cy={pt.y} r="9" className="animate-pulse-beacon" fill="#D97706" />
          ))}
        </g>
      );

    case 'ratios-rainfall':
      return (
        <g>
          <line x1="60" y1="150" x2="320" y2="150" stroke="#64748B" strokeWidth="2" />
          {[
            { label: 'May', h: 42, pct: '15%', x: 85 },
            { label: 'Jun', h: 72, pct: '25%', x: 145 },
            { label: 'Jul', h: 112, pct: '40%', x: 205 },
            { label: 'Aug', h: 58, pct: '20%', x: 265 },
          ].map((bar) => (
            <g key={bar.label}>
              <rect x={bar.x} y={150 - bar.h} width="38" height={bar.h} rx="6" fill={bar.label === 'Jul' ? '#047857' : '#34D399'} />
              <text x={bar.x + 19} y={142 - bar.h} textAnchor="middle" fontSize="11" fontWeight="800" fill="#065F46">{bar.pct}</text>
              <text x={bar.x + 19} y="168" textAnchor="middle" fontSize="11" fontWeight="700" fill="#475569">{bar.label}</text>
            </g>
          ))}
          <rect x="352" y="42" width="182" height="106" rx="14" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
          <text x="443" y="78" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1E3A8A">3/4 = 75%</text>
          <text x="443" y="112" textAnchor="middle" fontSize="14" fontWeight="700" fill="#047857">10 : 15 = 2 : 3</text>
        </g>
      );

    case 'solar-circuit-flow':
      return (
        <g>
          <circle cx="62" cy="44" r="22" fill="#FBBF24" className="animate-pulse-beacon" />
          <rect x="96" y="54" width="90" height="58" rx="8" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="2.5" />
          <text x="141" y="88" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFFFF">Solar Panel</text>
          <path d="M186 83 L386 83" stroke="#10B981" strokeWidth="4" className="animate-flow-dash" />
          <rect x="242" y="64" width="94" height="36" rx="8" fill="#ECFDF5" stroke="#047857" strokeWidth="2" />
          <text x="289" y="86" textAnchor="middle" fontSize="11" fontWeight="800" fill="#065F46">Switch CLOSED</text>
          <circle cx="436" cy="83" r="34" fill="#FDE047" className="animate-pulse-beacon" />
          <circle cx="436" cy="83" r="20" fill="#F59E0B" />
          <text x="436" y="138" textAnchor="middle" fontSize="12" fontWeight="800" fill="#92400E">Bulb Glowing!</text>
        </g>
      );

    case 'equations-tank':
      return (
        <g>
          <rect x="26" y="42" width="225" height="106" rx="14" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2" />
          <text x="138" y="78" textAnchor="middle" fontSize="18" fontWeight="800" fill="#1E3A8A">x + 14 = 30</text>
          <line x1="60" y1="98" x2="216" y2="98" stroke="#93C5FD" strokeWidth="3" />
          <text x="138" y="126" textAnchor="middle" fontSize="16" fontWeight="800" fill="#047857">x = 30 − 14 = 16</text>

          <rect x="305" y="42" width="225" height="106" rx="14" fill="#ECFDF5" stroke="#047857" strokeWidth="2" />
          <rect x="342" y="64" width="90" height="62" rx="6" fill="#38BDF8" fillOpacity="0.65" stroke="#0284C7" strokeWidth="2.5" />
          <text x="387" y="99" textAnchor="middle" fontSize="12" fontWeight="800" fill="#0C4A6E">L×W×H</text>
          <text x="478" y="96" textAnchor="middle" fontSize="13" fontWeight="800" fill="#065F46">24 cm³</text>
        </g>
      );

    case 'computer-hardware-flow':
      return (
        <g>
          <rect x="28" y="54" width="128" height="78" rx="12" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2.5" />
          <text x="92" y="88" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1E3A8A">INPUT</text>
          <text x="92" y="110" textAnchor="middle" fontSize="11" fill="#1D4ED8">Keyboard / Touch</text>
          <path d="M162 93 L210 93" stroke="#047857" strokeWidth="4" className="animate-flow-dash" />
          <rect x="216" y="46" width="128" height="94" rx="14" fill="#ECFDF5" stroke="#047857" strokeWidth="2.5" />
          <text x="280" y="88" textAnchor="middle" fontSize="14" fontWeight="800" fill="#065F46">CPU + Software</text>
          <text x="280" y="112" textAnchor="middle" fontSize="11" fill="#047857">Processes Offline</text>
          <path d="M350 93 L398 93" stroke="#D97706" strokeWidth="4" className="animate-flow-dash" />
          <rect x="404" y="54" width="128" height="78" rx="12" fill="#FFFBEB" stroke="#D97706" strokeWidth="2.5" />
          <text x="468" y="88" textAnchor="middle" fontSize="13" fontWeight="800" fill="#92400E">OUTPUT</text>
          <text x="468" y="110" textAnchor="middle" fontSize="11" fill="#B45309">Monitor Screen</text>
        </g>
      );

    case 'binary-switches':
      return (
        <g>
          {[
            { bit: 1, w: 8, on: true, x: 45 },
            { bit: 1, w: 4, on: true, x: 155 },
            { bit: 0, w: 2, on: false, x: 265 },
            { bit: 1, w: 1, on: true, x: 375 },
          ].map((b, i) => (
            <g key={`bit-${i}`}>
              <rect
                x={b.x}
                y="38"
                width="82"
                height="98"
                rx="12"
                fill={b.on ? '#5B21B6' : '#F1F5F9'}
                stroke={b.on ? '#7C3AED' : '#94A3B8'}
                strokeWidth="2.5"
              />
              <text x={b.x + 41} y="82" textAnchor="middle" fontSize="28" fontWeight="800" fill={b.on ? '#FFFFFF' : '#475569'}>{b.bit}</text>
              <text x={b.x + 41} y="114" textAnchor="middle" fontSize="12" fontWeight="700" fill={b.on ? '#DDD6FE' : '#64748B'}>× {b.w}</text>
            </g>
          ))}
          <text x="498" y="96" textAnchor="middle" fontSize="20" fontWeight="800" fill="#047857">= 13₁₀</text>
        </g>
      );

    case 'plant-animal-cell':
      return (
        <g>
          <rect x="44" y="24" width="210" height="142" rx="22" fill="#ECFDF5" stroke="#047857" strokeWidth="6" />
          <text x="149" y="48" textAnchor="middle" fontSize="12" fontWeight="800" fill="#065F46">PLANT CELL</text>
          <circle cx="110" cy="100" r="24" fill="#7C3AED" />
          <text x="110" y="104" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Nucleus</text>
          <ellipse cx="190" cy="84" rx="22" ry="12" fill="#10B981" className="animate-float-slow" />
          <ellipse cx="190" cy="124" rx="22" ry="12" fill="#10B981" className="animate-float-slow" />
          <text x="149" y="156" textAnchor="middle" fontSize="10" fontWeight="700" fill="#047857">Has Cell Wall + Chloroplasts</text>

          <ellipse cx="415" cy="96" rx="102" ry="66" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="3" />
          <text x="415" y="54" textAnchor="middle" fontSize="12" fontWeight="800" fill="#1E3A8A">ANIMAL CELL</text>
          <circle cx="415" cy="100" r="24" fill="#7C3AED" />
          <text x="415" y="104" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">Nucleus</text>
          <text x="415" y="146" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1D4ED8">Flexible Membrane Only</text>
        </g>
      );

    case 'pythagoras-squares':
      return (
        <g>
          <rect x="65" y="72" width="54" height="54" fill="#A7F3D0" stroke="#047857" strokeWidth="2" />
          <text x="92" y="103" textAnchor="middle" fontSize="13" fontWeight="800" fill="#065F46">3² = 9</text>
          <rect x="119" y="126" width="72" height="50" fill="#BFDBFE" stroke="#1D4ED8" strokeWidth="2" />
          <text x="155" y="155" textAnchor="middle" fontSize="13" fontWeight="800" fill="#1E3A8A">4² = 16</text>
          <polygon points="119,72 191,126 119,126" fill="#FDE68A" stroke="#B45309" strokeWidth="2.5" />
          <path d="M235 95 L295 95" stroke="#047857" strokeWidth="3.5" className="animate-flow-dash" />
          <rect x="320" y="40" width="110" height="110" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" />
          <text x="375" y="92" textAnchor="middle" fontSize="16" fontWeight="800" fill="#92400E">5² = 25</text>
          <text x="375" y="114" textAnchor="middle" fontSize="11" fontWeight="700" fill="#B45309">9 + 16 = 25</text>
        </g>
      );

    case 'solar-pv-system':
      return (
        <g>
          <rect x="22" y="54" width="105" height="74" rx="10" fill="#1E3A8A" stroke="#60A5FA" strokeWidth="2.5" />
          <text x="74" y="95" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFFFF">Solar PV</text>
          <path d="M130 91 L166 91" stroke="#F59E0B" strokeWidth="4" className="animate-flow-dash" />
          <rect x="170" y="54" width="118" height="74" rx="10" fill="#ECFDF5" stroke="#047857" strokeWidth="2.5" />
          <text x="229" y="88" textAnchor="middle" fontSize="11" fontWeight="800" fill="#065F46">Charge</text>
          <text x="229" y="104" textAnchor="middle" fontSize="11" fontWeight="800" fill="#065F46">Controller</text>
          <path d="M292 91 L328 91" stroke="#10B981" strokeWidth="4" className="animate-flow-dash" />
          <rect x="332" y="54" width="100" height="74" rx="10" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
          <text x="382" y="95" textAnchor="middle" fontSize="12" fontWeight="800" fill="#92400E">12V Battery</text>
          <path d="M436 91 L466 91" stroke="#1D4ED8" strokeWidth="4" className="animate-flow-dash" />
          <circle cx="502" cy="91" r="28" fill="#FDE047" className="animate-pulse-beacon" />
          <text x="502" y="95" textAnchor="middle" fontSize="11" fontWeight="800" fill="#78350F">24W LED</text>
        </g>
      );

    case 'stats-probability':
      return (
        <g>
          {[10, 12, 14, 14, 20].map((v, i) => (
            <g key={`stat-${i}`}>
              <rect x={42 + i * 52} y={150 - v * 5} width="36" height={v * 5} rx="6" fill={v === 14 ? '#047857' : '#60A5FA'} />
              <text x={60 + i * 52} y={142 - v * 5} textAnchor="middle" fontSize="11" fontWeight="800" fill="#1E293B">{v}</text>
            </g>
          ))}
          <rect x="326" y="34" width="206" height="118" rx="14" fill="#ECFDF5" stroke="#047857" strokeWidth="2" />
          <text x="429" y="68" textAnchor="middle" fontSize="14" fontWeight="800" fill="#065F46">Mean = 14</text>
          <text x="429" y="96" textAnchor="middle" fontSize="14" fontWeight="800" fill="#047857">Median &amp; Mode = 14</text>
          <text x="429" y="126" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1D4ED8">P(Green) = 3/10 = 0.3</text>
        </g>
      );

    case 'ai-logic-gates':
      return (
        <g>
          <rect x="28" y="42" width="74" height="36" rx="8" fill="#10B981" />
          <text x="65" y="64" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFFFF">A = 1</text>
          <rect x="28" y="106" width="74" height="36" rx="8" fill="#10B981" />
          <text x="65" y="128" textAnchor="middle" fontSize="12" fontWeight="800" fill="#FFFFFF">B = 1</text>
          <path d="M104 60 L185 78 M104 124 L185 106" stroke="#1D4ED8" strokeWidth="3.5" className="animate-flow-dash" />
          <rect x="188" y="56" width="110" height="72" rx="14" fill="#EFF6FF" stroke="#1D4ED8" strokeWidth="2.5" />
          <text x="243" y="97" textAnchor="middle" fontSize="16" fontWeight="800" fill="#1E3A8A">AND → 1</text>
          <path d="M302 92 L352 92" stroke="#047857" strokeWidth="3.5" className="animate-flow-dash" />
          <rect x="356" y="42" width="176" height="100" rx="14" fill="#ECFDF5" stroke="#047857" strokeWidth="2.5" />
          <text x="444" y="84" textAnchor="middle" fontSize="13" fontWeight="800" fill="#065F46">UNICEF AI v3.0</text>
          <text x="444" y="108" textAnchor="middle" fontSize="11" fontWeight="700" fill="#047857">Transparent + Safe</text>
        </g>
      );

    case 'robotics-rover':
      return (
        <g>
          {/* Ground */}
          <rect x="20" y="142" width="520" height="24" rx="8" fill="#FEF3C7" />
          {/* Solar Agri-Bot Body */}
          <g className="animate-float-slow">
            <rect x="64" y="72" width="112" height="54" rx="12" fill="#047857" stroke="#064E3B" strokeWidth="2.5" />
            {/* Solar roof */}
            <rect x="78" y="56" width="84" height="14" rx="4" fill="#1D4ED8" stroke="#93C5FD" strokeWidth="1.5" />
            {/* Ultrasonic eye */}
            <circle cx="176" cy="96" r="10" fill="#FBBF24" stroke="#78350F" strokeWidth="2" />
            {/* Wheels */}
            <circle cx="92" cy="134" r="14" fill="#1C1917" />
            <circle cx="150" cy="134" r="14" fill="#1C1917" />
            <text x="120" y="103" textAnchor="middle" fontSize="11" fontWeight="800" fill="#FFFFFF">AGRI-BOT</text>
          </g>
          {/* Ultrasonic Sensor Waves */}
          <path d="M192 96 L325 66 L325 126 Z" fill="#F59E0B" fillOpacity="0.22" className="animate-pulse-beacon" />
          <path d="M194 96 L322 96" stroke="#D97706" strokeWidth="3" className="animate-flow-dash" />
          {/* Obstacle Rock */}
          <polygon points="335,142 356,92 404,96 420,142" fill="#78716C" stroke="#44403C" strokeWidth="2.5" />
          <text x="378" y="82" textAnchor="middle" fontSize="11" fontWeight="800" fill="#B45309">Obstacle Detected!</text>
          {/* Crop */}
          <rect x="472" y="102" width="10" height="40" fill="#15803D" />
          <ellipse cx="462" cy="102" rx="18" ry="9" fill="#22C55E" />
          <ellipse cx="492" cy="100" rx="18" ry="9" fill="#16A34A" />
          <text x="477" y="82" textAnchor="middle" fontSize="11" fontWeight="800" fill="#047857">Maize Crop</text>
        </g>
      );
  }
}
