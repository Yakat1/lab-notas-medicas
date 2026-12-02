import {
  BackupPayload,
  ClinicalChip,
  DraftData,
  EMPTY_PATIENT,
  SavedNote,
  StorageStatusInfo,
} from '../types/clinical';
import { DEFAULT_CHIPS } from '../data/defaultChips';

const CHIPS_KEY = 'notamed_chips_v1';
const DRAFT_KEY = 'notamed_draft_v1';
const HISTORY_KEY = 'notamed_history_v1';
const MAX_HISTORY = 100;

const IDB_NAME = 'notamed_db';
const IDB_VERSION = 1;
const IDB_STORE = 'kv';

function normalizeDraft(raw: unknown): DraftData {
  const fallback: DraftData = {
    patient: EMPTY_PATIENT,
    chipSelections: {},
    bodyFindings: {},
    diagnosticImpression: '',
    format: 'narrativa',
    manualText: null,
  };
  if (!raw || typeof raw !== 'object') return fallback;
  const parsed = raw as Partial<DraftData>;
  return {
    patient: {
      ...EMPTY_PATIENT,
      ...(parsed.patient || {}),
      name: typeof parsed.patient?.name === 'string' ? parsed.patient.name : '',
      vitals: {
        ...EMPTY_PATIENT.vitals,
        ...(parsed.patient?.vitals || {}),
      },
    },
    chipSelections: parsed.chipSelections || {},
    bodyFindings: parsed.bodyFindings || {},
    diagnosticImpression:
      typeof parsed.diagnosticImpression === 'string'
        ? parsed.diagnosticImpression
        : '',
    format: parsed.format === 'estructurada' ? 'estructurada' : 'narrativa',
    manualText: typeof parsed.manualText === 'string' ? parsed.manualText : null,
  };
}

function normalizeHistory(raw: unknown): SavedNote[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is SavedNote => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      ...item,
      patient: {
        ...EMPTY_PATIENT,
        ...(item.patient || {}),
        name: typeof item.patient?.name === 'string' ? item.patient.name : '',
        vitals: {
          ...EMPTY_PATIENT.vitals,
          ...(item.patient?.vitals || {}),
        },
      },
      diagnosticImpression:
        typeof item.diagnosticImpression === 'string'
          ? item.diagnosticImpression
          : '',
    }))
    .slice(0, MAX_HISTORY);
}

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbPut<T>(key: string, value: T): Promise<boolean> {
  const db = await openDatabase();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => {
        db.close();
        resolve(req.result !== undefined ? (req.result as T) : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

function checkLocalStorageWritable(): boolean {
  try {
    const testKey = '__notamed_test__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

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
  void idbPut(CHIPS_KEY, chips);
}

export function loadDraft(): DraftData {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return normalizeDraft(null);
    return normalizeDraft(JSON.parse(raw));
  } catch {
    return normalizeDraft(null);
  }
}

export function saveDraft(draft: DraftData): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
  void idbPut(DRAFT_KEY, draft);
}

export function loadHistory(): SavedNote[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    return normalizeHistory(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveHistory(notes: SavedNote[]): void {
  const sliced = notes.slice(0, MAX_HISTORY);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(sliced));
  } catch {
    // Ignore storage quota errors
  }
  void idbPut(HISTORY_KEY, sliced);
}

export interface HydrationResult {
  recoveredChips?: ClinicalChip[];
  recoveredDraft?: DraftData;
  recoveredHistory?: SavedNote[];
  status: StorageStatusInfo;
}

export async function hydrateFromIndexedDB(): Promise<HydrationResult> {
  const storageAvailable = checkLocalStorageWritable();
  let persisted = false;

  try {
    if (navigator.storage?.persisted) {
      persisted = await navigator.storage.persisted();
    }
    if (!persisted && navigator.storage?.persist) {
      persisted = await navigator.storage.persist();
    }
  } catch {
    persisted = false;
  }

  const db = await openDatabase();
  const indexedDbAvailable = Boolean(db);
  if (db) db.close();

  const result: HydrationResult = {
    status: {
      persisted,
      storageAvailable,
      indexedDbAvailable,
    },
  };

  if (!indexedDbAvailable) return result;

  try {
    const hasLsChips = Boolean(localStorage.getItem(CHIPS_KEY));
    if (!hasLsChips) {
      const idbChips = await idbGet<ClinicalChip[]>(CHIPS_KEY);
      if (Array.isArray(idbChips) && idbChips.length > 0) {
        result.recoveredChips = idbChips;
        if (storageAvailable) {
          localStorage.setItem(CHIPS_KEY, JSON.stringify(idbChips));
        }
      }
    }

    const hasLsDraft = Boolean(localStorage.getItem(DRAFT_KEY));
    if (!hasLsDraft) {
      const idbDraft = await idbGet<DraftData>(DRAFT_KEY);
      if (idbDraft) {
        const normalized = normalizeDraft(idbDraft);
        result.recoveredDraft = normalized;
        if (storageAvailable) {
          localStorage.setItem(DRAFT_KEY, JSON.stringify(normalized));
        }
      }
    }

    const hasLsHistory = Boolean(localStorage.getItem(HISTORY_KEY));
    if (!hasLsHistory) {
      const idbHistory = await idbGet<SavedNote[]>(HISTORY_KEY);
      if (Array.isArray(idbHistory) && idbHistory.length > 0) {
        const normalized = normalizeHistory(idbHistory);
        result.recoveredHistory = normalized;
        if (storageAvailable) {
          localStorage.setItem(HISTORY_KEY, JSON.stringify(normalized));
        }
      }
    }
  } catch {
    // Ignore IDB recovery errors
  }

  return result;
}

export function createBackupJson(
  chips: ClinicalChip[],
  history: SavedNote[],
  draft: DraftData
): string {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    chips,
    history: history.slice(0, MAX_HISTORY),
    draft,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(raw: string): BackupPayload | null {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Partial<BackupPayload>;
    if (!Array.isArray(obj.chips) || !Array.isArray(obj.history)) {
      return null;
    }
    return {
      version: 1,
      exportedAt:
        typeof obj.exportedAt === 'string'
          ? obj.exportedAt
          : new Date().toISOString(),
      chips: obj.chips,
      history: normalizeHistory(obj.history),
      draft: obj.draft ? normalizeDraft(obj.draft) : undefined,
    };
  } catch {
    return null;
  }
}
