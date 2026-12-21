import React, { useEffect, useState } from 'react';
import {
  Search,
  Volume2,
  Languages,
  Cpu,
  Download,
  ArrowRightLeft,
  CheckCircle2,
} from 'lucide-react';
import { STEM_LEXICON } from '../data/stemLexicon';
import {
  LANGUAGE_LIST,
  LANGUAGES,
  UI_STRINGS,
  normalizeDiacritics,
  pickText,
} from '../data/languages';
import { getMinorityTerm } from '../data/minorityLanguagePacks';
import { LEXICON_CATEGORY_LABELS, tr } from '../data/uiTranslations';
import {
  PARALLEL_STEM_PHRASES,
  translateStemOfflineInstant,
} from '../ai/instantTranslator';
import { edgeAiClient, ModelProgressEvent } from '../ai/edgeAiClient';
import { speakTextOffline } from '../ai/orfEngine';
import {
  CustomMinorityTerm,
  LanguageCode,
  StudentProfile,
} from '../types/curriculum';

interface LexiconTranslatorViewProps {
  language: LanguageCode;
  student?: StudentProfile;
  customMinorityTerms?: CustomMinorityTerm[];
}

export const LexiconTranslatorView: React.FC<LexiconTranslatorViewProps> = ({
  language,
  student,
  customMinorityTerms = [],
}) => {
  const registeredLocal = student?.registeredLocalLanguage ?? 'ha';
  const [showAllLanguages, setShowAllLanguages] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [srcLang, setSrcLang] = useState<LanguageCode>('en');
  const [tgtLang, setTgtLang] = useState<LanguageCode>(
    language === 'en' ? registeredLocal : language
  );
  const [inputText, setInputText] = useState(
    PARALLEL_STEM_PHRASES[0].en
  );
  const [translatedOutput, setTranslatedOutput] = useState('');
  const [matchedTerms, setMatchedTerms] = useState<
    Array<{ source: string; target: string; englishBridge: string }>
  >([]);
  const [translationSource, setTranslationSource] = useState<string>('');
  const [nllbStatus, setNllbStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    edgeAiClient.nllbReady ? 'ready' : 'idle'
  );
  const [progressInfo, setProgressInfo] = useState<ModelProgressEvent | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setSrcLang('en');
    setTgtLang(registeredLocal);
    setInputText(PARALLEL_STEM_PHRASES[0].en);
    setTranslatedOutput('');
    setMatchedTerms([]);
    setTranslationSource('');
  }, [registeredLocal]);

  useEffect(() => {
    if (language !== 'en') {
      if (srcLang === language) {
        setSrcLang('en');
      }
      setTgtLang(language);
    } else if (srcLang === 'en') {
      setTgtLang(registeredLocal);
    }
  }, [language, registeredLocal]);

  useEffect(() => {
    const unsub = edgeAiClient.onProgress((evt) => {
      if (evt.task === 'nllb') setProgressInfo(evt);
    });
    return unsub;
  }, []);

  const categories = [
    'All',
    'Numbers & Operations',
    'Geometry & Measurement',
    'Matter & Environment',
    'Energy & Solar',
    'Life & Agriculture',
    'Digital & AI',
  ];

  const availableLangs = showAllLanguages
    ? LANGUAGE_LIST
    : [LANGUAGES[registeredLocal], LANGUAGES.en];

  const filteredLexicon = STEM_LEXICON.filter((entry) => {
    if (category !== 'All' && entry.category !== category) return false;
    if (!search.trim()) return true;
    const q = normalizeDiacritics(search);
    const minority = getMinorityTerm(
      student?.minorityPackId,
      entry.id,
      customMinorityTerms
    );
    return (
      normalizeDiacritics(entry.terms.en).includes(q) ||
      normalizeDiacritics(entry.terms.ha).includes(q) ||
      normalizeDiacritics(entry.terms.yo).includes(q) ||
      normalizeDiacritics(entry.terms.ig).includes(q) ||
      normalizeDiacritics(entry.terms.pcm ?? '').includes(q) ||
      (minority ? normalizeDiacritics(minority.term).includes(q) : false)
    );
  });

  const handleInstantTranslate = (overrideText?: string, overrideSrc?: LanguageCode, overrideTgt?: LanguageCode) => {
    const text = overrideText ?? inputText;
    const s = overrideSrc ?? srcLang;
    const t = overrideTgt ?? tgtLang;
    const res = translateStemOfflineInstant(text, s, t);
    setTranslatedOutput(res.translatedText);
    setMatchedTerms(res.matchedTerms);
    setTranslationSource(
      res.method === 'sentence-match'
        ? 'Curated Parallel NERDC Corpus (0 MB • Offline)'
        : `STEM Lexicon Bridge (${res.matchedTerms.length} concepts • 0 MB Offline)`
    );
  };

  const handleLoadNllb = async () => {
    setNllbStatus('loading');
    setErrorMsg('');
    try {
      await edgeAiClient.loadNllbModel();
      setNllbStatus('ready');
    } catch (err) {
      setNllbStatus('error');
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not download ONNX NLLB weights while offline.'
      );
    }
  };

  const handleRunNllbTranslate = async () => {
    setErrorMsg('');
    try {
      const out = await edgeAiClient.translateWithNllb(
        inputText,
        LANGUAGES[srcLang].nllbCode,
        LANGUAGES[tgtLang].nllbCode
      );
      setTranslatedOutput(out);
      setMatchedTerms([]);
      setTranslationSource(
        `On-Device NLLB-200 Neural Model (${edgeAiClient.activeDevice.toUpperCase()})`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Translation failed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Offline Translator Panel */}
      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
              <Languages className="h-3.5 w-3.5" /> {tr('translatorBadge', language)}
            </span>
            <h2 className="mt-1.5 text-xl font-bold text-stone-900">
              {tr('translatorTitle', language)}
            </h2>
            <p className="text-sm text-stone-600">
              {tr('translatorDesc', language)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {nllbStatus === 'ready' ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                NLLB-200 ({edgeAiClient.activeDevice.toUpperCase()})
              </span>
            ) : (
              <button
                type="button"
                disabled={nllbStatus === 'loading'}
                onClick={handleLoadNllb}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-bold text-stone-800 hover:bg-stone-100 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-blue-700" />
                {nllbStatus === 'loading'
                  ? 'ONNX...'
                  : tr('downloadNllbBtn', language)}
              </button>
            )}
          </div>
        </div>

        {/* Quick Practice Presets (EN <-> HA/Local) */}
        <div className="mt-3 rounded-xl border border-stone-200 bg-stone-50 p-3">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wide text-stone-500">
            {tr('quickPresetsLabel', language)}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PARALLEL_STEM_PHRASES.slice(0, 4).map((phrase, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  const s = srcLang;
                  const t = tgtLang === s ? (s === 'en' ? registeredLocal : 'en') : tgtLang;
                  const txt = pickText(phrase, s);
                  setTgtLang(t);
                  setInputText(txt);
                  handleInstantTranslate(txt, s, t);
                }}
                className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-left text-xs font-medium text-stone-700 hover:border-emerald-400 hover:bg-emerald-50"
              >
                {pickText(phrase, srcLang).slice(0, 56)}...
              </button>
            ))}
          </div>
        </div>

        {nllbStatus === 'loading' && progressInfo && (
          <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
            <div className="mb-1 flex justify-between font-semibold">
              <span>{progressInfo.file || 'Initializing ONNX Runtime Web...'}</span>
              <span>
                {progressInfo.progress !== undefined
                  ? `${Math.round(progressInfo.progress)}%`
                  : progressInfo.status || ''}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-blue-200">
              <div
                className="h-full bg-blue-700 transition-all"
                style={{ width: `${Math.round(progressInfo.progress ?? 15)}%` }}
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900">
            {errorMsg}
          </div>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <select
                value={srcLang}
                onChange={(e) => setSrcLang(e.target.value as LanguageCode)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800"
              >
                {availableLangs.map((l) => (
                  <option key={l.code} value={l.code}>
                    {tr('fromLabel', language)} {l.nativeName}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const prev = srcLang;
                  setSrcLang(tgtLang);
                  setTgtLang(prev);
                  if (translatedOutput && !translatedOutput.startsWith('[')) {
                    setInputText(translatedOutput);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-100"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" /> {tr('swapBtn', language)}
              </button>
              <select
                value={tgtLang}
                onChange={(e) => setTgtLang(e.target.value as LanguageCode)}
                className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800"
              >
                {availableLangs.map((l) => (
                  <option key={l.code} value={l.code}>
                    {tr('toLabel', language)} {l.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white p-3 text-sm text-stone-800"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleInstantTranslate()}
                className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                {tr('instantBridgeBtn', language)}
              </button>
              {nllbStatus === 'ready' && (
                <button
                  type="button"
                  onClick={handleRunNllbTranslate}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  <Cpu className="h-3.5 w-3.5" /> {tr('runNeuralBtn', language)}
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-stone-200 bg-stone-50 p-4">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
                  {LANGUAGES[tgtLang].nativeName} • {tr('outputLabel', language)}
                </span>
                {translatedOutput && (
                  <button
                    type="button"
                    onClick={() => speakTextOffline(translatedOutput, tgtLang)}
                    className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-700"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-emerald-700" />
                    {UI_STRINGS.listenAudio[language]}
                  </button>
                )}
              </div>
              <p className="text-sm leading-relaxed font-medium text-stone-900">
                {translatedOutput || '—'}
              </p>

              {matchedTerms.length > 0 && (
                <div className="mt-3 border-t border-stone-200 pt-2">
                  <div className="mb-1.5 text-[11px] font-bold text-stone-500">
                    {tr('wordBreakdownLabel', language)}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {matchedTerms.map((m, i) => (
                      <span
                        key={i}
                        className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs font-semibold text-stone-800"
                      >
                        {m.source} → <span className="text-emerald-700">{m.target}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {translationSource && (
              <div className="mt-3 border-t border-stone-200 pt-2 text-[11px] font-semibold text-emerald-800">
                {translationSource}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Open-Source CC-BY-4.0 Lexicon */}
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-stone-900">
              {tr('lexiconHeading', language)} ({STEM_LEXICON.length} • CC-BY-4.0)
            </h3>
            <p className="text-xs text-stone-500">
              {tr('lexiconSubheading', language)}
            </p>
          </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllLanguages((v) => !v)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  showAllLanguages
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                    : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                {showAllLanguages
                  ? tr('scopedLanguagesBtn', language)
                  : tr('showAllLanguagesBtn', language)}
              </button>
              <div className="relative w-full sm:w-64">
                <Search className="absolute top-2.5 left-3 h-4 w-4 text-stone-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tr('searchPlaceholder', language)}
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 py-2 pr-3 pl-9 text-sm text-stone-800"
                />
              </div>
            </div>
          </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-emerald-700 text-white'
                  : 'border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {LEXICON_CATEGORY_LABELS[cat]
                ? pickText(LEXICON_CATEGORY_LABELS[cat], language)
                : cat}
            </button>
          ))}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {filteredLexicon.map((item) => {
            const minority = getMinorityTerm(
              student?.minorityPackId,
              item.id,
              customMinorityTerms
            );
            return (
              <div
                key={item.id}
                className="rounded-xl border border-stone-200 bg-stone-50/70 p-4"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-base font-bold text-stone-900">
                    {pickText(item.terms, language)}{' '}
                    {language !== 'en' && (
                      <span className="text-xs font-normal text-stone-500">
                        ({item.terms.en})
                      </span>
                    )}
                  </span>
                  <span className="rounded-full border border-stone-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                    {LEXICON_CATEGORY_LABELS[item.category]
                      ? pickText(LEXICON_CATEGORY_LABELS[item.category], language)
                      : item.category}
                  </span>
                </div>

                {showAllLanguages ? (
                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div className="rounded-lg border border-teal-200 bg-teal-50/60 p-2">
                      <div className="font-bold text-teal-900">Hausa</div>
                      <div className="font-semibold text-stone-900">{item.terms.ha}</div>
                      <div className="text-[10px] text-teal-700">/{item.phonetic.ha}/</div>
                    </div>
                    <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-2">
                      <div className="font-bold text-amber-900">Yorùbá</div>
                      <div className="font-semibold text-stone-900">{item.terms.yo}</div>
                      <div className="text-[10px] text-amber-700">/{item.phonetic.yo}/</div>
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-2">
                      <div className="font-bold text-emerald-900">Igbo</div>
                      <div className="font-semibold text-stone-900">{item.terms.ig}</div>
                      <div className="text-[10px] text-emerald-700">/{item.phonetic.ig}/</div>
                    </div>
                    <div className="rounded-lg border border-purple-200 bg-purple-50/60 p-2">
                      <div className="font-bold text-purple-900">Pidgin</div>
                      <div className="font-semibold text-stone-900">
                        {pickText(item.terms, 'pcm')}
                      </div>
                      <div className="text-[10px] text-purple-700">
                        /{item.phonetic.pcm}/
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className={`grid gap-2 text-xs ${
                      minority ? 'grid-cols-3' : 'grid-cols-2'
                    }`}
                  >
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-2">
                      <div className="font-bold text-emerald-900">
                        {LANGUAGES[registeredLocal].name}
                      </div>
                      <div className="font-semibold text-stone-900">
                        {pickText(item.terms, registeredLocal)}
                      </div>
                      <div className="text-[10px] text-emerald-700">
                        /{item.phonetic[registeredLocal]}/
                      </div>
                    </div>
                    <div className="rounded-lg border border-stone-200 bg-white p-2">
                      <div className="font-bold text-stone-800">English</div>
                      <div className="font-semibold text-stone-900">
                        {item.terms.en}
                      </div>
                      <div className="text-[10px] text-stone-500">
                        {tr('examStandardLabel', language)}
                      </div>
                    </div>
                    {minority && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2">
                        <div className="font-bold text-amber-900">
                          {minority.packName}
                        </div>
                        <div className="font-semibold text-stone-900">
                          {minority.term}
                        </div>
                        <div className="text-[10px] text-amber-700">
                          {minority.phonetic ? `/${minority.phonetic}/` : 'Community'}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <p className="mt-2.5 text-xs text-stone-600">
                  {pickText(item.example, language)}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
