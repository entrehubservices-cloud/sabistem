import React, { useState } from 'react';
import { pickText } from '../../data/languages';
import { LanguageCode } from '../../types/curriculum';
import { tr } from '../../data/uiTranslations';

interface Props {
  language: LanguageCode;
  bridgeMode: boolean;
}

export const GeometryPythagorasLab: React.FC<Props> = ({ language, bridgeMode }) => {
  const [a, setA] = useState(3);
  const [b, setB] = useState(4);

  const cSquared = a * a + b * b;
  const c = Math.sqrt(cSquared);
  const rectArea = a * b;
  const perimeter = 2 * (a + b);

  const scale = 14;
  const x0 = 40;
  const y0 = 150;
  const x1 = x0 + b * scale;
  const y1 = y0 - a * scale;

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div>
        <h4 className="font-semibold text-stone-900">
          {pickText(
            {
              en: 'Geometry, Area & Pythagoras Explorer',
              ha: 'Gwajin Siffofi, Faɗin Sarari da Dokar Pythagoras',
              yo: 'Àyẹ̀wò Ìwọ̀n Ilẹ̀ àti Òfin Pythagoras',
              ig: 'Nnwale Geometry, Mpaghara na Iwu Pythagoras',
              pcm: 'Shape Area & Pythagoras Lab',
            },
            language
          )}
        </h4>
        {bridgeMode && language !== 'en' && (
          <p className="text-xs text-stone-500">
            {tr('englishExamBridgePrefix', language)}: Rectangle Area / Perimeter &amp; Right-Triangle (a² + b² = c²)
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-stone-700">
              <span>{pickText({ en: 'Height (a)', ha: 'Tsawo (a)', yo: 'Gíga (a)', ig: 'Ịdị elu (a)', pcm: 'Height (a)' }, language)}</span>
              <span>{a} m</span>
            </div>
            <input
              type="range"
              min={2}
              max={8}
              value={a}
              onChange={(e) => setA(Number(e.target.value))}
              className="w-full accent-emerald-700"
            />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-stone-700">
              <span>{pickText({ en: 'Base (b)', ha: 'Gindi / Tsayi (b)', yo: 'Ìpìlẹ̀ (b)', ig: 'Ntọala (b)', pcm: 'Ground Base (b)' }, language)}</span>
              <span>{b} m</span>
            </div>
            <input
              type="range"
              min={2}
              max={10}
              value={b}
              onChange={(e) => setB(Number(e.target.value))}
              className="w-full accent-blue-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-lg bg-stone-50 p-3 text-xs">
            <div>
              <span className="text-stone-500">
                {pickText({ en: 'Area (a×b):', ha: 'Faɗin sarari (a×b):', yo: 'Ìwọ̀n ilẹ̀ (a×b):', ig: 'Mpaghara (a×b):', pcm: 'Area (a×b):' }, language)}
              </span>
              <div className="font-bold text-stone-900">{rectArea} m²</div>
            </div>
            <div>
              <span className="text-stone-500">
                {pickText({ en: 'Perimeter 2(a+b):', ha: 'Zagayen iyaka 2(a+b):', yo: 'Àyíká 2(a+b):', ig: 'Okirikiri 2(a+b):', pcm: 'Round-Border 2(a+b):' }, language)}
              </span>
              <div className="font-bold text-stone-900">{perimeter} m</div>
            </div>
            <div className="col-span-2 border-t border-stone-200 pt-2">
              <span className="text-stone-500">Pythagoras (c = √(a²+b²)):</span>
              <div className="text-sm font-bold text-emerald-700">
                {a}² + {b}² = {cSquared} → c = {c.toFixed(2)} m
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center rounded-xl border border-stone-200 bg-white p-3">
          <svg viewBox="0 0 220 180" className="h-44 w-full max-w-xs">
            <rect
              x={x0}
              y={y1}
              width={b * scale}
              height={a * scale}
              fill="#ECFDF5"
              stroke="#A7F3D0"
              strokeDasharray="4 4"
            />
            <polygon
              points={`${x0},${y0} ${x1},${y0} ${x0},${y1}`}
              fill="#DBEAFE"
              fillOpacity="0.65"
              stroke="#1D4ED8"
              strokeWidth="2.5"
            />
            <rect x={x0} y={y0 - 10} width="10" height="10" fill="none" stroke="#047857" strokeWidth="1.5" />
            <text x={x0 - 22} y={(y0 + y1) / 2} fontSize="11" fill="#047857" fontWeight="700">
              a={a}
            </text>
            <text x={(x0 + x1) / 2 - 12} y={y0 + 16} fontSize="11" fill="#1D4ED8" fontWeight="700">
              b={b}
            </text>
            <text x={(x0 + x1) / 2 + 4} y={(y0 + y1) / 2 - 4} fontSize="11" fill="#B45309" fontWeight="700">
              c={c.toFixed(1)}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};
