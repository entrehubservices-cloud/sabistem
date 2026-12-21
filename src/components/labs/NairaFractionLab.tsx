import React, { useState } from 'react';
import { pickText } from '../../data/languages';
import { LanguageCode } from '../../types/curriculum';
import { RotateCcw } from 'lucide-react';
import { tr } from '../../data/uiTranslations';

interface Props {
  language: LanguageCode;
  bridgeMode: boolean;
}

const NOTES = [10, 20, 50, 100, 200, 500];

export const NairaFractionLab: React.FC<Props> = ({ language, bridgeMode }) => {
  const [nairaTotal, setNairaTotal] = useState(200);
  const [denominators, setDenominators] = useState(4);
  const [selectedSlices, setSelectedSlices] = useState(2);

  const pct = Math.round((selectedSlices / denominators) * 100);
  const tensCount = Math.floor(nairaTotal / 10);

  const label = pickText(
    {
      en: 'Interactive Naira Counter & Fraction Slicer',
      ha: 'Gwajin Kuɗin Naira da Raba Kashi',
      yo: 'Àyẹ̀wò Owó Náírà àti Pínpín Ìdá',
      ig: 'Nnwale Ego Naịra na Nkebi',
      pcm: 'Naira Counter & Fraction Cutter',
    },
    language
  );

  return (
    <div className="space-y-5 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-semibold text-stone-900">{label}</h4>
          {bridgeMode && language !== 'en' && (
            <p className="text-xs text-stone-500">
              {tr('englishExamBridgePrefix', language)}: Nigerian Naira Place Value &amp; Fractions
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => {
            setNairaTotal(0);
            setDenominators(4);
            setSelectedSlices(1);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
        >
          <RotateCcw className="h-3.5 w-3.5" /> {tr('resetBtn', language)}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              {pickText({ en: 'Nigerian Naira Builder', ha: 'Ma’aunin Kuɗin Naira', yo: 'Kíkó Owó Náírà', ig: 'Ịgụ Ego Naịra', pcm: 'Naira Moni Builder' }, language)}
            </span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-sm font-bold text-emerald-900">
              ₦{nairaTotal.toLocaleString()}
            </span>
          </div>
          <p className="mb-3 text-xs text-stone-600">
            {pickText({ en: 'Bundles of ₦10:', ha: 'Damin ₦10:', yo: 'Ìdì ₦10:', ig: 'Otu ₦10:', pcm: 'Bundles of ₦10:' }, language)}{' '}
            <strong>{tensCount}</strong>
          </p>
          <div className="flex flex-wrap gap-2">
            {NOTES.map((note) => (
              <button
                key={note}
                type="button"
                onClick={() => setNairaTotal((v) => v + note)}
                className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-600 hover:text-white"
              >
                +₦{note}
              </button>
            ))}
          </div>
          <div className="mt-3 rounded-lg bg-stone-50 p-2.5 text-xs text-stone-700">
            {pickText({ en: 'Change from ₦1,000:', ha: 'Canji daga ₦1,000:', yo: 'Ṣẹ́ńjì láti ₦1,000:', ig: 'Ego fọdụrụ site na ₦1,000:', pcm: 'Change from ₦1,000:' }, language)}{' '}
            <strong className="text-amber-700">
              ₦{Math.max(0, 1000 - nairaTotal).toLocaleString()}
            </strong>
          </div>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-blue-700">
              {pickText({ en: 'Fraction & Percentage Slicer', ha: 'Raba Kashi da Kashi cikin Ɗari', yo: 'Pínpín Ìdá àti Ìpín Ọgọ́rùn-ún', ig: 'Nkebi na Pasentị', pcm: 'Fraction & Pasent Cutter' }, language)}
            </span>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-sm font-bold text-blue-900">
              {selectedSlices}/{denominators} = {pct}%
            </span>
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-stone-600">
              {pickText({ en: 'Equal parts:', ha: 'Sassa daidai:', yo: 'Apá tó dọ́gba:', ig: 'Akụkụ hà nhata:', pcm: 'Equal share:' }, language)}
            </span>
            {[2, 3, 4, 5, 8].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDenominators(d);
                  setSelectedSlices((s) => Math.min(s, d));
                }}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  denominators === d
                    ? 'bg-blue-700 text-white'
                    : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
            {Array.from({ length: denominators }).map((_, idx) => {
              const active = idx < selectedSlices;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedSlices(idx + 1)}
                  className={`h-10 rounded-lg border text-xs font-bold transition ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-stone-200 bg-stone-100 text-stone-500 hover:bg-stone-200'
                  }`}
                >
                  1/{denominators}
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-xs text-stone-600">
            ₦{nairaTotal} × ({selectedSlices}/{denominators}) ={' '}
            <strong className="text-emerald-700">
              ₦{Math.round((nairaTotal * selectedSlices) / denominators)}
            </strong>
          </p>
        </div>
      </div>
    </div>
  );
};
