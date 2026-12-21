import React, { useState } from 'react';
import { pickText } from '../../data/languages';
import { LanguageCode } from '../../types/curriculum';
import { tr } from '../../data/uiTranslations';

interface Props {
  language: LanguageCode;
  bridgeMode: boolean;
}

export const BinaryLogicLab: React.FC<Props> = ({ language, bridgeMode }) => {
  const [bits, setBits] = useState<number[]>([0, 0, 0, 0, 1, 1, 0, 1]);
  const [gate, setGate] = useState<'AND' | 'OR' | 'NOT'>('AND');
  const [inA, setInA] = useState<0 | 1>(1);
  const [inB, setInB] = useState<0 | 1>(0);

  const weights = [128, 64, 32, 16, 8, 4, 2, 1];
  const decimal = bits.reduce((sum, b, i) => sum + b * weights[i], 0);
  const binaryStr = bits.join('');
  const gateOut =
    gate === 'AND' ? (inA & inB) : gate === 'OR' ? (inA | inB) : inA === 1 ? 0 : 1;

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div>
        <h4 className="font-semibold text-stone-900">
          {pickText(
            {
              en: 'Binary (Base 2) & Logic Gate Lab',
              ha: 'Gwajin Lambobin Binary da Logic Gates',
              yo: 'Àyẹ̀wò Binary (Ìpìlẹ̀ 2) àti Logic Gates',
              ig: 'Nnwale Binary (Ntọala 2) na Logic Gates',
              pcm: 'Binary (0 & 1) and Logic Gate Lab',
            },
            language
          )}
        </h4>
        {bridgeMode && language !== 'en' && (
          <p className="text-xs text-stone-500">
            {tr('englishExamBridgePrefix', language)}: Base-2 Binary Conversion &amp; Digital Logic Gates
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-violet-700">
              {pickText({ en: '8-Bit Binary Switchboard', ha: 'Makunnin Binary 8-Bit', yo: 'Ìyípadà Binary 8-Bit', ig: 'Mgba Binary 8-Bit', pcm: '8-Bit Binary Switchboard' }, language)}
            </span>
            <span className="rounded-full bg-violet-100 px-3 py-0.5 text-sm font-bold text-violet-900">
              {binaryStr}₂ = {decimal}₁₀
            </span>
          </div>
          <div className="grid grid-cols-8 gap-1">
            {bits.map((bit, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() =>
                  setBits((prev) => prev.map((b, i) => (i === idx ? (b === 1 ? 0 : 1) : b)))
                }
                className={`flex flex-col items-center rounded-lg border py-2 transition ${
                  bit === 1
                    ? 'border-violet-600 bg-violet-700 text-white'
                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                }`}
              >
                <span className="text-sm font-bold">{bit}</span>
                <span className="text-[10px] opacity-75">{weights[idx]}</span>
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-stone-600">
            {pickText({
              en: 'Tap any bit (0/1) to toggle ON or OFF and watch Base-10 update live.',
              ha: 'Danna kowane bit (0/1) don kunnawa ko kashewa ka ga sakamakon Tushe 10.',
              yo: 'Tẹ bit kọ̀ọ̀kan (0/1) láti tan tàbí pa á kí o sì rí ìyípadà Ìpìlẹ̀ 10.',
              ig: 'Pịa bit ọ bụla (0/1) ka ị gbanye ma ọ bụ gbanyụọ ma hụ Ntọala 10.',
              pcm: 'Tap any 0/1 bit button to turn am ON or OFF make Base-10 nomba change.',
            }, language)}
          </p>
        </div>

        <div className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-blue-700">
              {pickText({ en: 'Logic Gate Explorer', ha: 'Gwajin Logic Gate', yo: 'Àyẹ̀wò Logic Gate', ig: 'Nnwale Logic Gate', pcm: 'Logic Gate Lab' }, language)}
            </span>
            <div className="flex gap-1">
              {(['AND', 'OR', 'NOT'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGate(g)}
                  className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                    gate === g
                      ? 'bg-blue-700 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-around rounded-xl bg-stone-50 p-3">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => setInA((v) => (v === 1 ? 0 : 1))}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                  inA === 1 ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
                }`}
              >
                A = {inA}
              </button>
              {gate !== 'NOT' && (
                <button
                  type="button"
                  onClick={() => setInB((v) => (v === 1 ? 0 : 1))}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                    inB === 1 ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  B = {inB}
                </button>
              )}
            </div>

            <div className="rounded-xl border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-extrabold text-blue-900">
              {gate}
            </div>

            <div
              className={`rounded-xl px-4 py-2 text-sm font-extrabold ${
                gateOut === 1
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-300 text-stone-800'
              }`}
            >
              {pickText({ en: 'Out', ha: 'Sakamako', yo: 'Àbájáde', ig: 'Nsonaazụ', pcm: 'Out' }, language)} = {gateOut}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
