import { LanguageCode, LocalizedText } from '../types/curriculum';

export interface LanguageMetadata {
  code: LanguageCode;
  name: string;
  nativeName: string;
  regionTag: string;
  nllbCode: string;
  speechLang: string;
  badgeClass: string;
  accentHex: string;
  sampleGreeting: string;
}

export const LANGUAGES: Record<LanguageCode, LanguageMetadata> = {
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English (NERDC)',
    regionTag: 'National Official',
    nllbCode: 'eng_Latn',
    speechLang: 'en-NG',
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    accentHex: '#334155',
    sampleGreeting: 'Ready to explore STEM & Literacy!',
  },
  ha: {
    code: 'ha',
    name: 'Hausa',
    nativeName: 'Hausa',
    regionTag: 'Northern Nigeria',
    nllbCode: 'hau_Latn',
    speechLang: 'ha-NG',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-300',
    accentHex: '#0F766E',
    sampleGreeting: 'Barka da zuwa koyon Kimiyya da Lissafi!',
  },
  yo: {
    code: 'yo',
    name: 'Yorùbá',
    nativeName: 'Yorùbá',
    regionTag: 'South-West Nigeria',
    nllbCode: 'yor_Latn',
    speechLang: 'yo-NG',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    accentHex: '#B45309',
    sampleGreeting: 'Ẹ káàbọ̀ sí ẹ̀kọ́ Sáyẹ́ǹsì àti Ìṣirò!',
  },
  ig: {
    code: 'ig',
    name: 'Igbo',
    nativeName: 'Igbo',
    regionTag: 'South-East Nigeria',
    nllbCode: 'ibo_Latn',
    speechLang: 'ig-NG',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    accentHex: '#047857',
    sampleGreeting: 'Nnọọ na mmụta Sayensị na Mgbakọ na Mwepụ!',
  },
  pcm: {
    code: 'pcm',
    name: 'Pidgin',
    nativeName: 'Nigerian Pidgin',
    regionTag: 'South-South / National',
    nllbCode: 'pcm_Latn',
    speechLang: 'en-NG',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-300',
    accentHex: '#0369A1',
    sampleGreeting: 'How far! Make we learn Science, Tech & Maths today!',
  },
};

export const LANGUAGE_LIST: LanguageMetadata[] = [
  LANGUAGES.en,
  LANGUAGES.ha,
  LANGUAGES.yo,
  LANGUAGES.ig,
  LANGUAGES.pcm,
];

/**
 * Normalizes Nigerian diacritics (Yoruba tone marks & underdots, Igbo dotted vowels,
 * Hausa hooked letters ɓ, ɗ, ƙ, ƴ) so learners typing on standard keyboards still match.
 */
export function normalizeDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ɓ/g, 'b')
    .replace(/Ɓ/g, 'B')
    .replace(/ɗ/g, 'd')
    .replace(/Ɗ/g, 'D')
    .replace(/ƙ/g, 'k')
    .replace(/Ƙ/g, 'K')
    .replace(/ƴ/g, 'y')
    .replace(/Ƴ/g, 'Y')
    .replace(/ẹ/g, 'e')
    .replace(/ọ/g, 'o')
    .replace(/ṣ/g, 's')
    .replace(/ị/g, 'i')
    .replace(/ụ/g, 'u')
    .replace(/ṅ/g, 'n')
    .toLowerCase()
    .trim();
}

/**
 * Safely picks localized text for any LanguageCode including Nigerian Pidgin ('pcm'),
 * gracefully converting English to clear Nigerian Pidgin bridge phrasing when an explicit
 * sub-string omits `.pcm`.
 */
export function pickText(text: LocalizedText, lang: LanguageCode): string {
  if (lang === 'pcm') {
    return text.pcm || text.en;
  }
  return text[lang] || text.en;
}

export const UI_STRINGS: Record<string, LocalizedText> = {
  appTagline: {
    en: 'Offline Multilingual STEM & Literacy Bridge (NERDC P1–JSS3)',
    ha: 'Koyon Kimiyya da Karatu ba tare da Intanet ba (NERDC P1–JSS3)',
    yo: 'Ẹ̀kọ́ Sáyẹ́ǹsì àti Kíkà Lóríṣiríṣi Èdè Láìsí Íńtánẹ́ẹ̀tì (NERDC P1–JSS3)',
    ig: 'Nkuzi Sayensị na Ọgụgụ n’asụsụ dị iche iche n’enweghị Ịntanetị (NERDC P1–JSS3)',
    pcm: 'Offline STEM & Reading Bridge for Naija Schools (NERDC P1–JSS3)',
  },
  bridgeLabel: {
    en: 'Bilingual Bridge (Mother Tongue + English Exam Terms)',
    ha: 'Hada Harshe (Harshen Uwa + Kalmomin Jarabawar Turanci)',
    yo: 'Àjùmọ̀lò Èdè (Èdè Abínibí + Ọ̀rọ̀ Ìdánwò Gẹ̀ẹ́sì)',
    ig: 'Njikọ Asụsụ (Asụsụ Nne + Okwu Ule Bekee)',
    pcm: 'Two-Language Bridge (Local Talk + Official English Exam Terms)',
  },
  offlineReady: {
    en: '100% Offline Ready',
    ha: 'Aiki Ba Tare da Intanet ba',
    yo: 'Ṣiṣẹ́ Láìsí Íńtánẹ́ẹ̀tì',
    ig: 'Ọ na-arụ ọrụ n’enweghị Ịntanetị',
    pcm: 'E Dey Work 100% Offline',
  },
  recommendedNext: {
    en: 'AI Recommended Next Lesson (Bayesian Knowledge Tracing)',
    ha: 'Darasi na Gaba da AI ta Shawarta (BKT)',
    yo: 'Ẹ̀kọ́ Tókàn tí AI Dábàá (BKT)',
    ig: 'Nkuzi Na-abịa nke AI tụrụ aro (BKT)',
    pcm: 'Next Lesson Wey AI Pick For You (BKT)',
  },
  startLesson: {
    en: 'Open Lesson',
    ha: 'Buɗe Darasi',
    yo: 'Ṣí Ẹ̀kọ́',
    ig: 'Mepee Nkuzi',
    pcm: 'Open Lesson',
  },
  listenAudio: {
    en: 'Listen',
    ha: 'Saurara',
    yo: 'Gbọ́',
    ig: 'Gee ntị',
    pcm: 'Hear Am',
  },
  checkAnswer: {
    en: 'Check Answer',
    ha: 'Duba Amsa',
    yo: 'Ṣàyẹ̀wò Ìdáhùn',
    ig: 'Lelee Azịza',
    pcm: 'Check Answer',
  },
  showHint: {
    en: 'Show Socratic Hint',
    ha: 'Nuna Shawara',
    yo: 'Fihàn Ìtọ́sọ́nà',
    ig: 'Gosi Ntụziaka',
    pcm: 'Show Small Clue',
  },
  aiDisclosure: {
    en: 'UNICEF AI v3.0 Transparency Notice: You are interacting with SabiSTEM’s offline educational AI. It is not a human teacher, uses Socratic guidance, and stores zero personal data online.',
    ha: 'Sanarwar Gaskiya ta UNICEF AI v3.0: Kana magana da AI na SabiSTEM wanda ke aiki ba tare da intanet ba. Ba malami ba ne na gaske, kuma ba ya tattara bayanai na sirri.',
    yo: 'Ìfitónilétí UNICEF AI v3.0: Ìwọ ń bá AI SabiSTEM sọ̀rọ̀ láìsí íńtánẹ́ẹ̀tì. Kì í ṣe olùkọ́ ènìyàn, ó sì ń dáàbò bo ìpamọ́ rẹ.',
    ig: 'Ọkwa UNICEF AI v3.0: Ị na-akparịta ụka na AI nke SabiSTEM na-adịghị mkpa ịntanetị. Ọ bụghị onye nkuzi mmadụ, ọ naghịkwa anakọta ozi nzuzo gị.',
    pcm: 'UNICEF AI v3.0 Notice: Na SabiSTEM offline AI teacher you dey talk with—no be human being, and e no dey carry your personal info go internet.',
  },
};
