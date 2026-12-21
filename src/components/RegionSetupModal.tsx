import React, { useEffect, useState } from 'react';
import { Check, Globe2, MapPin, ShieldCheck, X } from 'lucide-react';
import { LANGUAGES } from '../data/languages';
import {
  COMMUNITY_MINORITY_PACKS,
  MINORITY_PACK_BY_ID,
} from '../data/minorityLanguagePacks';
import {
  NIGERIA_ZONES,
  getStateInfo,
  getZoneDefinition,
} from '../data/nigeriaRegions';
import { tr } from '../data/uiTranslations';
import {
  GeopoliticalZone,
  LanguageCode,
  MinorityPackId,
  RegionalLanguageCode,
  StudentProfile,
} from '../types/curriculum';

interface RegionSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeStudent: StudentProfile;
  language: LanguageCode;
  onSaveRegion: (update: {
    stateName: string;
    geopoliticalZone: GeopoliticalZone;
    regionLabel: string;
    registeredLocalLanguage: RegionalLanguageCode;
    minorityPackId: MinorityPackId;
  }) => void;
}

const REGIONAL_LANGS: RegionalLanguageCode[] = ['ha', 'yo', 'ig', 'pcm'];

export const RegionSetupModal: React.FC<RegionSetupModalProps> = ({
  isOpen,
  onClose,
  activeStudent,
  language,
  onSaveRegion,
}) => {
  const [zone, setZone] = useState<GeopoliticalZone>(
    activeStudent.geopoliticalZone
  );
  const [stateName, setStateName] = useState<string>(activeStudent.stateName);
  const [localLang, setLocalLang] = useState<RegionalLanguageCode>(
    activeStudent.registeredLocalLanguage
  );
  const [minorityPack, setMinorityPack] = useState<MinorityPackId>(
    activeStudent.minorityPackId ?? 'none'
  );

  useEffect(() => {
    if (isOpen) {
      setZone(activeStudent.geopoliticalZone);
      setStateName(activeStudent.stateName);
      setLocalLang(activeStudent.registeredLocalLanguage);
      setMinorityPack(activeStudent.minorityPackId ?? 'none');
    }
  }, [isOpen, activeStudent]);

  if (!isOpen) return null;

  const zoneDef = getZoneDefinition(zone);
  const stateInfo = getStateInfo(stateName);
  const suggestedIds = new Set(stateInfo.suggestedMinorityPacks);

  const handleZoneChange = (nextZone: GeopoliticalZone) => {
    setZone(nextZone);
    const nextZoneDef = getZoneDefinition(nextZone);
    const firstState = nextZoneDef.states[0];
    const info = getStateInfo(firstState);
    setStateName(info.state);
    setLocalLang(info.defaultLang);
    setMinorityPack(info.suggestedMinorityPacks[0] ?? 'none');
  };

  const handleStateChange = (nextState: string) => {
    const info = getStateInfo(nextState);
    setStateName(info.state);
    setZone(info.zone);
    setLocalLang(info.defaultLang);
    setMinorityPack(info.suggestedMinorityPacks[0] ?? 'none');
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    const info = getStateInfo(stateName);
    onSaveRegion({
      stateName: info.state,
      geopoliticalZone: info.zone,
      regionLabel: `${info.state} • ${info.zoneLabel}`,
      registeredLocalLanguage: localLang,
      minorityPackId: minorityPack,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="region-setup-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 bg-emerald-50/70 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="region-setup-title"
                className="text-base font-bold text-stone-900"
              >
                {tr('regionSetupTitle', language)}
              </h2>
              <p className="text-xs text-stone-600">{activeStudent.alias}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close region setup"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-200/70 hover:text-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-5 p-5">
          {/* Step 1: 6 Geopolitical Zones */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-stone-600">
              {tr('zoneStepLabel', language)}
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {NIGERIA_ZONES.map((z) => {
                const selected = z.id === zone;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => handleZoneChange(z.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <div className="text-xs font-bold">{z.label}</div>
                    <div className="text-[11px] text-stone-500">
                      {LANGUAGES[z.defaultLocalLanguage].nativeName} + EN
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: State inside selected Zone */}
          <div>
            <label
              htmlFor="region-state-select"
              className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-600"
            >
              2. {tr('registeredRegionLabel', language)} ({zoneDef.states.length}{' '}
              in {zoneDef.label})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {zoneDef.states.map((st) => {
                const selected = st === stateName;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStateChange(st)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      selected
                        ? 'border-emerald-700 bg-emerald-700 text-white'
                        : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Default Student Dashboard Language */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-600">
              {tr('dashboardLangStepLabel', language)}
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {REGIONAL_LANGS.map((code) => {
                const isSelected = localLang === code;
                const isStateDefault = stateInfo.defaultLang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLocalLang(code)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      isSelected
                        ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">
                        {LANGUAGES[code].nativeName}
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                      )}
                    </div>
                    <div className="mt-0.5 text-[10px] text-stone-500">
                      {isStateDefault ? `${stateName} default` : 'Override option'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Optional Community Minority Language Pack */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
            <label
              htmlFor="minority-pack-select"
              className="mb-1 flex items-center gap-1.5 text-xs font-bold text-amber-950"
            >
              <Globe2 className="h-4 w-4 text-amber-700" />
              {tr('communityMinorityPackLabel', language)}
            </label>
            <p className="mb-2.5 text-xs text-amber-900/80">
              {tr('communityPackHint', language)}
            </p>
            <select
              id="minority-pack-select"
              value={minorityPack}
              onChange={(e) => setMinorityPack(e.target.value as MinorityPackId)}
              className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800"
            >
              <option value="none">
                None — Show {LANGUAGES[localLang].name} & English only
              </option>
              {COMMUNITY_MINORITY_PACKS.map((pack) => (
                <option key={pack.id} value={pack.id}>
                  {pack.name} ({pack.primaryStates})
                  {suggestedIds.has(pack.id) ? ' ★ Suggested for state' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Preview of Scoped Student Header */}
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-950">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              {tr('headerPreviewLabel', language)}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-stone-700 ring-1 ring-stone-200">
                📍 {stateInfo.state} • {stateInfo.zoneLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-stone-100 p-1">
                <span className="rounded-md bg-emerald-700 px-2 py-0.5 font-bold text-white">
                  {LANGUAGES[localLang].name}
                </span>
                <span className="rounded-md px-2 py-0.5 font-semibold text-stone-700">
                  English
                </span>
              </span>
              {minorityPack !== 'none' && MINORITY_PACK_BY_ID[minorityPack] && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-900">
                  + {MINORITY_PACK_BY_ID[minorityPack].name} Community Pack
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-stone-200 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              {tr('cancelBtn', language)}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
            >
              {tr('applyRegionBtn', language)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
