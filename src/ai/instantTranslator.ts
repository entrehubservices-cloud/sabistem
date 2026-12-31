import { LANGUAGES, normalizeDiacritics, pickText } from '../data/languages';
import { getMinorityTerm, MINORITY_PACK_BY_ID } from '../data/minorityLanguagePacks';
import { ALL_LESSONS } from '../data/nerdcCurriculum';
import { STEM_LEXICON } from '../data/stemLexicon';
import {
  CustomMinorityTerm,
  LanguageCode,
  LocalizedText,
  MinorityPackId,
} from '../types/curriculum';

export interface MatchedTermBridge {
  source: string;
  target: string;
  englishBridge: string;
  minorityTerm?: string;
  minorityLanguageName?: string;
}

export interface InstantTranslationResult {
  translatedText: string;
  matchedTerms: MatchedTermBridge[];
  method: 'sentence-match' | 'phrase-composed' | 'curated-stem-bridge';
  coverageRatio: number;
}

export interface InstantTranslateOptions {
  minorityPackId?: MinorityPackId;
  customMinorityTerms?: CustomMinorityTerm[];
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
  {
    en: 'Ten ones make one bundle of ten in place value.',
    ha: 'Ɗaya guda goma suna yin dami ɗaya na goma a ƙimar lamba.',
    yo: 'Ẹyọ mẹ́wàá jẹ́ ìdì mẹ́wàá kan nínú ipò òǹkà.',
    ig: 'Otu iri na-eme otu ụyọkọ iri n’ọnọdụ ọnụọgụ.',
    pcm: 'Ten single ones dey make one bundle of ten for place value.',
  },
  {
    en: 'Living things grow, breathe, reproduce, and need clean water and food.',
    ha: 'Abubuwa masu rai suna girma, suna numfashi, suna haihuwa, kuma suna buƙatar ruwa mai tsafta da abinci.',
    yo: 'Ohun alààyè ń dàgbà, wọ́n ń mí, wọ́n ń bímọ, wọ́n sì nílò omi mímọ́ àti oúnjẹ.',
    ig: 'Ihe dị ndụ na-eto, na-eku ume, na-amụba, ma chọọ mmiri dị ọcha na nri.',
    pcm: 'Living things dey grow, breathe, born pikin, and dem need clean wota and food.',
  },
  {
    en: 'Change equals the money paid minus the cost of the items.',
    ha: 'Canji ya yi daidai da kuɗin da aka biya a cire kuɗin kayan da aka saya.',
    yo: 'Ṣéńjì dọ́gba pẹ̀lú owó tí a san yọ kúrò nínú iye owó ọjà.',
    ig: 'Ego fọdụrụ hà ka ego a kwụrụ wepụ ọnụahịa ihe a zụrụ.',
    pcm: 'Change na di money wey you pay minus di price of wetin you buy.',
  },
  {
    en: 'Evaporation happens when sun heat turns liquid water into water vapour.',
    ha: 'Evaporation yana faruwa idan zafin rana ya mayar da ruwa zuwa tururin ruwa.',
    yo: 'Ìfàfẹ́fẹ́ omi ń ṣẹlẹ̀ nígbà tí ooru oòrùn bá yí omi di èéfín omi.',
    ig: 'Evaporation na-eme mgbe okpomọkụ anyanwụ gbanwere mmiri ka ọ bụrụ uzuoku mmiri.',
    pcm: 'Evaporation dey happen when sun heat turn liquid wota to wota vapour.',
  },
  {
    en: 'Condensation forms clouds in the sky before rain falls back to the soil.',
    ha: 'Condensation yana samar da girgije a sama kafin ruwan sama ya sauka kan ƙasa.',
    yo: 'Ìdìpọ̀ èéfín ń dá àwọsánmà sílẹ̀ kí òjò tó rọ̀ padà sórí ilẹ̀.',
    ig: 'Condensation na-emepụta ígwé ojii n’eluigwe tupu mmiri ozuzo ezoo n’ala.',
    pcm: 'Condensation dey form cloud for sky before rain fall come back for ground.',
  },
  {
    en: 'Solid particles stay packed closely, liquid particles flow, and gas particles move freely.',
    ha: 'Ƙwayoyin daskararre suna matse wuri ɗaya, ruwa yana gudana, iska kuma tana yawo.',
    yo: 'Àwọn èròjà líle máa ń sún mọ́ra, olómi ń ṣàn, afẹ́fẹ́ sì ń rìn fàlàlà.',
    ig: 'Ụmụ irighiri ihe siri ike na-ejikọta ọnụ, mmiri na-asọ, ikuku na-agagharị n’efu.',
    pcm: 'Solid particles dey gum tight, liquid dey flow, and gas breeze dey waka free.',
  },
  {
    en: 'Volume equals length multiplied by width multiplied by height.',
    ha: 'Girman ciki (volume) ya yi daidai da tsayi sau faɗi sau tsawo.',
    yo: 'Ìwọ̀n ààyè (volume) dọ́gba pẹ̀lú gígùn ìlọ́po fífẹ̀ ìlọ́po gíga.',
    ig: 'Olu (volume) hà ka ogologo mụbaa obosara mụbaa ịdị elu.',
    pcm: 'Volume equal length times width times height.',
  },
  {
    en: 'The central processing unit is the brain of the computer.',
    ha: 'Na’urar sarrafa bayanai (CPU) ita ce ƙwaƙwalwar kwamfuta.',
    yo: 'Ẹ̀yà ìṣiṣẹ́ ààrin (CPU) ni ọpọlọ kọ̀mpútà.',
    ig: 'Ngalaba nhazi etiti (CPU) bụ ụbụrụ kọmputa.',
    pcm: 'CPU na di main brain inside computer.',
  },
  {
    en: 'An AND logic gate outputs one only when both inputs are one.',
    ha: 'Ƙofar tunani ta AND tana fitar da 1 ne kawai idan dukkan mashigai biyu sun zama 1.',
    yo: 'Ẹnu-ọ̀nà AND máa ń mú 1 jáde nìkan nígbà tí àwọn ìtẹ̀wọlé méjèèjì bá jẹ́ 1.',
    ig: 'Ọnụ ụzọ AND na-ewepụta 1 naanị mgbe ntinye abụọ ahụ bụ 1.',
    pcm: 'AND logic gate go only give 1 when di two inputs dem be 1.',
  },
  {
    en: 'Plant cells have a cell wall and chloroplasts for photosynthesis.',
    ha: 'Ƙwayar halittar shuka tana da bangon cell da chloroplast don haɗa abinci da hasken rana.',
    yo: 'Sẹ́ẹ̀lì ohun ọ̀gbìn ní ogiri sẹ́ẹ̀lì àti chloroplast fún photosynthesis.',
    ig: 'Selụ osisi nwere mgbidi selụ na chloroplast maka photosynthesis.',
    pcm: 'Plant cell get strong cell wall and green chloroplast to take sunlight make food.',
  },
  {
    en: 'The mean average equals the sum of all values divided by the count of values.',
    ha: 'Matsakaicin lissafi (mean) ya yi daidai da jimlar dukkan lambobi a raba da adadinsu.',
    yo: 'Ìwọ̀n àárín (mean) dọ́gba pẹ̀lú àpapọ̀ gbogbo òǹkà pín sí iye wọn.',
    ig: 'Nkezi (mean) hà ka ngụkọta ọnụọgụ niile kewaa site n’ọnụọgụ ha.',
    pcm: 'Mean average na total of all di numbers divide by how many numbers dey.',
  },
  {
    en: 'Never share your home address, phone number, or password with any online or AI tool.',
    ha: 'Kada ka taɓa ba da adireshin gidanka, lambar waya, ko kalmar sirri ga kowace manhaja ko AI.',
    yo: 'Má ṣe fi àdírẹ́sì ilé rẹ, nọ́mbà fóònù, tàbí ọ̀rọ̀ aṣínà hàn fún AI tàbí ẹnikẹ́ni lórí íńtánẹ́ẹ̀tì.',
    ig: 'ọ dịghị mgbe ị ga-enye adreesị ụlọ gị, nọmba ekwentị, ma ọ bụ paswọọdụ gị na ngwa AI ọ bụla.',
    pcm: 'No ever share your house address, phone number, or password give any AI or internet site.',
  },
];

// Curated classroom grammar, question templates, verbs, units & connectors
const EXTRA_PHRASEBOOK: Array<LocalizedText> = [
  { en: 'what is', ha: 'menene', yo: 'kí ni', ig: 'gịnị bụ', pcm: 'wetin be' },
  { en: 'how does', ha: 'ta yaya', yo: 'báwo ni', ig: 'kedu ka', pcm: 'how' },
  { en: 'why does', ha: 'me ya sa', yo: 'kí ló dé tí', ig: 'gịnị mere', pcm: 'why' },
  { en: 'solar panel', ha: 'fanal na rana', yo: 'pánẹ́lì oòrùn', ig: 'panelụ anyanwụ', pcm: 'solar panel' },
  { en: 'solar panels', ha: 'fanalolin rana', yo: 'àwọn pánẹ́lì oòrùn', ig: 'panelụ anyanwụ', pcm: 'solar panels' },
  { en: 'clean water', ha: 'ruwa mai tsafta', yo: 'omi mímọ́', ig: 'mmiri dị ọcha', pcm: 'clean wota' },
  { en: 'electrical energy', ha: 'makamashin lantarki', yo: 'agbára mànàmáná', ig: 'ike ọkụ eletrik', pcm: 'electric pawa' },
  { en: 'electric current', ha: 'gudanan wutar lantarki', yo: 'ìṣàn iná mànàmáná', ig: 'ọsọ ọkụ eletrik', pcm: 'electric current' },
  { en: 'right-angled triangle', ha: 'alwatika mai kusurwar daidai', yo: 'onígun mẹ́ta gígùn', ig: 'akụkụ atọ ziri ezi', pcm: 'right-angle triangle' },
  { en: 'living things', ha: 'abubuwa masu rai', yo: 'ohun alààyè', ig: 'ihe dị ndụ', pcm: 'living things' },
  { en: 'non-living things', ha: 'abubuwa marasa rai', yo: 'ohun àìlẹ́mìí', ig: 'ihe na-adịghị ndụ', pcm: 'things wey no get life' },
  { en: 'water vapour', ha: 'tururin ruwa', yo: 'èéfín omi', ig: 'uzuoku mmiri', pcm: 'wota vapour' },
  { en: 'sunlight', ha: 'hasken rana', yo: 'ìmọ́lẹ̀ oòrùn', ig: 'ìhè anyanwụ', pcm: 'sunlight' },
  { en: 'sun', ha: 'rana', yo: 'oòrùn', ig: 'anyanwụ', pcm: 'sun' },
  { en: 'light', ha: 'haske', yo: 'ìmọ́lẹ̀', ig: 'ìhè', pcm: 'light' },
  { en: 'heat', ha: 'zafi', yo: 'ooru', ig: 'okpomọkụ', pcm: 'heat' },
  { en: 'temperature', ha: 'zafin jiki / yanayi', yo: 'ìwọ̀n ooru', ig: 'ọ̀tụ̀tụ̀ okpomọkụ', pcm: 'temperature' },
  { en: 'clean', ha: 'mai tsafta', yo: 'mímọ́', ig: 'dị ọcha', pcm: 'clean' },
  { en: 'learning', ha: 'koyo / karatu', yo: 'kíkàwé', ig: 'mmụta', pcm: 'book learning' },
  { en: 'science', ha: 'kimiyya', yo: 'sáyẹ́ǹsì', ig: 'sayensị', pcm: 'science' },
  { en: 'mathematics', ha: 'lissafi', yo: 'ìṣirò', ig: 'mgbakọ', pcm: 'maths' },
  { en: 'technology', ha: 'fasaha', yo: 'ìmọ̀-ẹ̀rọ', ig: 'ụzụ / teknụzụ', pcm: 'technology' },
  { en: 'school', ha: 'makaranta', yo: 'ilé-ìwé', ig: 'ụlọ akwụkwọ', pcm: 'school' },
  { en: 'classroom', ha: 'aji', yo: 'yàrá ìkẹ́kọ̀ọ́', ig: 'ọnụ ụlọ akwụkwọ', pcm: 'classroom' },
  { en: 'student', ha: 'ɗalibi', yo: 'akẹ́kọ̀ọ́', ig: 'nwa akwụkwọ', pcm: 'student' },
  { en: 'students', ha: 'ɗalibai', yo: 'àwọn akẹ́kọ̀ọ́', ig: 'ụmụ akwụkwọ', pcm: 'students' },
  { en: 'teacher', ha: 'malami', yo: 'olùkọ́', ig: 'onye nkuzi', pcm: 'ticha' },
  { en: 'battery', ha: 'baturi', yo: 'bátìrì', ig: 'batrị', pcm: 'battery' },
  { en: 'switch', ha: 'makunni', yo: 'ìyípadà', ig: 'mgba ọkụ', pcm: 'switch' },
  { en: 'bulb', ha: 'fitila', yo: 'gílóòbù', ig: 'bọọbụ', pcm: 'bulb' },
  { en: 'wire', ha: 'waya', yo: 'wáyà', ig: 'waya', pcm: 'wire' },
  { en: 'motor', ha: 'injin motsi', yo: 'mọ́tò', ig: 'mọto', pcm: 'motor' },
  { en: 'motors', ha: 'motoci', yo: 'àwọn mọ́tò', ig: 'mọto', pcm: 'motors' },
  { en: 'sensors', ha: 'na’urorin ji', yo: 'àwọn sẹ́ńsọ̀', ig: 'sensọ', pcm: 'sensors' },
  { en: 'obstacle', ha: 'cikas', yo: 'ìdènà', ig: 'ihe mgbochi', pcm: 'block / stone' },
  { en: 'obstacles', ha: 'cikas', yo: 'àwọn ìdènà', ig: 'ihe mgbochi', pcm: 'stones' },
  { en: 'farm', ha: 'gona', yo: 'oko', ig: 'ubi', pcm: 'farm' },
  { en: 'soil', ha: 'ƙasa', yo: 'ilẹ̀', ig: 'ala', pcm: 'ground / soil' },
  { en: 'roots', ha: 'saiwa', yo: 'gbòǹgbò', ig: 'mgbọrọgwụ', pcm: 'root' },
  { en: 'leaf', ha: 'ganye', yo: 'ewé', ig: 'akwụkwọ ndụ', pcm: 'green leaf' },
  { en: 'leaves', ha: 'ganyaye', yo: 'àwọn ewé', ig: 'akwụkwọ ndụ', pcm: 'green leaves' },
  { en: 'crops', ha: 'shuke-shuke', yo: 'ohun ọ̀gbìn', ig: 'ihe ubi', pcm: 'farm crops' },
  { en: 'maize', ha: 'masara', yo: 'àgbàdo', ig: 'ọka', pcm: 'corn' },
  { en: 'rain', ha: 'ruwan sama', yo: 'òjò', ig: 'mmiri ozuzo', pcm: 'rain' },
  { en: 'cloud', ha: 'girgije', yo: 'àwọsánmà', ig: 'ígwé ojii', pcm: 'cloud' },
  { en: 'steam', ha: 'tururi', yo: 'èéfín omi', ig: 'uzuoku', pcm: 'hot steam' },
  { en: 'ice', ha: 'ƙanƙara', yo: 'yìnyín', ig: 'mmiri kpụkọrọ akpụkọ', pcm: 'ice block' },
  { en: 'air', ha: 'iska', yo: 'afẹ́fẹ́', ig: 'ikuku', pcm: 'breeze' },
  { en: 'power', ha: 'ƙarfin wuta', yo: 'agbára iná', ig: 'ike ọkụ', pcm: 'pawa' },
  { en: 'number', ha: 'lamba', yo: 'òǹkà', ig: 'ọnụọgụ', pcm: 'nomba' },
  { en: 'numbers', ha: 'lambobi', yo: 'àwọn òǹkà', ig: 'ọnụọgụ', pcm: 'nombas' },
  { en: 'length', ha: 'tsayi', yo: 'gígùn', ig: 'ogologo', pcm: 'length' },
  { en: 'width', ha: 'faɗi', yo: 'fífẹ̀', ig: 'obosara', pcm: 'width' },
  { en: 'height', ha: 'tsawo', yo: 'gíga', ig: 'ịdị elu', pcm: 'height' },
  { en: 'equals', ha: 'ya yi daidai da', yo: 'dọ́gba pẹ̀lú', ig: 'hà ka', pcm: 'equal' },
  { en: 'plus', ha: 'a haɗa da', yo: 'àfikún', ig: 'tinyere', pcm: 'plus' },
  { en: 'minus', ha: 'a cire', yo: 'àyọkúrò', ig: 'wepụ', pcm: 'minus' },
  { en: 'divided by', ha: 'a raba da', yo: 'pín sí', ig: 'kewaa site na', pcm: 'divide by' },
  { en: 'multiplied by', ha: 'sau', yo: 'ìlọ́po', ig: 'mụbaa', pcm: 'times' },
  { en: 'measure', ha: 'auna', yo: 'wọ̀n', ig: 'tụọ', pcm: 'measure' },
  { en: 'calculate', ha: 'lissafa', yo: 'ṣírò', ig: 'gụọ', pcm: 'calculate' },
  { en: 'convert', ha: 'mayar da', yo: 'yí padà', ig: 'gbanwee', pcm: 'turn am to' },
  { en: 'litres', ha: 'lita', yo: 'lítà', ig: 'lita', pcm: 'litres' },
  { en: 'metres', ha: 'mita', yo: 'mítà', ig: 'mita', pcm: 'metres' },
  { en: 'degrees', ha: 'digiri', yo: 'dìgírì', ig: 'ogo', pcm: 'degrees' },
  { en: 'percent', ha: 'kashi cikin ɗari', yo: 'ìpín ọgọ́rùn-ún', ig: 'pasentị', pcm: 'pasent' },
  { en: 'and', ha: 'da', yo: 'àti', ig: 'na', pcm: 'and' },
];

function cleanPrimaryTerm(raw: string): string {
  return raw.split('(')[0].split('/')[0].trim();
}

function escapeRegex(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSentenceCorpus(): LocalizedText[] {
  return [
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
}

function matchSingleSentence(
  sentence: string,
  sourceLang: LanguageCode,
  targetLang: LanguageCode,
  corpus: LocalizedText[]
): string | null {
  const normInput = normalizeDiacritics(sentence);
  if (!normInput) return null;

  for (const pair of corpus) {
    const srcText = pickText(pair, sourceLang);
    if (normalizeDiacritics(srcText) === normInput) {
      return pickText(pair, targetLang);
    }
  }

  const inputWords = new Set(
    normInput.split(/[^a-z0-9]+/).filter((w) => w.length >= 3)
  );
  if (inputWords.size >= 4) {
    let bestPair: LocalizedText | null = null;
    let bestOverlap = 0;
    for (const pair of corpus) {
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
      return pickText(bestPair, targetLang);
    }
  }
  return null;
}

/**
 * Deterministic 0-MB offline translator combining curated parallel NERDC STEM sentences,
 * the 5-language STEM lexicon (CC-BY-4.0), classroom phrasebook entries, and optional
 * Community Minority Language Pack concept lookups.
 */
export function translateStemOfflineInstant(
  inputText: string,
  sourceLang: LanguageCode,
  targetLang: LanguageCode,
  options?: InstantTranslateOptions
): InstantTranslationResult {
  const trimmed = inputText.trim();
  if (!trimmed) {
    return {
      translatedText: '',
      matchedTerms: [],
      method: 'curated-stem-bridge',
      coverageRatio: 0,
    };
  }
  if (sourceLang === targetLang) {
    return {
      translatedText: trimmed,
      matchedTerms: [],
      method: 'curated-stem-bridge',
      coverageRatio: 1,
    };
  }

  const corpus = buildSentenceCorpus();
  const matchedTerms = extractLexiconMatches(
    trimmed,
    sourceLang,
    targetLang,
    options
  );

  // 1. Exact or high-similarity sentence/multi-sentence match against verified NERDC corpus
  const singleMatch = matchSingleSentence(trimmed, sourceLang, targetLang, corpus);
  if (singleMatch) {
    return {
      translatedText: singleMatch,
      matchedTerms,
      method: 'sentence-match',
      coverageRatio: 1,
    };
  }

  const sentences = trimmed
    .split(/(?<=[.?!])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length > 1) {
    const mapped = sentences.map((s) =>
      matchSingleSentence(s, sourceLang, targetLang, corpus)
    );
    if (mapped.every((m): m is string => m !== null)) {
      return {
        translatedText: mapped.join(' '),
        matchedTerms,
        method: 'sentence-match',
        coverageRatio: 1,
      };
    }
  }

  // 2. Longest-match Unicode-safe phrase & concept bridge substitution
  const normalizedInput = normalizeDiacritics(trimmed);
  let bridgedOutput = trimmed;

  const dictionaryPool: Array<{
    src: string;
    tgt: string;
    en: string;
    lexiconId?: string;
  }> = [
    ...STEM_LEXICON.map((entry) => ({
      src: cleanPrimaryTerm(pickText(entry.terms, sourceLang)),
      tgt: cleanPrimaryTerm(pickText(entry.terms, targetLang)),
      en: entry.terms.en,
      lexiconId: entry.id,
    })),
    ...EXTRA_PHRASEBOOK.map((c) => ({
      src: cleanPrimaryTerm(pickText(c, sourceLang)),
      tgt: cleanPrimaryTerm(pickText(c, targetLang)),
      en: c.en,
    })),
  ].sort((a, b) => b.src.length - a.src.length);

  let replacedTokens = 0;
  for (const item of dictionaryPool) {
    const normSrc = normalizeDiacritics(item.src);
    if (normSrc.length < 2) continue;
    if (!normalizedInput.includes(normSrc)) continue;

    // Unicode-aware letter/digit boundaries so Hausa/Yorùbá/Igbo diacritics match accurately
    const exactUnicodeRegex = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegex(item.src)}(?![\\p{L}\\p{N}])`,
      'giu'
    );
    let matchedHere = false;
    if (exactUnicodeRegex.test(bridgedOutput)) {
      bridgedOutput = bridgedOutput.replace(exactUnicodeRegex, item.tgt);
      matchedHere = true;
    } else if (normSrc !== item.src.toLowerCase()) {
      // Diacritic-free keyboard input fallback (e.g. typing "omi mimo" for "omi mímọ́")
      const plainRegex = new RegExp(
        `(?<![\\p{L}\\p{N}])${escapeRegex(normSrc)}(?![\\p{L}\\p{N}])`,
        'giu'
      );
      if (plainRegex.test(bridgedOutput)) {
        bridgedOutput = bridgedOutput.replace(plainRegex, item.tgt);
        matchedHere = true;
      }
    }

    if (matchedHere) {
      replacedTokens += normSrc.split(/\s+/).length;
      if (!matchedTerms.some((m) => normalizeDiacritics(m.source) === normSrc)) {
        const minority =
          item.lexiconId && options?.minorityPackId
            ? getMinorityTerm(
                options.minorityPackId,
                item.lexiconId,
                options.customMinorityTerms ?? []
              )
            : undefined;
        matchedTerms.push({
          source: item.src,
          target: item.tgt,
          englishBridge: item.en,
          minorityTerm: minority?.term,
          minorityLanguageName:
            minority &&
            options?.minorityPackId &&
            options.minorityPackId !== 'none'
              ? MINORITY_PACK_BY_ID[options.minorityPackId]?.name
              : undefined,
        });
      }
    }
  }

  const totalInputTokens = Math.max(
    1,
    normalizedInput.split(/[^a-z0-9]+/).filter(Boolean).length
  );
  const coverageRatio = Math.min(1, Number((replacedTokens / totalInputTokens).toFixed(2)));

  if (matchedTerms.length === 0) {
    return {
      translatedText: `[${LANGUAGES[targetLang].name} Glossary Bridge] No exact curated phrase match found. Try a quick NERDC STEM sentence below or enter STEM terms (e.g., solar panel, robot, sensor, fraction, clean water, ruwa, makamashi, omi, mmiri).`,
      matchedTerms: [],
      method: 'curated-stem-bridge',
      coverageRatio: 0,
    };
  }

  return {
    translatedText: bridgedOutput,
    matchedTerms,
    method: coverageRatio >= 0.65 ? 'phrase-composed' : 'curated-stem-bridge',
    coverageRatio,
  };
}

function extractLexiconMatches(
  text: string,
  sourceLang: LanguageCode,
  targetLang: LanguageCode,
  options?: InstantTranslateOptions
): MatchedTermBridge[] {
  const norm = normalizeDiacritics(text);
  const matches: MatchedTermBridge[] = [];
  const minorityName =
    options?.minorityPackId && options.minorityPackId !== 'none'
      ? MINORITY_PACK_BY_ID[options.minorityPackId]?.name
      : undefined;

  for (const entry of STEM_LEXICON) {
    const srcTerm = cleanPrimaryTerm(pickText(entry.terms, sourceLang));
    const normSrc = normalizeDiacritics(srcTerm);
    if (normSrc.length >= 3 && norm.includes(normSrc)) {
      const minority = getMinorityTerm(
        options?.minorityPackId,
        entry.id,
        options?.customMinorityTerms ?? []
      );
      matches.push({
        source: srcTerm,
        target: cleanPrimaryTerm(pickText(entry.terms, targetLang)),
        englishBridge: entry.terms.en,
        minorityTerm: minority?.term,
        minorityLanguageName: minority ? minorityName : undefined,
      });
    }
  }
  return matches;
}
