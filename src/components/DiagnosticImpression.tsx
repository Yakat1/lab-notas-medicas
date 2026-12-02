import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  ListOrdered,
  Mic,
  MicOff,
  Trash2,
} from 'lucide-react';

interface DiagnosticImpressionProps {
  value: string;
  onChange: (value: string) => void;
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

export const DiagnosticImpression: React.FC<DiagnosticImpressionProps> = ({
  value,
  onChange,
}) => {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleAppendNumber = () => {
    const lines = value
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const nextNum = lines.length + 1;
    const prefix = value.trim() ? `${value.trimEnd()}\n${nextNum}. ` : '1. ';
    onChange(prefix);
    window.setTimeout(() => textareaRef.current?.focus(), 20);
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
        const base = value.trim();
        onChange(base ? `${base} ${transcript.trim()}` : transcript.trim());
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  };

  return (
    <section className="card">
      <div className="section-header">
        <div>
          <h2 className="section-title">
            <ClipboardCheck size={18} color="#0f6cbd" />
            Impresión diagnóstica
          </h2>
          <p className="section-subtitle">
            Se imprimirá en la nota clínica bajo la categoría Impresión diagnóstica.
          </p>
        </div>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="diagnostic-impression-input">
          Diagnósticos probables o principales
        </label>
        <textarea
          ref={textareaRef}
          id="diagnostic-impression-input"
          className="note-textarea"
          style={{ minHeight: 210 }}
          placeholder={
            'Ej.\n1. Traumatismo craneoencefálico leve\n2. Contusión de hombro derecho'
          }
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>

      <div className="dx-actions-row">
        <button
          type="button"
          className="btn-outline-sm"
          onClick={handleAppendNumber}
        >
          <ListOrdered size={15} />
          + Numerar
        </button>

        {speechSupported && (
          <button
            type="button"
            className={`btn-outline-sm ${isListening ? 'active' : ''}`}
            onClick={toggleDictation}
          >
            {isListening ? <MicOff size={15} /> : <Mic size={15} />}
            {isListening ? 'Detener dictado' : 'Dictar'}
          </button>
        )}

        {value.trim() && (
          <button
            type="button"
            className="btn-outline-sm"
            style={{ color: 'var(--neg-text)', marginLeft: 'auto' }}
            onClick={() => onChange('')}
          >
            <Trash2 size={14} />
            Limpiar
          </button>
        )}
      </div>

      <div className="note-status-row" style={{ marginTop: 10 }}>
        <span>
          {value.trim() ? (
            <span
              style={{
                color: 'var(--pos-text)',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <CheckCircle2 size={13} />
              Incluida automáticamente en la nota clínica
            </span>
          ) : (
            'Opcional — déjala vacía si aún no la defines'
          )}
        </span>
        <span>{value.length} caracteres</span>
      </div>
    </section>
  );
};
