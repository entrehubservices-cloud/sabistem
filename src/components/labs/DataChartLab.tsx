import React, { useState } from 'react';
import { pickText } from '../../data/languages';
import { LanguageCode } from '../../types/curriculum';
import { tr } from '../../data/uiTranslations';

interface Props {
  language: LanguageCode;
  bridgeMode: boolean;
}

export const DataChartLab: React.FC<Props> = ({ language, bridgeMode }) => {
  const [values, setValues] = useState([20, 45, 70, 55]);
  const months = ['May', 'June', 'July', 'Aug'];

  const total = values.reduce((a, b) => a + b, 0);
  const mean = (total / values.length).toFixed(1);
  const sorted = [...values].sort((a, b) => a - b);
  const median = ((sorted[1] + sorted[2]) / 2).toFixed(1);
  const maxVal = Math.max(...values, 10);

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div>
        <h4 className="font-semibold text-stone-900">
          {pickText(
            {
              en: 'Interactive Rainfall Bar Chart & Statistics Lab',
              ha: 'Gwajin Jadawalin Ruwan Sama da Ƙididdiga',
              yo: 'Àyẹ̀wò Àtẹ Òjò àti Ìwádìí Iye',
              ig: 'Nnwale Chaatị Mmiri Ozuzo na Ndekọ Ọnụọgụ',
              pcm: 'Rainfall Bar Chart & Counting Lab',
            },
            language
          )}
        </h4>
        {bridgeMode && language !== 'en' && (
          <p className="text-xs text-stone-500">
            {tr('englishExamBridgePrefix', language)}: Bar Charts, Percentages, Mean &amp; Median
          </p>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2.5 rounded-xl border border-stone-200 bg-white p-4">
          {months.map((m, idx) => (
            <div key={m}>
              <div className="flex justify-between text-xs font-medium text-stone-700">
                <span>
                  {m} {pickText({ en: 'Rainfall', ha: 'Ruwan Sama', yo: 'Òjò', ig: 'Mmiri', pcm: 'Rain' }, language)} (mm)
                </span>
                <span>
                  {values[idx]} mm ({total > 0 ? Math.round((values[idx] / total) * 100) : 0}%)
                </span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                value={values[idx]}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setValues((prev) => prev.map((x, i) => (i === idx ? val : x)));
                }}
                className="w-full accent-emerald-700"
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex h-36 items-end justify-around gap-3 border-b border-stone-200 pb-2">
            {values.map((v, i) => (
              <div key={months[i]} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] font-bold text-emerald-800">{v}</span>
                <div
                  className="w-full max-w-[42px] rounded-t-lg bg-emerald-600 transition-all duration-200"
                  style={{ height: `${Math.max(12, (v / maxVal) * 92)}px` }}
                />
                <span className="text-xs font-medium text-stone-600">{months[i]}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-stone-50 p-2">
              <div className="text-stone-500">{pickText({ en: 'Total', ha: 'Jimla', yo: 'Àpapọ̀', ig: 'Ngụkọta', pcm: 'All-Sum' }, language)}</div>
              <div className="font-bold text-stone-900">{total} mm</div>
            </div>
            <div className="rounded-lg bg-stone-50 p-2">
              <div className="text-stone-500">Mean</div>
              <div className="font-bold text-blue-700">{mean} mm</div>
            </div>
            <div className="rounded-lg bg-stone-50 p-2">
              <div className="text-stone-500">Median</div>
              <div className="font-bold text-emerald-700">{median} mm</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
