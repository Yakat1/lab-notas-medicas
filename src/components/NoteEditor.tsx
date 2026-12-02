import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  FileText,
  History,
  Mic,
  MicOff,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  NoteFormat,
  SavedNote,
  StorageStatusInfo,
} from '../types/clinical';

interface NoteEditorProps {
  generatedText: string;
  manualText: string | null;
  hasUnderlyingChanges: boolean;
  format: NoteFormat;
  history: SavedNote[];
  storageInfo: StorageStatusInfo;
  onChangeFormat: (format: NoteFormat) => void;
  onManualChange: (text: string) => void;
  onRegenerate: () => void;
  onCopy: (text: string) => void;
  onSaveHistory: (text: string) => void;
  onLoadHistoryNote: (note: SavedNote) => void;
  onDeleteHistoryNote: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetAll: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionResultEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

export const NoteEditor: React.FC<NoteEditorProps> = ({
  generatedText,
  manualText,
  hasUnderlyingChanges,
  format,
  history,
  storageInfo,
  onChangeFormat,
  onManualChange,
  onRegenerate,
  onCopy,
  onSaveHistory,
  onLoadHistoryNote,
  onDeleteHistoryNote,
  onExportBackup,
  onImportBackup,
  onResetAll,
}) => {
  const [showHistory, setShowHistory] = useState(false);
  const [showStorage, setShowStorage] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [copiedLocal, setCopiedLocal] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const displayedText = manualText !== null ? manualText : generatedText;

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

  const canShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleCopyClick = () => {
    if (!displayedText.trim()) return;
    onCopy(displayedText);
    setCopiedLocal(true);
    window.setTimeout(() => setCopiedLocal(false), 1800);
  };

  const handleShareClick = async () => {
    if (!displayedText.trim() || !canShare) return;
    try {
      await navigator.share({
        title: 'Nota clínica',
        text: displayedText,
      });
    } catch {
      // User cancelled share
    }
  };

  const toggleDictation = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as Record<
      string,
      new () => SpeechRecognitionInstance
    >;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = 'es-MX';
    rec.continuous = true;
    rec.interimResults = false;

    rec.onresult = (event: SpeechRecognitionResultEvent) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          transcript += event.results[i][0].transcript + ' ';
        }
      }
      if (transcript.trim()) {
        const base = displayedText.trim();
        onManualChange(
          base ? `${base} ${transcript.trim()}` : transcript.trim()
        );
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  return (
    <div>
      <section className="card">
        <div className="note-header">
          <h2 className="section-title">
            <FileText size={18} color="#0f6cbd" />
            Nota clínica
          </h2>

          <div className="format-toggle" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={format === 'narrativa'}
              className={`format-btn ${format === 'narrativa' ? 'active' : ''}`}
              onClick={() => onChangeFormat('narrativa')}
            >
              Narrativa
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={format === 'estructurada'}
              className={`format-btn ${format === 'estructurada' ? 'active' : ''}`}
              onClick={() => onChangeFormat('estructurada')}
            >
              Estructurada
            </button>
          </div>
        </div>

        {hasUnderlyingChanges && (
          <div className="sync-banner">
            <span>
              Cambios pendientes en los botones o el mapa
            </span>
            <button
              type="button"
              className="btn-regen"
              onClick={onRegenerate}
            >
              Regenerar
            </button>
          </div>
        )}

        <textarea
          aria-label="Editor de nota clínica"
          className="note-textarea"
          placeholder="Completa los datos del paciente, toca puntos interactivos o marca zonas en el cuerpo. La nota se redactará aquí automáticamente y también puedes escribir libremente..."
          value={displayedText}
          onChange={(e) => onManualChange(e.target.value)}
        />

        <div className="note-status-row">
          <span>
            {manualText !== null ? (
              <>Editado manualmente</>
            ) : (
              <>
                <Sparkles
                  size={12}
                  style={{ verticalAlign: 'middle', marginRight: 4 }}
                />
                Sincronizado automáticamente
              </>
            )}
          </span>
          <span>{displayedText.length} caracteres</span>
        </div>

        <div className="note-actions-grid">
          <button
            type="button"
            className="btn-primary-lg"
            onClick={handleCopyClick}
            disabled={!displayedText.trim()}
          >
            {copiedLocal ? <Check size={17} /> : <Copy size={17} />}
            {copiedLocal ? 'Copiado' : 'Copiar nota'}
          </button>

          <button
            type="button"
            className="btn-secondary-lg"
            onClick={() => displayedText.trim() && onSaveHistory(displayedText)}
            disabled={!displayedText.trim()}
          >
            <BookmarkPlus size={17} />
            Guardar en turno
          </button>

          {canShare && (
            <button
              type="button"
              className="btn-secondary-lg"
              onClick={handleShareClick}
              disabled={!displayedText.trim()}
            >
              <Share2 size={17} />
              Compartir
            </button>
          )}

          {speechSupported && (
            <button
              type="button"
              className={`btn-secondary-lg ${isListening ? 'listening' : ''}`}
              onClick={toggleDictation}
            >
              {isListening ? <MicOff size={17} /> : <Mic size={17} />}
              {isListening ? 'Detener dictado' : 'Dictar voz'}
            </button>
          )}

          {manualText !== null && (
            <button
              type="button"
              className="btn-secondary-lg"
              onClick={onRegenerate}
            >
              <RotateCcw size={16} />
              Restaurar auto
            </button>
          )}

          <button
            type="button"
            className="btn-danger-ghost"
            style={{
              gridColumn:
                !canShare && !speechSupported && manualText === null
                  ? 'span 2'
                  : undefined,
            }}
            onClick={() => setConfirmClear(true)}
          >
            <Trash2 size={16} />
            Nueva nota
          </button>
        </div>
      </section>

      <section className="card">
        <button
          type="button"
          className="collapse-toggle"
          onClick={() => setShowHistory((v) => !v)}
        >
          <span className="section-title">
            <History size={18} color="#0d9488" />
            Notas guardadas ({history.length})
          </span>
          {showHistory ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>

        {showHistory && (
          <div className="history-list">
            {history.length === 0 ? (
              <p className="section-subtitle" style={{ marginTop: 8 }}>
                Aún no hay notas guardadas en este turno.
              </p>
            ) : (
              history.map((item) => (
                <div key={item.id} className="history-item">
                  <div className="history-top">
                    <span className="history-title">{item.title}</span>
                    <span className="history-date">
                      {new Date(item.createdAt).toLocaleTimeString('es-MX', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="history-preview">{item.text}</div>
                  <div className="history-btns">
                    <button
                      type="button"
                      className="btn-outline-sm"
                      onClick={() => onCopy(item.text)}
                    >
                      <Copy size={13} />
                      Copiar
                    </button>
                    <button
                      type="button"
                      className="btn-outline-sm"
                      onClick={() => onLoadHistoryNote(item)}
                    >
                      Cargar
                    </button>
                    <button
                      type="button"
                      className="btn-outline-sm"
                      style={{ color: 'var(--neg-text)' }}
                      onClick={() => onDeleteHistoryNote(item.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </section>

      <section className="card">
        <button
          type="button"
          className="collapse-toggle"
          onClick={() => setShowStorage((v) => !v)}
        >
          <span className="section-title">
            <Database size={18} color="#0f6cbd" />
            Almacenamiento y respaldo
          </span>
          {showStorage ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>

        {showStorage && (
          <div>
            {storageInfo.storageAvailable || storageInfo.indexedDbAvailable ? (
              <div className="storage-status-box">
                <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  Guardado doble activo en este dispositivo (
                  {storageInfo.indexedDbAvailable
                    ? 'IndexedDB + localStorage'
                    : 'localStorage'}
                  {storageInfo.persisted ? ' · almacenamiento persistente' : ''}
                  ).
                </span>
              </div>
            ) : (
              <div className="storage-status-box warn">
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>
                  El navegador bloqueó el almacenamiento local (posible modo
                  incógnito). Exporta un respaldo antes de cerrar.
                </span>
              </div>
            )}

            <div className="backup-actions-row">
              <button
                type="button"
                className="btn-secondary-lg"
                style={{ fontSize: 13 }}
                onClick={onExportBackup}
              >
                <Download size={16} />
                Exportar respaldo
              </button>

              <button
                type="button"
                className="btn-secondary-lg"
                style={{ fontSize: 13 }}
                onClick={() => importInputRef.current?.click()}
              >
                <Upload size={16} />
                Importar respaldo
              </button>

              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    onImportBackup(file);
                    e.target.value = '';
                  }
                }}
              />
            </div>

            <p className="section-subtitle" style={{ marginTop: 10 }}>
              En celular, abre la app en Safari o Chrome normal y usa{' '}
              <strong>Agregar a pantalla de inicio</strong> para conservar tus
              datos sin borrados automáticos.
            </p>
          </div>
        )}
      </section>

      {confirmClear && (
        <div
          className="sheet-backdrop"
          onClick={() => setConfirmClear(false)}
        >
          <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
            <h3 className="sheet-title" style={{ marginBottom: 8 }}>
              ¿Empezar una nota nueva?
            </h3>
            <p className="section-subtitle" style={{ fontSize: 14 }}>
              Se limpiarán los datos del paciente actual, puntos seleccionados y
              hallazgos del cuerpo. Tus puntos personalizados e historial
              guardado se conservan.
            </p>
            <div className="sheet-footer">
              <button
                type="button"
                className="btn-secondary-lg"
                style={{ flex: 1 }}
                onClick={() => setConfirmClear(false)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-primary-lg"
                style={{ flex: 1, background: 'var(--neg-text)' }}
                onClick={() => {
                  onResetAll();
                  setConfirmClear(false);
                }}
              >
                Sí, limpiar todo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
