import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  ListChecks,
  PersonStanding,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import {
  BodyFinding,
  ChipSelection,
  ChipState,
  ClinicalChip,
  EMPTY_PATIENT,
  NoteFormat,
  PatientInfo,
  SavedNote,
} from './types/clinical';
import { COMMON_NEGATIVE_IDS } from './data/defaultChips';
import { generateClinicalNote } from './utils/noteGenerator';
import {
  loadChips,
  loadDraft,
  loadHistory,
  saveChips,
  saveDraft,
  saveHistory,
} from './utils/storage';
import { PatientForm } from './components/PatientForm';
import { ChipBoard } from './components/ChipBoard';
import { BodyMap } from './components/BodyMap';
import { NoteEditor } from './components/NoteEditor';

type MobileTab = 'paciente' | 'puntos' | 'cuerpo' | 'nota';
type DesktopLeftTab = 'paciente' | 'puntos' | 'cuerpo';

async function copyTextWithFallback(text: string): Promise<boolean> {
  if (!text) return false;
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function App() {
  const initialDraft = useMemo(() => loadDraft(), []);

  const [chips, setChips] = useState<ClinicalChip[]>(() => loadChips());
  const [patient, setPatient] = useState<PatientInfo>(initialDraft.patient);
  const [chipSelections, setChipSelections] = useState<
    Record<string, ChipSelection>
  >(initialDraft.chipSelections);
  const [bodyFindings, setBodyFindings] = useState<Record<string, BodyFinding>>(
    initialDraft.bodyFindings
  );
  const [format, setFormat] = useState<NoteFormat>(initialDraft.format);
  const [manualText, setManualText] = useState<string | null>(
    initialDraft.manualText
  );
  const [manualBaseGenerated, setManualBaseGenerated] = useState<string | null>(
    null
  );
  const [history, setHistory] = useState<SavedNote[]>(() => loadHistory());

  const [mobileTab, setMobileTab] = useState<MobileTab>('paciente');
  const [toast, setToast] = useState<string | null>(null);
  const [headerCopied, setHeaderCopied] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  };

  useEffect(() => {
    saveChips(chips);
  }, [chips]);

  useEffect(() => {
    saveDraft({
      patient,
      chipSelections,
      bodyFindings,
      format,
      manualText,
    });
  }, [patient, chipSelections, bodyFindings, format, manualText]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  const generatedText = useMemo(
    () =>
      generateClinicalNote(
        patient,
        chips,
        chipSelections,
        bodyFindings,
        format
      ),
    [patient, chips, chipSelections, bodyFindings, format]
  );

  const activeNoteText = manualText !== null ? manualText : generatedText;
  const hasUnderlyingChanges =
    manualText !== null &&
    manualBaseGenerated !== null &&
    generatedText !== manualBaseGenerated;

  const handleManualChange = (text: string) => {
    if (manualText === null) {
      setManualBaseGenerated(generatedText);
    }
    setManualText(text);
  };

  const handleRegenerate = () => {
    setManualText(null);
    setManualBaseGenerated(null);
    showToast('Nota actualizada desde los controles');
  };

  const activeChipsCount = useMemo(
    () =>
      Object.values(chipSelections).filter((s) => s.state !== 'neutral').length,
    [chipSelections]
  );

  const bodyCount = useMemo(
    () => Object.keys(bodyFindings).length,
    [bodyFindings]
  );

  const totalItemsCount =
    activeChipsCount +
    bodyCount +
    (patient.age || patient.sex || patient.admission || patient.chiefComplaint
      ? 1
      : 0);

  const handleToggleChipState = (chipId: string, targetState: ChipState) => {
    setChipSelections((prev) => {
      const existing = prev[chipId];
      if (targetState === 'neutral') {
        const next = { ...prev };
        delete next[chipId];
        return next;
      }
      return {
        ...prev,
        [chipId]: {
          state: targetState,
          detail: targetState === 'positive' ? existing?.detail || '' : '',
        },
      };
    });
  };

  const handleUpdateChipDetail = (chipId: string, detail: string) => {
    setChipSelections((prev) => {
      const existing = prev[chipId];
      if (!existing || existing.state !== 'positive') return prev;
      return {
        ...prev,
        [chipId]: { ...existing, detail },
      };
    });
  };

  const handleSaveChip = (saved: ClinicalChip) => {
    setChips((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      if (exists) {
        return prev.map((c) => (c.id === saved.id ? saved : c));
      }
      return [saved, ...prev];
    });
    showToast('Punto interactivo guardado');
  };

  const handleDeleteChip = (chipId: string) => {
    setChips((prev) => prev.filter((c) => c.id !== chipId));
    setChipSelections((prev) => {
      const next = { ...prev };
      delete next[chipId];
      return next;
    });
    showToast('Punto eliminado');
  };

  const handleNegateCommonApp = () => {
    setChipSelections((prev) => {
      const allNegated = COMMON_NEGATIVE_IDS.every(
        (id) => prev[id]?.state === 'negative'
      );
      const next = { ...prev };
      for (const id of COMMON_NEGATIVE_IDS) {
        if (allNegated) {
          delete next[id];
        } else {
          next[id] = { state: 'negative', detail: '' };
        }
      }
      showToast(
        allNegated
          ? 'Se limpiaron los APP comunes'
          : 'APP comunes marcados como negados'
      );
      return next;
    });
  };

  const handleSaveFinding = (finding: BodyFinding) => {
    setBodyFindings((prev) => ({
      ...prev,
      [finding.regionId]: finding,
    }));
    showToast(`${finding.regionName} agregado a la nota`);
  };

  const handleRemoveFinding = (regionId: string) => {
    setBodyFindings((prev) => {
      const next = { ...prev };
      delete next[regionId];
      return next;
    });
  };

  const handleCopy = async (text: string) => {
    if (!text.trim()) {
      showToast('Aún no hay texto para copiar');
      return;
    }
    const ok = await copyTextWithFallback(text);
    if (ok) {
      showToast('Nota copiada al portapapeles');
      setHeaderCopied(true);
      window.setTimeout(() => setHeaderCopied(false), 1600);
    } else {
      showToast('Selecciona el texto manualmente para copiar');
    }
  };

  const handleSaveToHistory = (text: string) => {
    const sexTag =
      patient.sex === 'femenino'
        ? 'Fem'
        : patient.sex === 'masculino'
          ? 'Masc'
          : 'Paciente';
    const ageTag = patient.age ? ` ${patient.age} ${patient.ageUnit}` : '';
    const idTag = patient.identifier ? ` · ${patient.identifier}` : '';
    const title = `${sexTag}${ageTag}${idTag}`;

    const entry: SavedNote = {
      id: `note-${Date.now()}`,
      createdAt: new Date().toISOString(),
      title,
      text,
      patient,
      chipSelections,
      bodyFindings,
      format,
    };

    setHistory((prev) => [entry, ...prev].slice(0, 30));
    showToast('Nota guardada en historial del turno');
  };

  const handleLoadHistoryNote = (note: SavedNote) => {
    setPatient(note.patient);
    setChipSelections(note.chipSelections);
    setBodyFindings(note.bodyFindings);
    setFormat(note.format);
    setManualBaseGenerated(
      generateClinicalNote(
        note.patient,
        chips,
        note.chipSelections,
        note.bodyFindings,
        note.format
      )
    );
    setManualText(note.text);
    showToast('Nota cargada en el editor');
  };

  const handleDeleteHistoryNote = (id: string) => {
    setHistory((prev) => prev.filter((n) => n.id !== id));
  };

  const handleResetAll = () => {
    setPatient(EMPTY_PATIENT);
    setChipSelections({});
    setBodyFindings({});
    setManualText(null);
    setManualBaseGenerated(null);
    showToast('Lista para un nuevo paciente');
  };

  // On desktop (>= 960px), the right column always shows NoteEditor,
  // so left column stays on one of the 3 builder tabs.
  const desktopLeftTab: DesktopLeftTab =
    mobileTab === 'nota' ? 'paciente' : mobileTab;

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <div className="brand">
            <div className="brand-icon">
              <Stethoscope size={20} />
            </div>
            <div className="brand-text">
              <h1>NotaMed</h1>
              <span>Redactor clínico inteligente</span>
            </div>
          </div>

          <div className="top-actions">
            <span className="count-pill">{totalItemsCount} datos</span>
            <button
              type="button"
              className={`btn-top-copy ${headerCopied ? 'copied' : ''}`}
              onClick={() => handleCopy(activeNoteText)}
            >
              {headerCopied ? <Check size={16} /> : <Copy size={16} />}
              {headerCopied ? 'Copiado' : 'Copiar'}
            </button>
          </div>
        </div>
      </header>

      <main className="main-layout">
        <div className="left-column">
          <div className="desktop-subtabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={desktopLeftTab === 'paciente'}
              className={`desktop-subtab ${desktopLeftTab === 'paciente' ? 'active' : ''}`}
              onClick={() => setMobileTab('paciente')}
            >
              <UserRound size={17} />
              1. Paciente
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={desktopLeftTab === 'puntos'}
              className={`desktop-subtab ${desktopLeftTab === 'puntos' ? 'active' : ''}`}
              onClick={() => setMobileTab('puntos')}
            >
              <ListChecks size={17} />
              2. Puntos ({activeChipsCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={desktopLeftTab === 'cuerpo'}
              className={`desktop-subtab ${desktopLeftTab === 'cuerpo' ? 'active' : ''}`}
              onClick={() => setMobileTab('cuerpo')}
            >
              <PersonStanding size={17} />
              3. Cuerpo ({bodyCount})
            </button>
          </div>

          <div className="mobile-panel">
            {desktopLeftTab === 'paciente' && (
              <div className={mobileTab === 'nota' ? 'desktop-only-block' : ''}>
                <PatientForm patient={patient} onChange={setPatient} />
              </div>
            )}

            {desktopLeftTab === 'puntos' && (
              <ChipBoard
                chips={chips}
                selections={chipSelections}
                onToggleState={handleToggleChipState}
                onUpdateDetail={handleUpdateChipDetail}
                onSaveChip={handleSaveChip}
                onDeleteChip={handleDeleteChip}
                onNegateCommonApp={handleNegateCommonApp}
              />
            )}

            {desktopLeftTab === 'cuerpo' && (
              <BodyMap
                findings={bodyFindings}
                onSaveFinding={handleSaveFinding}
                onRemoveFinding={handleRemoveFinding}
              />
            )}

            {mobileTab === 'nota' && (
              <div className="mobile-only-block">
                <NoteEditor
                  generatedText={generatedText}
                  manualText={manualText}
                  hasUnderlyingChanges={hasUnderlyingChanges}
                  format={format}
                  history={history}
                  onChangeFormat={(f) => {
                    setFormat(f);
                    if (manualText !== null) {
                      setManualText(null);
                      setManualBaseGenerated(null);
                    }
                  }}
                  onManualChange={handleManualChange}
                  onRegenerate={handleRegenerate}
                  onCopy={handleCopy}
                  onSaveHistory={handleSaveToHistory}
                  onLoadHistoryNote={handleLoadHistoryNote}
                  onDeleteHistoryNote={handleDeleteHistoryNote}
                  onResetAll={handleResetAll}
                />
              </div>
            )}
          </div>
        </div>

        <aside className="right-column" aria-label="Vista previa de nota">
          <NoteEditor
            generatedText={generatedText}
            manualText={manualText}
            hasUnderlyingChanges={hasUnderlyingChanges}
            format={format}
            history={history}
            onChangeFormat={(f) => {
              setFormat(f);
              if (manualText !== null) {
                setManualText(null);
                setManualBaseGenerated(null);
              }
            }}
            onManualChange={handleManualChange}
            onRegenerate={handleRegenerate}
            onCopy={handleCopy}
            onSaveHistory={handleSaveToHistory}
            onLoadHistoryNote={handleLoadHistoryNote}
            onDeleteHistoryNote={handleDeleteHistoryNote}
            onResetAll={handleResetAll}
          />
        </aside>
      </main>

      <nav className="bottom-nav" aria-label="Navegación principal">
        <button
          type="button"
          className={`bottom-nav-btn ${mobileTab === 'paciente' ? 'active' : ''}`}
          onClick={() => setMobileTab('paciente')}
        >
          <UserRound size={20} />
          <span>Paciente</span>
        </button>

        <button
          type="button"
          className={`bottom-nav-btn ${mobileTab === 'puntos' ? 'active' : ''}`}
          onClick={() => setMobileTab('puntos')}
        >
          <ListChecks size={20} />
          <span>Puntos</span>
          {activeChipsCount > 0 && (
            <span className="nav-badge">{activeChipsCount}</span>
          )}
        </button>

        <button
          type="button"
          className={`bottom-nav-btn ${mobileTab === 'cuerpo' ? 'active' : ''}`}
          onClick={() => setMobileTab('cuerpo')}
        >
          <PersonStanding size={20} />
          <span>Cuerpo</span>
          {bodyCount > 0 && (
            <span className="nav-badge warn">{bodyCount}</span>
          )}
        </button>

        <button
          type="button"
          className={`bottom-nav-btn ${mobileTab === 'nota' ? 'active' : ''}`}
          onClick={() => setMobileTab('nota')}
        >
          <FileText size={20} />
          <span>Nota</span>
        </button>
      </nav>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
