import { LANGUAGES, normalizeDiacritics, pickText } from '../data/languages';
import { ALL_LESSONS } from '../data/nerdcCurriculum';
import { STEM_LEXICON } from '../data/stemLexicon';
import { LanguageCode, LocalizedText } from '../types/curriculum';

export interface InstantTranslationResult {
  translatedText: string;
  matchedTerms: Array<{
    source: string;
    target: string;
    englishBridge: string;
  }>;
  method: 'sentence-match' | 'curated-stem-bridge';
}

export const PARALLEL_STEM_PHRASES: LocalizedText[] = [
  {
    en: 'Solar panels convert sunlight into electrical energy for clean water and learning.',
    ha: 'Fanal na rana yana mayar da hasken rana zuwa wutar lantarki don ruwa mai tsafta da karatu.',
    yo: 'Pánẹ́lì oòrùn ń yí ìmọ́lẹ̀ oòrùn di iná mànàmáná fún omi mímọ́ àti kíkàwé.',
    ig: 'Panelụ anyanwụ na-agbanwe ìhè anyanwụ ka ọ bụrụ ọkụ eletrik maka mmiri dị ọcha na mmụta.',
    pcm: 'Solar panel dey turn sunlight enter electric pawa for clean wota and book learning.',
  },
  {
    en: 'A robot uses sensors and motors to avoid obstacles and water crops.',
    ha: 'Robot yana amfani da na’urorin ji (sensors) da motoci don guje wa cikas da shayar da shuke-shuke.',
    yo: 'Róbọ́ọ̀tì ń lo sẹ́ńsọ̀ àti mọ́tò láti yẹra fún ìdènà kí ó sì bomi rin ohun ọ̀gbìn.',
    ig: 'Rọbọtị na-eji sensọ na mọto zere ihe mgbochi ma gbaa ihe ubi mmiri.',
    pcm: 'Robot dey use sensor and motor dodge stone and give farm crop wota.',
  },
  {
    en: 'Plants absorb water through their roots and make food in green leaves.',
    ha: 'Shuke-shuke suna shan ruwa ta saiwa kuma suna yin abinci a cikin koren ganye.',
    yo: 'Ohun ọ̀gbìn ń fa omi nípasẹ̀ gbòǹgbò wọn, wọ́n sì ń ṣe oúnjẹ nínú ewé tútù.',
    ig: 'Osisi na-amị mmiri site na mgbọrọgwụ ha ma na-eme nri n’akwụkwọ ndụ.',
    pcm: 'Crop dey drink wota with dem root and cook food inside green leaf.',
  },
  {
    en: 'Two quarters equal one half, which is fifty percent.',
    ha: 'Rubu’i biyu suna daidai da rabi, wanda shi ne kashi hamsin cikin ɗari (50%).',
    yo: 'Ìdámẹ́rin méjì dọ́gba pẹ̀lú ìdajì, èyí tí í ṣe ìpín àádọ́ta nínú ọgọ́rùn-ún (50%).',
    ig: 'Ụzọ abụọ n’ime anọ hà ka ọkara, nke bụ pasentị iri ise (50%).',
    pcm: 'Two kwata na di same as one half, wey be fifty pasent (50%).',
  },
  {
    en: 'Water turns into steam gas when heated to one hundred degrees Celsius.',
    ha: 'Ruwa yana zama tururi (iska) idan aka dumama shi zuwa digiri ɗari (100°C).',
    yo: 'Omi máa ń yí di èéfín afẹ́fẹ́ nígbà tí ooru bá dé ọgọ́rùn-ún dìgírì (100°C).',
    ig: 'Mmiri na-aghọ uzuoku ikuku mgbe e mere ka ọ dị ọkụ ruo otu narị ogo (100°C).',
    pcm: 'Wota dey turn to hot steam breeze when fire heat am reach 100 degrees.',
  },
  {
    en: 'Electricity only lights the bulb when the circuit switch is closed.',
    ha: 'Wutar lantarki tana kunna fitila ne kawai idan an rufe makunnin zagayen wuta.',
    yo: 'Iná mànàmáná máa ń tan gílóòbù nìkan nígbà tí ìyípadà bá ti pa.',
    ig: 'Ọkụ eletrik na-eme ka bọọbụ nwee ìhè naanị mgbe e mechiri mgba ọkụ.',
    pcm: 'Current go only light di bulb when you close di circuit switch.',
  },
  {
    en: 'Computers store numbers and text using binary digits zero and one.',
    ha: 'Kwamfuta tana adana lambobi da rubutu ta amfani da lambobin binary sifili da ɗaya.',
    yo: 'Kọ̀mpútà ń pa òǹkà àti ọ̀rọ̀ mọ́ pẹ̀lú díjìtì binary òdo àti ọ̀kan.',
    ig: 'Kọmputa na-echekwa ọnụọgụ na ederede site na iji binary efu na otu.',
    pcm: 'Computer dey keep nomba and word using binary 0 and 1.',
  },
  {
    en: 'In a right-angled triangle, the square of the hypotenuse equals a squared plus b squared.',
    ha: 'A alwatika mai kusurwar daidai, murabba’in hypotenuse ya yi daidai da a² + b².',
    yo: 'Nínú onígun mẹ́ta gígùn, ìlọ́po méjì hypotenuse dọ́gba pẹ̀lú a² + b².',
    ig: 'N’akụkụ atọ ziri ezi, okpukpu abụọ nke hypotenuse hà ka a² + b².',
    pcm: 'Inside right-angle triangle, hypotenuse square equal a² + b².',
  },
  {
    en: 'How do I calculate the area and perimeter of a rectangle?',
    ha: 'Ta yaya zan lissafa faɗin sarari da zagayen iyaka na murabba’i mai tsayi?',
    yo: 'Báwo ni mo ṣe lè ṣírò ìwọ̀n ilẹ̀ àti àyíká onígun mẹ́rin gígùn?',
    ig: 'Kedu ka m ga-esi gụọ mpaghara na okirikiri oke nke akụkụ anọ ogologo?',
    pcm: 'How I go take calculate area and perimeter of rectangle?',
  },
  {
    en: 'The nucleus is the control centre of every living cell.',
    ha: 'Nucleus shi ne cibiyar kula da kowace ƙwayar halitta mai rai (cell).',
    yo: 'Nucleus ni ààrin àkóso fún gbogbo sẹ́ẹ̀lì ẹ̀dá alààyè.',
    ig: 'Nucleus bụ isi njikwa nke selụ ọ bụla dị ndụ.',
    pcm: 'Nucleus na di control oga inside every living cell.',
  },
];

// Additional classroom verbs/connectors so word-by-word bridges read naturally
const EXTRA_CONNECTORS: Array<LocalizedText> = [
  { en: 'sunlight', ha: 'hasken rana', yo: 'ìmọ́lẹ̀ oòrùn', ig: 'ìhè anyanwụ', pcm: 'sunlight' },
  { en: 'sun', ha: 'rana', yo: 'oòrùn', ig: 'anyanwụ', pcm: 'sun' },
  { en: 'light', ha: 'haske', yo: 'ìmọ́lẹ̀', ig: 'ìhè', pcm: 'light' },
  { en: 'heat', ha: 'zafi', yo: 'ooru', ig: 'okpomọkụ', pcm: 'heat / hotness' },
  { en: 'clean', ha: 'mai tsafta', yo: 'mímọ́', ig: 'dị ọcha', pcm: 'clean' },
  { en: 'learning', ha: 'koyo / karatu', yo: 'kíkàwé', ig: 'mmụta', pcm: 'book learning' },
  { en: 'science', ha: 'kimiyya', yo: 'sáyẹ́ǹsì', ig: 'sayensị', pcm: 'science' },
  { en: 'mathematics', ha: 'lissafi', yo: 'ìṣirò', ig: 'mgbakọ', pcm: 'maths / counting' },
  { en: 'school', ha: 'makaranta', yo: 'ilé-ìwé', ig: 'ụlọ akwụkwọ', pcm: 'school' },
  { en: 'student', ha: 'ɗalibi', yo: 'akẹ́kọ̀ọ́', ig: 'nwa akwụkwọ', pcm: 'pikin / student' },
  { en: 'teacher', ha: 'malami', yo: 'olùkọ́', ig: 'onye nkuzi', pcm: 'ticha' },
  { en: 'battery', ha: 'baturi', yo: 'bátìrì', ig: 'batrị', pcm: 'battery' },
  { en: 'switch', ha: 'makunni', yo: 'ìyípadà', ig: 'mgba ọkụ', pcm: 'switch' },
  { en: 'bulb', ha: 'fitila', yo: 'gílóòbù', ig: 'bọọbụ', pcm: 'bulb' },
  { en: 'obstacle', ha: 'cikas', yo: 'ìdènà', ig: 'ihe mgbochi', pcm: 'block / stone' },
  { en: 'farm', ha: 'gona', yo: 'oko', ig: 'ubi', pcm: 'farm' },
  { en: 'maize', ha: 'masara', yo: 'àgbàdo', ig: 'ọka', pcm: 'corn' },
  { en: 'rain', ha: 'ruwan sama', yo: 'òjò', ig: 'mmiri ozuzo', pcm: 'rain' },
  { en: 'steam', ha: 'tururi', yo: 'èéfín omi', ig: 'uzuoku', pcm: 'hot steam' },
  { en: 'ice', ha: 'ƙanƙara', yo: 'yìnyín', ig: 'mmiri kpụkọrọ akpụkọ', pcm: 'ice block' },
  { en: 'air', ha: 'iska', yo: 'afẹ́fẹ́', ig: 'ikuku', pcm: 'breeze' },
  { en: 'power', ha: 'ƙarfin wuta', yo: 'agbára iná', ig: 'ike ọkụ', pcm: 'pawa' },
  { en: 'measure', ha: 'auna', yo: 'wọ̀n', ig: 'tụọ', pcm: 'measure' },
  { en: 'calculate', ha: 'lissafa', yo: 'ṣírò', ig: 'gụọ', pcm: 'calculate' },
  { en: 'convert', ha: 'mayar da', yo: 'yí padà', ig: 'gbanwee', pcm: 'turn am to' },
  { en: 'and', ha: 'da', yo: 'àti', ig: 'na', pcm: 'and' },
];

/**
 * Zero-MB instant offline translator combining curated parallel NERDC STEM phrases,
 * the 5-language STEM lexicon, and classroom vocabulary across EN, HA, YO, IG, and PCM.
 */
export function translateStemOfflineInstant(
  inputText: string,
  sourceLang: LanguageCode,
  targetLang: LanguageCode
): InstantTranslationResult {
  const trimmed = inputText.trim();
  if (!trimmed) {
    return {
      translatedText: '',
      matchedTerms: [],
      method: 'curated-stem-bridge',
    };
  }
  if (sourceLang === targetLang) {
    return {
      translatedText: trimmed,
      matchedTerms: [],
      method: 'curated-stem-bridge',
    };
  }

  const normalizedInput = normalizeDiacritics(trimmed);

  // 1. Check parallel STEM phrase bank + curriculum + lexicon sentences
  const allSentencePairs: LocalizedText[] = [
    ...PARALLEL_STEM_PHRASES,
    ...STEM_LEXICON.map((e) => e.example),
    ...ALL_LESSONS.flatMap((lesson) => [
      lesson.title,
      lesson.objective,
      lesson.readingPassage.text,
      ...lesson.sections.map((s) => s.explanation),
      ...lesson.sections.map((s) => s.nigerianContext),
    ]),
  ];

  // Exact normalized match
  for (const pair of allSentencePairs) {
    const srcText = pickText(pair, sourceLang);
    if (normalizeDiacritics(srcText) === normalizedInput) {
      const matched = extractLexiconMatches(trimmed, sourceLang, targetLang);
      return {
        translatedText: pickText(pair, targetLang),
        matchedTerms: matched,
        method: 'sentence-match',
      };
    }
  }

  // High-similarity phrase match (e.g. missing punctuation or slight wording variation)
  const inputWords = new Set(
    normalizedInput.split(/[^a-z0-9]+/).filter((w) => w.length >= 3)
  );
  if (inputWords.size >= 4) {
    let bestPair: LocalizedText | null = null;
    let bestOverlap = 0;
    for (const pair of allSentencePairs) {
      const candWords = normalizeDiacritics(pickText(pair, sourceLang))
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 3);
      if (candWords.length === 0) continue;
      let hits = 0;
      for (const cw of candWords) {
        if (inputWords.has(cw)) hits++;
      }
      const jaccard = hits / new Set([...inputWords, ...candWords]).size;
      if (jaccard > 0.68 && jaccard > bestOverlap) {
        bestOverlap = jaccard;
        bestPair = pair;
      }
    }
    if (bestPair) {
      return {
        translatedText: pickText(bestPair, targetLang),
        matchedTerms: extractLexiconMatches(trimmed, sourceLang, targetLang),
        method: 'sentence-match',
      };
    }
  }

  // 2. Term-level STEM bridge substitution
  const matchedTerms = extractLexiconMatches(trimmed, sourceLang, targetLang);
  let bridgedOutput = trimmed;

  const dictionaryPool: Array<{
    src: string;
    tgt: string;
    en: string;
  }> = [
    ...STEM_LEXICON.map((entry) => ({
      src: pickText(entry.terms, sourceLang).split('(')[0].split('/')[0].trim(),
      tgt: pickText(entry.terms, targetLang).split('(')[0].split('/')[0].trim(),
      en: entry.terms.en,
    })),
    ...EXTRA_CONNECTORS.map((c) => ({
      src: pickText(c, sourceLang).split('(')[0].split('/')[0].trim(),
      tgt: pickText(c, targetLang).split('(')[0].split('/')[0].trim(),
      en: c.en,
    })),
  ].sort((a, b) => b.src.length - a.src.length);

  for (const item of dictionaryPool) {
    const normSrc = normalizeDiacritics(item.src);
    if (normSrc.length < 2) continue;
    if (normalizedInput.includes(normSrc)) {
      const escaped = item.src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
      if (regex.test(bridgedOutput)) {
        bridgedOutput = bridgedOutput.replace(regex, item.tgt);
        if (!matchedTerms.some((m) => normalizeDiacritics(m.source) === normSrc)) {
          matchedTerms.push({
            source: item.src,
            target: item.tgt,
            englishBridge: item.en,
          });
        }
      }
    }
  }

  if (matchedTerms.length === 0) {
    return {
      translatedText: `[${LANGUAGES[targetLang].name} Bridge] Try a quick preset sentence below or type any STEM keyword (e.g., robot, sensor, solar energy, fraction, ruwa, makamashi, omi, mmiri).`,
      matchedTerms: [],
      method: 'curated-stem-bridge',
    };
  }

  return {
    translatedText: bridgedOutput,
    matchedTerms,
    method: 'curated-stem-bridge',
  };
}

function extractLexiconMatches(
  text: string,
  sourceLang: LanguageCode,
  targetLang: LanguageCode
): Array<{ source: string; target: string; englishBridge: string }> {
  const norm = normalizeDiacritics(text);
  const matches: Array<{ source: string; target: string; englishBridge: string }> =
    [];
  for (const entry of STEM_LEXICON) {
    const srcTerm = pickText(entry.terms, sourceLang).split('(')[0].split('/')[0].trim();
    const normSrc = normalizeDiacritics(srcTerm);
    if (normSrc.length >= 3 && norm.includes(normSrc)) {
      matches.push({
        source: srcTerm,
        target: pickText(entry.terms, targetLang).split('(')[0].split('/')[0].trim(),
        englishBridge: entry.terms.en,
      });
    }
  }
  return matches;
}
