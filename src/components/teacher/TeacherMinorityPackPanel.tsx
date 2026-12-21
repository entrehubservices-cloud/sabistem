import React, { useMemo, useState } from 'react';
import { BookPlus, CheckCircle2, Download, Globe2 } from 'lucide-react';
import {
  COMMUNITY_MINORITY_PACKS,
  MINORITY_PACK_BY_ID,
} from '../../data/minorityLanguagePacks';
import { STEM_LEXICON } from '../../data/stemLexicon';
import { tr } from '../../data/uiTranslations';
import { triggerFileDownload } from '../../storage/localDb';
import {
  CustomMinorityTerm,
  LanguageCode,
  MinorityPackId,
} from '../../types/curriculum';

interface TeacherMinorityPackPanelProps {
  language: LanguageCode;
  customTerms: CustomMinorityTerm[];
  onAddCustomTerm: (term: CustomMinorityTerm) => void;
}

type ActivePackId = Exclude<MinorityPackId, 'none'>;

export const TeacherMinorityPackPanel: React.FC<
  TeacherMinorityPackPanelProps
> = ({ language, customTerms, onAddCustomTerm }) => {
  const [selectedPackId, setSelectedPackId] =
    useState<ActivePackId>('urhobo');
  const [lexiconId, setLexiconId] = useState<string>(STEM_LEXICON[0].id);
  const [localTerm, setLocalTerm] = useState<string>('');
  const [phonetic, setPhonetic] = useState<string>('');
  const [locationLabel, setLocationLabel] = useState<string>('Delta State');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const selectedPack = MINORITY_PACK_BY_ID[selectedPackId];

  const mergedRows = useMemo(() => {
    const customMap = new Map(
      customTerms
        .filter((t) => t.packId === selectedPackId)
        .map((t) => [t.lexiconId, t])
    );

    const rows: Array<{
      lexiconId: string;
      english: string;
      term: string;
      phonetic: string;
      source: 'built-in' | 'teacher-added';
    }> = [];

    for (const [id, builtIn] of Object.entries(selectedPack.terms)) {
      const override = customMap.get(id);
      const entry = STEM_LEXICON.find((x) => x.id === id);
      rows.push({
        lexiconId: id,
        english: entry?.terms.en ?? id,
        term: override ? override.localTerm : builtIn.term,
        phonetic: override ? override.phonetic || '' : builtIn.phonetic,
        source: override ? 'teacher-added' : 'built-in',
      });
    }

    for (const [id, custom] of customMap.entries()) {
      if (!selectedPack.terms[id]) {
        const entry = STEM_LEXICON.find((x) => x.id === id);
        rows.push({
          lexiconId: id,
          english: entry?.terms.en ?? id,
          term: custom.localTerm,
          phonetic: custom.phonetic || '',
          source: 'teacher-added',
        });
      }
    }

    return rows;
  }, [selectedPackId, selectedPack, customTerms]);

  const handleSubmitTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!localTerm.trim()) return;

    const entry = STEM_LEXICON.find((x) => x.id === lexiconId);
    const newTerm: CustomMinorityTerm = {
      id: `${selectedPackId}-${lexiconId}-${Date.now().toString(36)}`,
      packId: selectedPackId,
      lexiconId,
      englishTerm: entry?.terms.en ?? lexiconId,
      localTerm: localTerm.trim(),
      phonetic: phonetic.trim() || undefined,
    };

    onAddCustomTerm(newTerm);
    setLocalTerm('');
    setPhonetic('');
    setSavedBanner(
      `Added "${newTerm.localTerm}" to ${selectedPack.name} community pack offline.`
    );
    window.setTimeout(() => setSavedBanner(null), 4000);
  };

  const handleExportPackJson = () => {
    const payload = {
      schema: 'sabistem-community-minority-pack-v1',
      license: 'CC-BY-4.0',
      packId: selectedPack.id,
      name: selectedPack.name,
      primaryStates: selectedPack.primaryStates,
      exportedAt: new Date().toISOString(),
      terms: mergedRows,
    };
    triggerFileDownload(
      `sabistem-${selectedPack.id}-pack.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  return (
    <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-200 pb-4">
        <div>
          <h3 className="flex items-center gap-2 text-base font-bold text-stone-900">
            <Globe2 className="h-5 w-5 text-amber-700" />
            Extensible Community Minority Language Packs (CC-BY-4.0)
          </h3>
          <p className="mt-0.5 text-xs text-stone-600">
            Carry every Nigerian community along without cluttering the main
            dashboard. Teachers can contribute offline STEM translations for
            local tablets.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportPackJson}
          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-100"
        >
          <Download className="h-3.5 w-3.5" />
          Export {selectedPack.name} Pack (.json)
        </button>
      </div>

      {/* Pack Selector Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {COMMUNITY_MINORITY_PACKS.map((pack) => {
          const active = pack.id === selectedPackId;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => {
                setSelectedPackId(pack.id);
                setLocationLabel(pack.primaryStates);
              }}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-amber-700 bg-amber-700 text-white'
                  : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {pack.name} ·{' '}
              <span className="opacity-80">{pack.primaryStates}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        {/* Existing & Teacher-Added Terms Table */}
        <div className="lg:col-span-3">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-500">
            {selectedPack.name} STEM Glossary ({mergedRows.length} terms)
          </div>
          <div className="max-h-64 overflow-y-auto rounded-xl border border-stone-200">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-stone-50 text-stone-600">
                <tr>
                  <th className="px-3 py-2 font-bold">English STEM Term</th>
                  <th className="px-3 py-2 font-bold">
                    {selectedPack.name} Word
                  </th>
                  <th className="px-3 py-2 font-bold">Phonetic</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {mergedRows.map((row) => (
                  <tr key={row.lexiconId}>
                    <td className="px-3 py-2 font-medium text-stone-800">
                      {row.english}
                    </td>
                    <td className="px-3 py-2 font-bold text-amber-900">
                      {row.term}
                      {row.source === 'teacher-added' && (
                        <span className="ml-1.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                          Teacher
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-stone-500">
                      {row.phonetic || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Offline Community Term Form */}
        <form
          onSubmit={handleSubmitTerm}
          className="space-y-3 rounded-xl border border-stone-200 bg-stone-50/70 p-4 lg:col-span-2"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-800">
            <BookPlus className="h-4 w-4 text-emerald-700" />
            {tr('addMinorityTermBtn', language)}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-stone-600">
              STEM Concept (NERDC Lexicon)
            </label>
            <select
              value={lexiconId}
              onChange={(e) => setLexiconId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            >
              {STEM_LEXICON.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.terms.en} ({entry.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-stone-600">
              {selectedPack.name} Translation
            </label>
            <input
              type="text"
              required
              value={localTerm}
              onChange={(e) => setLocalTerm(e.target.value)}
              placeholder={`e.g. local ${selectedPack.name} word`}
              className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                Phonetic Guide
              </label>
              <input
                type="text"
                value={phonetic}
                onChange={(e) => setPhonetic(e.target.value)}
                placeholder="e.g. ah-meh"
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-stone-600">
                School Location
              </label>
              <input
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-amber-700 px-3 py-2 text-xs font-bold text-white hover:bg-amber-800"
          >
            Save Word to {selectedPack.name} Offline Pack
          </button>

          {savedBanner && (
            <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              {savedBanner}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
