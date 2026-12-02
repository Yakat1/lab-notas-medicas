import React, { useMemo, useState } from 'react';
import { Check, Pencil, ShieldAlert, Trash2, X } from 'lucide-react';
import {
  BODY_REGIONS,
  DEFAULT_BODY_TAGS,
  TRAUMA_TAGS,
} from '../data/bodyRegions';
import { BodyFinding, BodyRegionDef, BodyView } from '../types/clinical';

interface BodyMapProps {
  findings: Record<string, BodyFinding>;
  onSaveFinding: (finding: BodyFinding) => void;
  onRemoveFinding: (regionId: string) => void;
}

function getRegionVisualStatus(
  finding?: BodyFinding
): 'default' | 'trauma' | 'finding' | 'normal' {
  if (!finding) return 'default';
  if (
    finding.isNormal &&
    finding.tags.length === 0 &&
    !finding.note.trim()
  ) {
    return 'normal';
  }
  const hasTrauma =
    finding.severity === 'severo' ||
    finding.tags.some((t) => TRAUMA_TAGS.has(t));
  return hasTrauma ? 'trauma' : 'finding';
}

export const BodyMap: React.FC<BodyMapProps> = ({
  findings,
  onSaveFinding,
  onRemoveFinding,
}) => {
  const [view, setView] = useState<BodyView>('anterior');
  const [activeRegion, setActiveRegion] = useState<BodyRegionDef | null>(null);

  // Sheet form state
  const [draftNormal, setDraftNormal] = useState(false);
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [draftSubzone, setDraftSubzone] = useState('');
  const [draftSeverity, setDraftSeverity] = useState<
    '' | 'leve' | 'moderado' | 'severo'
  >('');
  const [draftNote, setDraftNote] = useState('');

  const regionsForView = useMemo(
    () => BODY_REGIONS.filter((r) => r.view === view),
    [view]
  );

  const openRegion = (region: BodyRegionDef) => {
    const existing = findings[region.id];
    setActiveRegion(region);
    if (existing) {
      setDraftNormal(Boolean(existing.isNormal));
      setDraftTags(existing.tags || []);
      setDraftSubzone(existing.subzone || '');
      setDraftSeverity(existing.severity || '');
      setDraftNote(existing.note || '');
    } else {
      setDraftNormal(false);
      setDraftTags([]);
      setDraftSubzone('');
      setDraftSeverity('');
      setDraftNote('');
    }
  };

  const toggleTag = (tag: string) => {
    setDraftNormal(false);
    setDraftTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const toggleNormal = () => {
    const next = !draftNormal;
    setDraftNormal(next);
    if (next) {
      setDraftTags([]);
      setDraftSeverity('');
    }
  };

  const handleSaveSheet = () => {
    if (!activeRegion) return;
    const hasContent =
      draftNormal ||
      draftTags.length > 0 ||
      Boolean(draftNote.trim()) ||
      Boolean(draftSubzone) ||
      Boolean(draftSeverity);

    if (!hasContent) {
      onRemoveFinding(activeRegion.id);
      setActiveRegion(null);
      return;
    }

    onSaveFinding({
      regionId: activeRegion.id,
      regionName: activeRegion.name,
      view: activeRegion.view,
      tags: draftTags,
      isNormal: draftNormal,
      severity: draftSeverity,
      subzone: draftSubzone || undefined,
      note: draftNote.trim(),
    });
    setActiveRegion(null);
  };

  const findingsList = useMemo(() => Object.values(findings), [findings]);

  const availableTags = useMemo(() => {
    if (!activeRegion) return DEFAULT_BODY_TAGS;
    return [
      ...DEFAULT_BODY_TAGS,
      ...(activeRegion.extraFindings || []),
    ];
  }, [activeRegion]);

  return (
    <div>
      <section className="card">
        <div className="bodymap-header">
          <div>
            <h2 className="section-title">
              <ShieldAlert size={18} color="#dc2626" />
              Mapa corporal interactivo
            </h2>
            <p className="section-subtitle">
              Toca cualquier zona para registrar trauma, dolor o hallazgos
            </p>
          </div>

          <div className="view-toggle" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={view === 'anterior'}
              className={`view-toggle-btn ${view === 'anterior' ? 'active' : ''}`}
              onClick={() => setView('anterior')}
            >
              Frente
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === 'posterior'}
              className={`view-toggle-btn ${view === 'posterior' ? 'active' : ''}`}
              onClick={() => setView('posterior')}
            >
              Espalda
            </button>
          </div>
        </div>

        <div className="bodymap-stage">
          <div className="side-indicators">
            <span>{view === 'anterior' ? 'DER. paciente' : 'IZQ. paciente'}</span>
            <span>{view === 'anterior' ? 'IZQ. paciente' : 'DER. paciente'}</span>
          </div>

          <svg
            viewBox="0 0 260 515"
            className="body-svg"
            role="img"
            aria-label={`Mapa corporal vista ${view}`}
          >
            {regionsForView.map((region) => {
              const status = getRegionVisualStatus(findings[region.id]);
              const isSelected = activeRegion?.id === region.id;
              return (
                <g key={region.id} onClick={() => openRegion(region)}>
                  <path
                    d={region.path}
                    className={`body-region status-${status} ${isSelected ? 'selected-active' : ''}`}
                    aria-label={region.name}
                  />
                  {findings[region.id] && (
                    <circle
                      cx={region.labelX}
                      cy={region.labelY}
                      r={5.5}
                      fill={
                        status === 'trauma'
                          ? '#dc2626'
                          : status === 'normal'
                            ? '#15803d'
                            : '#d97706'
                      }
                      stroke="#ffffff"
                      strokeWidth={1.6}
                      pointerEvents="none"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          <div className="bodymap-legend">
            <span className="legend-item">
              <span
                className="legend-dot"
                style={{ background: '#fca5a5' }}
              />
              Trauma / Herida
            </span>
            <span className="legend-item">
              <span
                className="legend-dot"
                style={{ background: '#fde68a' }}
              />
              Dolor / Hallazgo
            </span>
            <span className="legend-item">
              <span
                className="legend-dot"
                style={{ background: '#bbf7d0' }}
              />
              Sin alteraciones
            </span>
          </div>
        </div>

        {findingsList.length > 0 && (
          <div className="findings-list">
            <div className="field-label">
              Regiones registradas ({findingsList.length})
            </div>
            {findingsList.map((f) => {
              const status = getRegionVisualStatus(f);
              const cardClass =
                status === 'trauma'
                  ? 'trauma'
                  : status === 'normal'
                    ? 'normal'
                    : 'other';
              const regionDef = BODY_REGIONS.find((r) => r.id === f.regionId);
              const summaryParts: string[] = [];
              if (f.subzone) summaryParts.push(f.subzone);
              if (f.isNormal && f.tags.length === 0) {
                summaryParts.push('Sin alteraciones');
              } else {
                if (f.tags.length > 0) summaryParts.push(f.tags.join(', '));
                if (f.severity) summaryParts.push(`(${f.severity})`);
              }
              if (f.note) summaryParts.push(f.note);

              return (
                <div key={f.regionId} className={`finding-card ${cardClass}`}>
                  <div className="finding-body">
                    <div className="finding-title">{f.regionName}</div>
                    <div className="finding-sub">
                      {summaryParts.join(' · ') || 'Evaluado'}
                    </div>
                  </div>
                  <div className="finding-actions">
                    {regionDef && (
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Editar ${f.regionName}`}
                        onClick={() => {
                          setView(regionDef.view);
                          openRegion(regionDef);
                        }}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label={`Quitar ${f.regionName}`}
                      onClick={() => onRemoveFinding(f.regionId)}
                    >
                      <Trash2 size={15} color="#dc2626" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {activeRegion && (
        <div
          className="sheet-backdrop"
          onClick={() => setActiveRegion(null)}
        >
          <div
            className="sheet-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sheet-header">
              <div>
                <h3 className="sheet-title">{activeRegion.name}</h3>
                <span className="section-subtitle">
                  Vista {activeRegion.view === 'anterior' ? 'frontal' : 'posterior'}
                </span>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Cerrar"
                onClick={() => setActiveRegion(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="field-group">
              <button
                type="button"
                className={`tag-chip ${draftNormal ? 'selected-normal' : ''}`}
                style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={toggleNormal}
              >
                <Check size={15} />
                Sin alteraciones (normal)
              </button>
            </div>

            {activeRegion.subzones && activeRegion.subzones.length > 0 && (
              <div className="field-group">
                <span className="field-label">Subzona específica</span>
                <div className="tag-grid">
                  {activeRegion.subzones.map((sz) => {
                    const active = draftSubzone === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        className={`tag-chip ${active ? 'selected' : ''}`}
                        onClick={() => setDraftSubzone(active ? '' : sz)}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="field-group">
              <span className="field-label">
                Hallazgos / Trauma (puedes elegir varios)
              </span>
              <div className="tag-grid">
                {availableTags.map((tag) => {
                  const selected = draftTags.includes(tag);
                  const isTrauma = TRAUMA_TAGS.has(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`tag-chip ${
                        selected
                          ? isTrauma
                            ? 'selected-trauma'
                            : 'selected'
                          : ''
                      }`}
                      onClick={() => toggleTag(tag)}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="field-group">
              <span className="field-label">Severidad (opcional)</span>
              <div className="severity-row">
                {(['leve', 'moderado', 'severo'] as const).map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    className={`seg-btn ${draftSeverity === sev ? 'active' : ''}`}
                    style={{ textTransform: 'capitalize', minHeight: 40 }}
                    onClick={() =>
                      setDraftSeverity(draftSeverity === sev ? '' : sev)
                    }
                  >
                    {sev}
                  </button>
                ))}
              </div>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="region-note-input">
                Nota adicional de la región
              </label>
              <textarea
                id="region-note-input"
                className="textarea"
                rows={2}
                placeholder="Ej. herida de 3 cm bordes limpios, limitación a la abducción..."
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
              />
            </div>

            <div className="sheet-footer">
              {findings[activeRegion.id] && (
                <button
                  type="button"
                  className="btn-danger-ghost"
                  onClick={() => {
                    onRemoveFinding(activeRegion.id);
                    setActiveRegion(null);
                  }}
                >
                  <Trash2 size={16} />
                  Quitar
                </button>
              )}
              <button
                type="button"
                className="btn-primary-lg"
                style={{ flex: 1 }}
                onClick={handleSaveSheet}
              >
                Guardar en nota
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
