import {
  CustomMinorityTerm,
  GeopoliticalZone,
  MinorityPackId,
} from '../types/curriculum';

export interface MinorityLanguagePack {
  id: Exclude<MinorityPackId, 'none'>;
  name: string;
  zones: GeopoliticalZone[];
  primaryStates: string;
  license: 'CC-BY-4.0';
  terms: Record<string, { term: string; phonetic: string }>;
}

export const COMMUNITY_MINORITY_PACKS: MinorityLanguagePack[] = [
  {
    id: 'urhobo',
    name: 'Urhobo',
    zones: ['south-south'],
    primaryStates: 'Delta State',
    license: 'CC-BY-4.0',
    terms: {
      water: { term: 'Ame', phonetic: 'ah-meh' },
      'solar-energy': { term: 'Ogaga rẹ Ọnre', phonetic: 'oh-ga-ga reh ohn-reh' },
      'plant-root-leaf': { term: 'Urhe, Owọ rẹ Urhe, Obe', phonetic: 'oo-reh, oh-woh' },
      soil: { term: 'Otọ', phonetic: 'oh-toh' },
      number: { term: 'Ukeri', phonetic: 'oo-keh-ree' },
      energy: { term: 'Ogaga', phonetic: 'oh-ga-ga' },
      'living-thing': { term: 'Emu rọ fuẹn', phonetic: 'eh-moo roh fwen' },
      robot: { term: 'Imashini rọ wian', phonetic: 'ee-ma-shee-nee' },
    },
  },
  {
    id: 'ibibio',
    name: 'Ibibio / Efik',
    zones: ['south-south'],
    primaryStates: 'Akwa Ibom & Cross River',
    license: 'CC-BY-4.0',
    terms: {
      water: { term: 'Mmọọñ', phonetic: 'm-morn' },
      'solar-energy': { term: 'Odudu Utin', phonetic: 'oh-du-du oo-teen' },
      'plant-root-leaf': { term: 'Eto, Oruk, Ikọn', phonetic: 'eh-toh, oh-rook, ee-kohn' },
      soil: { term: 'Isọn', phonetic: 'ee-sohn' },
      number: { term: 'Ibat', phonetic: 'ee-bat' },
      energy: { term: 'Odudu', phonetic: 'oh-du-du' },
      'living-thing': { term: 'Nkpọ emi odude uwem', phonetic: 'n-kpoh oo-wem' },
      robot: { term: 'Ukpọhọde Ufọkutom', phonetic: 'ook-poh-hoh-deh' },
    },
  },
  {
    id: 'edo',
    name: 'Edo (Bini)',
    zones: ['south-south', 'south-west'],
    primaryStates: 'Edo State',
    license: 'CC-BY-4.0',
    terms: {
      water: { term: 'Amen', phonetic: 'ah-men' },
      'solar-energy': { term: 'Ẹtin Ọvẹn', phonetic: 'eh-teen oh-ven' },
      'plant-root-leaf': { term: 'Erhan, Egbo, Ebe', phonetic: 'eh-ran, eg-bo, eh-beh' },
      soil: { term: 'Otọ', phonetic: 'oh-toh' },
      number: { term: 'Ikpen', phonetic: 'ee-kpen' },
      energy: { term: 'Ẹtin', phonetic: 'eh-teen' },
      'living-thing': { term: 'Emwi nọ rre arọ', phonetic: 'em-wee roh ah-roh' },
      robot: { term: 'Ẹma nọ ruẹ emwi', phonetic: 'eh-ma noh roo-eh' },
    },
  },
  {
    id: 'fulfulde',
    name: 'Fulfulde',
    zones: ['north-west', 'north-east', 'north-central'],
    primaryStates: 'Adamawa, Sokoto, Kano, Gombe',
    license: 'CC-BY-4.0',
    terms: {
      water: { term: 'Ndiyam', phonetic: 'n-dee-yam' },
      'solar-energy': { term: 'Semmbe Naange', phonetic: 'sem-beh naan-geh' },
      'plant-root-leaf': { term: 'Lekki, Dadol, Haako', phonetic: 'lek-kee, da-dol, haa-ko' },
      soil: { term: 'Lesdi', phonetic: 'les-dee' },
      number: { term: 'Limre', phonetic: 'leem-reh' },
      energy: { term: 'Semmbe', phonetic: 'sem-beh' },
      'living-thing': { term: 'Ko woodi yonki', phonetic: 'ko woo-dee yon-kee' },
      robot: { term: 'Kuutinirɗum Robot', phonetic: 'koo-tee-neer-dum' },
    },
  },
  {
    id: 'kanuri',
    name: 'Kanuri',
    zones: ['north-east'],
    primaryStates: 'Borno & Yobe',
    license: 'CC-BY-4.0',
    terms: {
      water: { term: 'Nji', phonetic: 'n-jee' },
      'solar-energy': { term: 'Duno Kəngalbe', phonetic: 'du-no ken-gal-beh' },
      'plant-root-leaf': { term: 'Kəska, Kəre, Kalwa', phonetic: 'kes-ka, ke-reh' },
      soil: { term: 'Katti', phonetic: 'kat-tee' },
      number: { term: 'Isawu', phonetic: 'ee-sa-wu' },
      energy: { term: 'Duno', phonetic: 'du-no' },
      'living-thing': { term: 'Awo ro’a', phonetic: 'a-wo ro-a' },
      robot: { term: 'Mashi Robot', phonetic: 'ma-shee ro-bot' },
    },
  },
  {
    id: 'tiv',
    name: 'Tiv',
    zones: ['north-central'],
    primaryStates: 'Benue State',
    license: 'CC-BY-4.0',
    terms: {
      water: { term: 'Mngerem', phonetic: 'm-ngeh-rem' },
      'solar-energy': { term: 'Agee a Iyange', phonetic: 'a-geh a ee-yan-geh' },
      'plant-root-leaf': { term: 'Kon, Imise, Ikya', phonetic: 'kon, ee-mee-seh' },
      soil: { term: 'Inya', phonetic: 'een-ya' },
      number: { term: 'Iyer', phonetic: 'ee-yer' },
      energy: { term: 'Agee', phonetic: 'a-geh' },
      'living-thing': { term: 'Kwagh u uma', phonetic: 'kwagh oo oo-ma' },
      robot: { term: 'Injini i Robot', phonetic: 'een-jee-nee ro-bot' },
    },
  },
];

export const MINORITY_PACK_BY_ID: Record<
  Exclude<MinorityPackId, 'none'>,
  MinorityLanguagePack
> = Object.fromEntries(COMMUNITY_MINORITY_PACKS.map((p) => [p.id, p])) as Record<
  Exclude<MinorityPackId, 'none'>,
  MinorityLanguagePack
>;

export function getMinorityTerm(
  packId: MinorityPackId | undefined,
  lexiconId: string,
  customTerms: CustomMinorityTerm[] = []
): { term: string; phonetic: string; packName: string } | null {
  if (!packId || packId === 'none') return null;
  const pack = MINORITY_PACK_BY_ID[packId];
  if (!pack) return null;

  const customMatch = customTerms.find(
    (c) => c.packId === packId && c.lexiconId === lexiconId
  );
  if (customMatch) {
    return {
      term: customMatch.localTerm,
      phonetic: customMatch.phonetic || '',
      packName: pack.name,
    };
  }

  const builtIn = pack.terms[lexiconId];
  if (!builtIn) return null;
  return {
    term: builtIn.term,
    phonetic: builtIn.phonetic,
    packName: pack.name,
  };
}
