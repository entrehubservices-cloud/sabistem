import React, { useState } from 'react';
import { pickText } from '../../data/languages';
import { LanguageCode } from '../../types/curriculum';
import { Sun, Lightbulb, Fan, BatteryCharging } from 'lucide-react';
import { tr } from '../../data/uiTranslations';

interface Props {
  language: LanguageCode;
  bridgeMode: boolean;
}

export const CircuitSolarLab: React.FC<Props> = ({ language, bridgeMode }) => {
  const [sunlight, setSunlight] = useState(80);
  const [switchClosed, setSwitchClosed] = useState(true);
  const [bulbOn, setBulbOn] = useState(true);
  const [fanOn, setFanOn] = useState(false);

  const panelVolts = Math.round((sunlight / 100) * 18 * 10) / 10;
  const loadAmps =
    switchClosed && sunlight >= 15 ? (bulbOn ? 1.2 : 0) + (fanOn ? 1.8 : 0) : 0;
  const watts = Math.round(12 * loadAmps * 10) / 10;
  const flowing = switchClosed && sunlight >= 15 && (bulbOn || fanOn);

  const title = pickText(
    {
      en: 'Solar PV & Electric Circuit Simulator',
      ha: 'Gwajin Zagayen Wutar Lantarki da Fanal na Rana',
      yo: 'Àyẹ̀wò Agbára Oòrùn (Solar PV) àti Ìṣàn Iná',
      ig: 'Nnwale Solar PV na Okirikiri Ọkụ Eletrik',
      pcm: 'Solar Panel & Electric Wire Simulator',
    },
    language
  );

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-semibold text-stone-900">{title}</h4>
          {bridgeMode && language !== 'en' && (
            <p className="text-xs text-stone-500">
              {tr('englishExamBridgePrefix', language)}: Closed Electric Circuit &amp; Solar PV Power (P = V × I)
            </p>
          )}
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            flowing
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-800'
          }`}
        >
          {flowing
            ? pickText(
                {
                  en: 'Closed Circuit • Current Flowing',
                  ha: 'Zagaye a Rufe • Wuta Tana Gudana',
                  yo: 'Ìṣàn Tó Pé • Iná Ń Ṣàn',
                  ig: 'Okirikiri Mechiri • Ọkụ Na-eru',
                  pcm: 'Wire Join • Current Dey Flow',
                },
                language
              )
            : pickText(
                {
                  en: 'Open / No Load',
                  ha: 'A Buɗe / Babu Wuta',
                  yo: 'Ṣí Sílẹ̀ / Kò Sí Iná',
                  ig: 'Ghere Oghe / Enweghị Ọkụ',
                  pcm: 'Open / No Current',
                },
                language
              )}
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <div>
            <div className="mb-1 flex justify-between text-xs font-medium text-stone-700">
              <span className="inline-flex items-center gap-1">
                <Sun className="h-3.5 w-3.5 text-amber-500" />
                {pickText({ en: 'Sunlight Intensity', ha: 'Ƙarfin Hasken Rana', yo: 'Agbára Oòrùn', ig: 'Ike Anyanwụ', pcm: 'Sun Strength' }, language)}
              </span>
              <span>{sunlight}% ({panelVolts}V)</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={sunlight}
              onChange={(e) => setSunlight(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSwitchClosed((s) => !s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                switchClosed
                  ? 'bg-emerald-700 text-white'
                  : 'border border-stone-300 bg-stone-100 text-stone-700'
              }`}
            >
              {pickText({ en: 'Switch', ha: 'Makunni', yo: 'Ìyípadà', ig: 'Mgba ọkụ', pcm: 'Switch' }, language)}:{' '}
              {switchClosed ? tr('onLabel', language) : tr('offLabel', language)}
            </button>

            <button
              type="button"
              onClick={() => setBulbOn((b) => !b)}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                bulbOn
                  ? 'bg-amber-500 text-white'
                  : 'border border-stone-300 bg-stone-100 text-stone-700'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {pickText({ en: 'LED Bulb', ha: 'Fitilar LED', yo: 'Gílóòbù LED', ig: 'Bọọbụ LED', pcm: 'LED Bulb' }, language)} (1.2A)
            </button>

            <button
              type="button"
              onClick={() => setFanOn((f) => !f)}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                fanOn
                  ? 'bg-blue-700 text-white'
                  : 'border border-stone-300 bg-stone-100 text-stone-700'
              }`}
            >
              <Fan className={`h-3.5 w-3.5 ${flowing && fanOn ? 'animate-spin' : ''}`} />
              {pickText({ en: 'DC Fan', ha: 'Fanka DC', yo: 'Fáànù DC', ig: 'Fan DC', pcm: 'DC Fan' }, language)} (1.8A)
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-lg bg-stone-50 p-2.5 text-center">
            <div>
              <div className="text-[11px] text-stone-500">
                {pickText({ en: 'Battery', ha: 'Baturi', yo: 'Bátìrì', ig: 'Batrị', pcm: 'Battery' }, language)}
              </div>
              <div className="text-sm font-bold text-stone-900">12 V</div>
            </div>
            <div>
              <div className="text-[11px] text-stone-500">
                {pickText({ en: 'Current (I)', ha: 'Wuta (I)', yo: 'Ìṣàn (I)', ig: 'Ọkụ (I)', pcm: 'Current (I)' }, language)}
              </div>
              <div className="text-sm font-bold text-blue-700">{loadAmps.toFixed(1)} A</div>
            </div>
            <div>
              <div className="text-[11px] text-stone-500">
                {pickText({ en: 'Power (P=V×I)', ha: 'Ƙarfi (P=V×I)', yo: 'Agbára (P=V×I)', ig: 'Ike (P=V×I)', pcm: 'Pawa (P=V×I)' }, language)}
              </div>
              <div className="text-sm font-bold text-emerald-700">{watts} W</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-stone-200 bg-slate-900 p-4 text-white">
          <div className="flex w-full items-center justify-around">
            <div className="flex flex-col items-center gap-1">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-lg border ${
                  sunlight >= 15
                    ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                    : 'border-slate-700 bg-slate-800 text-slate-500'
                }`}
              >
                <Sun className="h-6 w-6" />
              </div>
              <span className="text-[11px] text-slate-300">Solar PV</span>
            </div>

            <svg className="h-4 flex-1 mx-1" viewBox="0 0 80 10">
              <line
                x1="0"
                y1="5"
                x2="80"
                y2="5"
                stroke={sunlight >= 15 ? '#FBBF24' : '#334155'}
                strokeWidth="3"
                className={sunlight >= 15 ? 'animate-flow-dash' : ''}
              />
            </svg>

            <div className="flex flex-col items-center gap-1">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-emerald-500/50 bg-emerald-500/20 text-emerald-300">
                <BatteryCharging className="h-6 w-6" />
              </div>
              <span className="text-[11px] text-slate-300">12V</span>
            </div>

            <svg className="h-4 flex-1 mx-1" viewBox="0 0 80 10">
              <line
                x1="0"
                y1="5"
                x2="80"
                y2="5"
                stroke={flowing ? '#34D399' : '#334155'}
                strokeWidth="3"
                className={flowing ? 'animate-flow-dash' : ''}
              />
            </svg>

            <div className="flex flex-col items-center gap-2">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full transition ${
                  flowing && bulbOn
                    ? 'bg-amber-400 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.85)]'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                <Lightbulb className="h-6 w-6" />
              </div>
              <span className="text-[11px] text-slate-300">
                {flowing && bulbOn ? tr('onLabel', language) : tr('offLabel', language)}
              </span>
            </div>
          </div>

          <p className="mt-4 text-center text-xs text-slate-300">
            {!switchClosed
              ? pickText(
                  {
                    en: 'Switch is OPEN: circuit path broken, zero current flows.',
                    ha: 'Makunni a BUƊE yake: hanyar wuta ta katse.',
                    yo: 'Ìyípadà ṣí sílẹ̀: ọ̀nà iná já.',
                    ig: 'Mgba ọkụ ghere oghe: okirikiri gbajiri.',
                    pcm: 'Switch dey OPEN: wire cut, no current dey flow.',
                  },
                  language
                )
              : sunlight < 15
                ? pickText(
                    {
                      en: 'Sunlight too low to charge panel. Slide sunlight above 15%!',
                      ha: 'Hasken rana ya yi ƙasa. Ƙara hasken rana sama da 15%!',
                      yo: 'Ìmọ́lẹ̀ oòrùn kéré jù. Gbé e sókè ju 15% lọ!',
                      ig: 'Anyanwụ dị ala. Bulie ya karịa 15%!',
                      pcm: 'Sun small too much. Drag sunlight pass 15%!',
                    },
                    language
                  )
                : flowing
                  ? `${watts} W`
                  : ''}
          </p>
        </div>
      </div>
    </div>
  );
};
