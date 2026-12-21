import React, { useState } from 'react';
import { pickText } from '../../data/languages';
import { LanguageCode } from '../../types/curriculum';
import { Thermometer } from 'lucide-react';
import { tr } from '../../data/uiTranslations';

interface Props {
  language: LanguageCode;
  bridgeMode: boolean;
}

export const WaterMatterLab: React.FC<Props> = ({ language, bridgeMode }) => {
  const [tempC, setTempC] = useState(28);

  const stateInfo =
    tempC <= 0
      ? {
          state: { en: 'Solid (Ice)', ha: 'Kauri (Ƙanƙara)', yo: 'Líle (Yìnyín)', ig: 'Ihe siri ike (Ice)', pcm: 'Solid (Ice Block)' },
          color: 'bg-cyan-100 text-cyan-900 border-cyan-300',
          desc: pickText(
            {
              en: 'Particles are tightly packed and vibrate in a fixed shape.',
              ha: 'Ƙwayoyin suna matse wuri guda kuma suna riƙe siffa.',
              yo: 'Àwọn hóró sún mọ́ra pẹ̀lú ìrísí pàtó.',
              ig: 'Irighiri jikọtara ọnụ ma nwee otu ụdị.',
              pcm: 'Small pieces jam tight together inside strong ice block shape.',
            },
            language
          ),
          spacing: 'gap-1',
          dotColor: 'bg-cyan-600',
          anim: '',
        }
      : tempC < 100
        ? {
            state: { en: 'Liquid (Water)', ha: 'Ruwa (Liquid)', yo: 'Omi (Liquid)', ig: 'Mmiri (Liquid)', pcm: 'Liquid (Wota)' },
            color: 'bg-blue-100 text-blue-900 border-blue-300',
            desc: pickText(
              {
                en: 'Particles slide past one another freely; takes shape of its container.',
                ha: 'Ƙwayoyin suna yawo a hankali; ruwa yana ɗaukar siffar kwano.',
                yo: 'Àwọn hóró ń ṣàn; omi ń gba ìrísí ohun tí ó wà nínú rẹ̀.',
                ig: 'Irighiri na-agagharị; mmiri na-ewere ụdị arịa ya.',
                pcm: 'Pieces dey slide well-well; wota dey take shape of bucket.',
              },
              language
            ),
            spacing: 'gap-3',
            dotColor: 'bg-blue-600',
            anim: 'animate-float-slow',
          }
        : {
            state: { en: 'Gas (Steam)', ha: 'Iska / Tururi (Gas)', yo: 'Afẹ́fẹ́ / Èéfín (Gas)', ig: 'Ikuku / Uzuoku (Gas)', pcm: 'Gas (Hot Steam)' },
            color: 'bg-amber-100 text-amber-900 border-amber-300',
            desc: pickText(
              {
                en: 'Particles gain high heat energy, evaporate rapidly, and spread apart!',
                ha: 'Ƙwayoyin suna samun zafi mai yawa su tashi a matsayin tururi!',
                yo: 'Àwọn hóró gba ooru púpọ̀, wọ́n sì ń fò lọ sókè bí èéfín!',
                ig: 'Irighiri na-enweta okpomọkụ dị ukwuu ma gbasaa dị ka uzuoku!',
                pcm: 'Hot fire give pieces plenty energy so dem fly up spread everywhere!',
              },
              language
            ),
            spacing: 'gap-6',
            dotColor: 'bg-amber-600',
            anim: 'animate-pulse-beacon',
          };

  return (
    <div className="space-y-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-semibold text-stone-900">
            {pickText(
              {
                en: 'States of Matter & Water Temperature Lab',
                ha: 'Gwajin Yanayoyin Matter da Zafin Ruwa',
                yo: 'Àyẹ̀wò Ìrísí Matter àti Ooru Omi',
                ig: 'Nnwale Ọnọdụ Matter na Okpomọkụ Mmiri',
                pcm: 'Solid, Wota & Steam Heat Lab',
              },
              language
            )}
          </h4>
          {bridgeMode && language !== 'en' && (
            <p className="text-xs text-stone-500">
              {tr('englishExamBridgePrefix', language)}: Solid (0°C) ⇄ Liquid ⇄ Gas Steam (100°C)
            </p>
          )}
        </div>
        <span className={`rounded-full border px-3 py-1 text-xs font-bold ${stateInfo.color}`}>
          {pickText(stateInfo.state, language)} • {tempC}°C
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
            <span className="inline-flex items-center gap-1">
              <Thermometer className="h-4 w-4 text-rose-600" />
              {pickText({ en: 'Adjust Temperature (°C)', ha: 'Canja Zafi (°C)', yo: 'Ṣàtúnṣe Ooru (°C)', ig: 'Gbanwee Okpomọkụ (°C)', pcm: 'Set Heat (°C)' }, language)}
            </span>
            <span>{tempC}°C</span>
          </div>
          <input
            type="range"
            min={-15}
            max={120}
            value={tempC}
            onChange={(e) => setTempC(Number(e.target.value))}
            className="w-full accent-blue-700"
          />
          <div className="flex flex-wrap gap-2">
            {[
              { label: pickText({ en: 'Ice (-5°C)', ha: 'Ƙanƙara (-5°C)', yo: 'Yìnyín (-5°C)', ig: 'Ice (-5°C)', pcm: 'Ice (-5°C)' }, language), val: -5 },
              { label: pickText({ en: 'Noon (35°C)', ha: 'Rana (35°C)', yo: 'Ọ̀sán (35°C)', ig: 'Ehihie (35°C)', pcm: 'Hot Sun (35°C)' }, language), val: 35 },
              { label: pickText({ en: 'Boiling (100°C)', ha: 'Tafasa (100°C)', yo: 'Hóhó (100°C)', ig: 'Isi (100°C)', pcm: 'Boil (100°C)' }, language), val: 100 },
            ].map((preset) => (
              <button
                key={preset.val}
                type="button"
                onClick={() => setTempC(preset.val)}
                className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-200"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-stone-600">{stateInfo.desc}</p>
        </div>

        <div className="flex flex-col items-center justify-center rounded-xl border border-stone-200 bg-white p-5">
          <div className={`grid grid-cols-4 ${stateInfo.spacing} transition-all duration-300`}>
            {Array.from({ length: 12 }).map((_, idx) => (
              <div
                key={idx}
                className={`h-4 w-4 rounded-full ${stateInfo.dotColor} ${stateInfo.anim} transition-all duration-300`}
              />
            ))}
          </div>
          <span className="mt-4 text-xs font-medium text-stone-500">
            {pickText({ en: 'Particle Spacing at', ha: 'Matsayin Ƙwayoyi a', yo: 'Ìṣípò Hóró ní', ig: 'Ọnọdụ Irighiri na', pcm: 'Piece Space at' }, language)} {tempC}°C
          </span>
        </div>
      </div>
    </div>
  );
};
