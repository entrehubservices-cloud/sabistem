import {
  GeopoliticalZone,
  MinorityPackId,
  RegionalLanguageCode,
} from '../types/curriculum';

export interface ZoneDefinition {
  id: GeopoliticalZone;
  label: string;
  defaultLocalLanguage: RegionalLanguageCode;
  suggestedMinorityPacks: MinorityPackId[];
  states: string[];
}

export const NIGERIA_ZONES: ZoneDefinition[] = [
  {
    id: 'north-west',
    label: 'North-West',
    defaultLocalLanguage: 'ha',
    suggestedMinorityPacks: ['fulfulde'],
    states: ['Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Sokoto', 'Zamfara'],
  },
  {
    id: 'north-east',
    label: 'North-East',
    defaultLocalLanguage: 'ha',
    suggestedMinorityPacks: ['fulfulde', 'kanuri'],
    states: ['Adamawa', 'Bauchi', 'Borno', 'Gombe', 'Taraba', 'Yobe'],
  },
  {
    id: 'north-central',
    label: 'North-Central',
    defaultLocalLanguage: 'ha',
    suggestedMinorityPacks: ['tiv', 'fulfulde'],
    states: ['Benue', 'FCT Abuja', 'Kogi', 'Kwara', 'Nasarawa', 'Niger', 'Plateau'],
  },
  {
    id: 'south-west',
    label: 'South-West',
    defaultLocalLanguage: 'yo',
    suggestedMinorityPacks: ['edo'],
    states: ['Ekiti', 'Lagos', 'Ogun', 'Ondo', 'Osun', 'Oyo'],
  },
  {
    id: 'south-east',
    label: 'South-East',
    defaultLocalLanguage: 'ig',
    suggestedMinorityPacks: [],
    states: ['Abia', 'Anambra', 'Ebonyi', 'Enugu', 'Imo'],
  },
  {
    id: 'south-south',
    label: 'South-South',
    defaultLocalLanguage: 'pcm',
    suggestedMinorityPacks: ['urhobo', 'ibibio', 'edo'],
    states: ['Akwa Ibom', 'Bayelsa', 'Cross River', 'Delta', 'Edo', 'Rivers'],
  },
];

export interface StateRegistryEntry {
  state: string;
  zone: GeopoliticalZone;
  zoneLabel: string;
  defaultLang: RegionalLanguageCode;
  suggestedMinorityPacks: MinorityPackId[];
}

const STATE_LANGUAGE_OVERRIDES: Record<string, RegionalLanguageCode> = {
  Kwara: 'yo',
  Benue: 'pcm',
};

const STATE_MINORITY_OVERRIDES: Record<string, MinorityPackId[]> = {
  Delta: ['urhobo'],
  'Akwa Ibom': ['ibibio'],
  'Cross River': ['ibibio'],
  Edo: ['edo'],
  Borno: ['kanuri'],
  Yobe: ['kanuri'],
  Benue: ['tiv'],
  Adamawa: ['fulfulde'],
  Sokoto: ['fulfulde'],
};

export const NIGERIA_STATES: StateRegistryEntry[] = NIGERIA_ZONES.flatMap(
  (z) =>
    z.states.map((state) => ({
      state,
      zone: z.id,
      zoneLabel: z.label,
      defaultLang: STATE_LANGUAGE_OVERRIDES[state] ?? z.defaultLocalLanguage,
      suggestedMinorityPacks:
        STATE_MINORITY_OVERRIDES[state] ?? z.suggestedMinorityPacks,
    }))
);

export function getStateInfo(stateName: string): StateRegistryEntry {
  return (
    NIGERIA_STATES.find(
      (s) => s.state.toLowerCase() === stateName.trim().toLowerCase()
    ) ?? NIGERIA_STATES.find((s) => s.state === 'Kano')!
  );
}

export function getDefaultLanguageForState(
  stateName: string
): RegionalLanguageCode {
  return getStateInfo(stateName).defaultLang;
}

export function getZoneDefinition(zone: GeopoliticalZone): ZoneDefinition {
  return NIGERIA_ZONES.find((z) => z.id === zone) ?? NIGERIA_ZONES[0];
}
