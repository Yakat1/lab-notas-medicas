import {
  ClinicalChip,
  DraftData,
  EMPTY_PATIENT,
  SavedNote,
} from '../types/clinical';
import { DEFAULT_CHIPS } from '../data/defaultChips';

const CHIPS_KEY = 'notamed_chips_v1';
const DRAFT_KEY = 'notamed_draft_v1';
const HISTORY_KEY = 'notamed_history_v1';
const MAX_HISTORY = 30;

export function loadChips(): ClinicalChip[] {
  try {
    const raw = localStorage.getItem(CHIPS_KEY);
    if (!raw) return DEFAULT_CHIPS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CHIPS;
    return parsed;
  } catch {
    return DEFAULT_CHIPS;
  }
}

export function saveChips(chips: ClinicalChip[]): void {
  try {
    localStorage.setItem(CHIPS_KEY, JSON.stringify(chips));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDraft(): DraftData {
  const fallback: DraftData = {
    patient: EMPTY_PATIENT,
    chipSelections: {},
    bodyFindings: {},
    format: 'narrativa',
    manualText: null,
  };
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      patient: {
        ...EMPTY_PATIENT,
        ...(parsed.patient || {}),
        vitals: {
          ...EMPTY_PATIENT.vitals,
          ...(parsed.patient?.vitals || {}),
        },
      },
      chipSelections: parsed.chipSelections || {},
      bodyFindings: parsed.bodyFindings || {},
      format: parsed.format === 'estructurada' ? 'estructurada' : 'narrativa',
      manualText: typeof parsed.manualText === 'string' ? parsed.manualText : null,
    };
  } catch {
    return fallback;
  }
}

export function saveDraft(draft: DraftData): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadHistory(): SavedNote[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(notes: SavedNote[]): void {
  try {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify(notes.slice(0, MAX_HISTORY))
    );
  } catch {
    // Ignore storage quota errors
  }
}
