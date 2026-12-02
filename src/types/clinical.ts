export type Sex = 'femenino' | 'masculino' | '';
export type AgeUnit = 'años' | 'meses' | 'días';

export interface VitalsInfo {
  ta: string;
  fc: string;
  fr: string;
  temp: string;
  satO2: string;
  glucosa: string;
}

export interface PatientInfo {
  name: string;
  age: string;
  ageUnit: AgeUnit;
  sex: Sex;
  admission: string;
  chiefComplaint: string;
  identifier: string;
  vitals: VitalsInfo;
}

export type ChipCategory =
  | 'soporte'
  | 'estado'
  | 'antecedentes'
  | 'sintomas'
  | 'plan';

export type ChipState = 'neutral' | 'positive' | 'negative';

export interface ClinicalChip {
  id: string;
  label: string;
  category: ChipCategory;
  posText: string;
  negText: string;
  detailPlaceholder?: string;
  detailPresets?: string[];
  isCustom?: boolean;
}

export interface ChipSelection {
  state: ChipState;
  detail?: string;
}

export type BodyView = 'anterior' | 'posterior';

export interface BodyRegionDef {
  id: string;
  name: string;
  view: BodyView;
  path: string;
  labelX: number;
  labelY: number;
  subzones?: string[];
  extraFindings?: string[];
}

export interface BodyFinding {
  regionId: string;
  regionName: string;
  view: BodyView;
  tags: string[];
  isNormal?: boolean;
  severity?: '' | 'leve' | 'moderado' | 'severo';
  subzone?: string;
  note: string;
}

export type NoteFormat = 'narrativa' | 'estructurada';

export interface DraftData {
  patient: PatientInfo;
  chipSelections: Record<string, ChipSelection>;
  bodyFindings: Record<string, BodyFinding>;
  diagnosticImpression: string;
  format: NoteFormat;
  manualText: string | null;
}

export interface SavedNote {
  id: string;
  createdAt: string;
  title: string;
  text: string;
  patient: PatientInfo;
  chipSelections: Record<string, ChipSelection>;
  bodyFindings: Record<string, BodyFinding>;
  diagnosticImpression: string;
  format: NoteFormat;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  chips: ClinicalChip[];
  history: SavedNote[];
  draft?: DraftData;
}

export interface StorageStatusInfo {
  persisted: boolean;
  storageAvailable: boolean;
  indexedDbAvailable: boolean;
}

export const EMPTY_PATIENT: PatientInfo = {
  name: '',
  age: '',
  ageUnit: 'años',
  sex: '',
  admission: '',
  chiefComplaint: '',
  identifier: '',
  vitals: {
    ta: '',
    fc: '',
    fr: '',
    temp: '',
    satO2: '',
    glucosa: '',
  },
};
