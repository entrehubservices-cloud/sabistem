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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="region-setup-title"
    >
      <div className="apple-overlay max-h-[92vh] w-full max-w-2xl overflow-y-auto">
        <div className="flex items-center justify-between border-b border-black/[0.07] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0071e3] text-white">
              <MapPin className="h-4 w-4" />
            </div>
            <div>
              <h2
                id="region-setup-title"
                className="text-[16px] font-semibold tracking-[-0.01em] text-[#1d1d1f]"
              >
                {tr('regionSetupTitle', language)}
              </h2>
              <p className="text-xs text-[#86868b]">{activeStudent.alias}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close region setup"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#6e6e73] transition hover:bg-black/[0.05] hover:text-[#1d1d1f]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="space-y-6 p-6">
          {/* Step 1: 6 Geopolitical Zones */}
          <div>
            <label className="mb-2.5 block text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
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
                    className={`rounded-[14px] px-3.5 py-2.5 text-left transition ${
                      selected
                        ? 'bg-[#0071e3]/10 text-[#1d1d1f] ring-1.5 ring-[#0071e3]'
                        : 'bg-[#f5f5f7] text-[#424245] hover:bg-[#e8e8ed]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{z.label}</div>
                    <div className="text-[11px] text-[#6e6e73]">
                      {LANGUAGES[z.defaultLocalLanguage].nativeName} + EN
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: State inside selected Zone */}
          <div>
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
              2. {tr('registeredRegionLabel', language)} ({zoneDef.states.length}{' '}
              · {zoneDef.label})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {zoneDef.states.map((st) => {
                const selected = st === stateName;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStateChange(st)}
                    className={`min-h-[36px] rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      selected
                        ? 'bg-[#1d1d1f] text-white'
                        : 'bg-[#f5f5f7] text-[#424245] hover:bg-[#e8e8ed]'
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
            <label className="mb-2 block text-[11px] font-semibold uppercase tracking-wider text-[#86868b]">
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
                    className={`rounded-[14px] px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? 'bg-[#0071e3]/10 text-[#1d1d1f] ring-1.5 ring-[#0071e3]'
                        : 'bg-[#f5f5f7] text-[#424245] hover:bg-[#e8e8ed]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold">
                        {LANGUAGES[code].nativeName}
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-[#0071e3]" />
                      )}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#86868b]">
                      {isStateDefault ? `${stateName} default` : 'Override'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 4: Optional Community Minority Language Pack */}
          <div className="rounded-[16px] bg-[#f5f5f7] p-4">
            <label
              htmlFor="minority-pack-select"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f]"
            >
              <Globe2 className="h-4 w-4 text-[#0071e3]" />
              {tr('communityMinorityPackLabel', language)}
            </label>
            <p className="mb-2.5 text-xs text-[#6e6e73]">
              {tr('communityPackHint', language)}
            </p>
            <select
              id="minority-pack-select"
              value={minorityPack}
              onChange={(e) => setMinorityPack(e.target.value as MinorityPackId)}
              className="w-full rounded-[12px] border border-black/[0.08] bg-white px-3.5 py-2.5 text-xs font-medium text-[#1d1d1f]"
            >
              <option value="none">
                None — {LANGUAGES[localLang].name} &amp; English only
              </option>
              {COMMUNITY_MINORITY_PACKS.map((pack) => (
                <option key={pack.id} value={pack.id}>
                  {pack.name} ({pack.primaryStates})
                  {suggestedIds.has(pack.id) ? ' ★ Suggested' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Quiet Preview */}
          <div className="rounded-[16px] border border-black/[0.07] bg-white p-3.5 text-xs text-[#1d1d1f]">
            <div className="flex items-center gap-1.5 font-semibold text-[#6e6e73]">
              <ShieldCheck className="h-4 w-4 text-[#0071e3]" />
              {tr('headerPreviewLabel', language)}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#f5f5f7] px-3 py-1 font-medium text-[#1d1d1f]">
                📍 {stateInfo.state} • {stateInfo.zoneLabel}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e8e8ed] p-0.5">
                <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-[#1d1d1f] shadow-xs">
                  {LANGUAGES[localLang].name}
                </span>
                <span className="rounded-full px-2.5 py-0.5 font-medium text-[#6e6e73]">
                  English
                </span>
              </span>
              {minorityPack !== 'none' && MINORITY_PACK_BY_ID[minorityPack] && (
                <span className="text-[11px] font-medium text-[#6e6e73]">
                  +{MINORITY_PACK_BY_ID[minorityPack].name}
                </span>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-black/[0.07] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] rounded-full px-4 py-2 text-xs font-medium text-[#6e6e73] transition hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
            >
              {tr('cancelBtn', language)}
            </button>
            <button
              type="submit"
              className="min-h-[42px] rounded-full bg-[#0071e3] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#0066cc]"
            >
              {tr('applyRegionBtn', language)}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
