export type CardInputMode = 'pdf' | 'image'

export interface CardTypeConfig {
  id: string
  name: string
  shortLabel: string
  category: string
  quickPill?: boolean
  mostUsed?: boolean
  inputMode: CardInputMode
  passwordPlaceholder: string
  supportsGhost: boolean
  isManualForm?: boolean
}

export const CARD_TYPE_CONFIGS: CardTypeConfig[] = [
  {
    id: 'aadhaar',
    name: 'Aadhaar Card',
    shortLabel: 'Aadhaar',
    category: 'Identity',
    quickPill: true,
    mostUsed: true,
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (e.g. ADAR1998)',
    supportsGhost: true,
  },
  {
    id: 'pan',
    name: 'PAN Card',
    shortLabel: 'PAN',
    category: 'Tax & Finance',
    quickPill: true,
    mostUsed: true,
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (DDMMYYYY)',
    supportsGhost: false,
  },
  {
    id: 'dl',
    name: 'Driving License',
    shortLabel: 'DL',
    category: 'Transport',
    quickPill: true,
    mostUsed: true,
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: true,
  },
  {
    id: 'abha',
    name: 'ABHA Card',
    shortLabel: 'ABHA',
    category: 'Health',
    mostUsed: true,
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: true,
  },
  {
    id: 'voter',
    name: 'Voter ID (EPIC)',
    shortLabel: 'Voter ID',
    category: 'Identity',
    mostUsed: true,
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: true,
  },
  {
    id: 'ayushman',
    name: 'Ayushman Bharat (PM-JAY)',
    shortLabel: 'Ayushman',
    category: 'Health',
    mostUsed: true,
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: true,
  },
  {
    id: 'eshram',
    name: 'e-Shram Card',
    shortLabel: 'E-Shram',
    category: 'Welfare',
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: true,
  },
  {
    id: 'ration',
    name: 'Ration Card',
    shortLabel: 'Ration Card',
    category: 'Welfare',
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: false,
  },
  {
    id: 'rcbook',
    name: 'Vehicle RC Book',
    shortLabel: 'RC Book',
    category: 'Transport',
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: false,
  },
  {
    id: 'jan_aadhaar',
    name: 'Jan Aadhaar Card',
    shortLabel: 'Jan Aadhaar',
    category: 'Identity',
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: true,
  },
  {
    id: 'labour',
    name: 'Labour / Shramik Card',
    shortLabel: 'Labour Card',
    category: 'Welfare',
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: false,
  },
  {
    id: 'uan',
    name: 'UAN / EPFO Card',
    shortLabel: 'UAN Card',
    category: 'Employment',
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: false,
  },
  {
    id: 'apaar',
    name: 'APAAR / ABC ID Card',
    shortLabel: 'APAAR ID',
    category: 'Education',
    inputMode: 'pdf',
    passwordPlaceholder: 'PDF Password (if protected)',
    supportsGhost: true,
  },
  {
    id: 'image_pvc',
    name: 'Front/Back Image Print',
    shortLabel: 'Image Mode',
    category: 'Custom',
    inputMode: 'image',
    passwordPlaceholder: '',
    supportsGhost: false,
  },
  {
    id: 'manual',
    name: 'Manual Card Maker',
    shortLabel: 'Manual Maker',
    category: 'Custom',
    mostUsed: true,
    inputMode: 'image',
    passwordPlaceholder: '',
    supportsGhost: true,
    isManualForm: true,
  },
]

export function getCardConfigById(id: string): CardTypeConfig {
  return CARD_TYPE_CONFIGS.find((c) => c.id === id) || CARD_TYPE_CONFIGS[0]
}
