import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { ChipCategory, ClinicalChip } from '../types/clinical';
import { CATEGORY_LABELS } from '../data/defaultChips';

interface ChipModalProps {
  initialChip: ClinicalChip | null;
  onClose: () => void;
  onSave: (chip: ClinicalChip) => void;
  onDelete?: (id: string) => void;
}

export const ChipModal: React.FC<ChipModalProps> = ({
  initialChip,
  onClose,
  onSave,
  onDelete,
}) => {
  const isEditing = Boolean(initialChip);

  const [label, setLabel] = useState(initialChip?.label ?? '');
  const [category, setCategory] = useState<ChipCategory>(
    initialChip?.category ?? 'soporte'
  );
  const [posText, setPosText] = useState(initialChip?.posText ?? '');
  const [negText, setNegText] = useState(initialChip?.negText ?? '');
  const [detailPlaceholder, setDetailPlaceholder] = useState(
    initialChip?.detailPlaceholder ?? ''
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = label.trim();
    if (!cleanLabel) return;

    const cleanPos =
      posText.trim() || `con ${cleanLabel.toLowerCase()}`;
    const cleanNeg =
      negText.trim() || `sin ${cleanLabel.toLowerCase()}`;

    onSave({
      id:
        initialChip?.id ??
        `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: cleanLabel,
      category,
      posText: cleanPos,
      negText: cleanNeg,
      detailPlaceholder: detailPlaceholder.trim() || undefined,
      detailPresets: initialChip?.detailPresets,
      isCustom: initialChip ? initialChip.isCustom : true,
    });
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet-panel" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <h3 className="sheet-title">
            {isEditing ? 'Editar punto interactivo' : 'Nuevo punto interactivo'}
          </h3>
          <button
            type="button"
            className="icon-btn"
            aria-label="Cerrar"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="chip-label">
              Nombre del botón
            </label>
            <input
              id="chip-label"
              className="input"
              required
              placeholder="Ej. Sonda pleural, Marcapasos, Embarazo..."
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="chip-category">
              Categoría
            </label>
            <select
              id="chip-category"
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value as ChipCategory)}
            >
              {(Object.keys(CATEGORY_LABELS) as ChipCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="chip-pos">
              Texto al marcar Sí (✓)
            </label>
            <input
              id="chip-pos"
              className="input"
              placeholder={
                label.trim()
                  ? `con ${label.trim().toLowerCase()}`
                  : 'Ej. con sonda endopleural permeable'
              }
              value={posText}
              onChange={(e) => setPosText(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="chip-neg">
              Texto al marcar No / Negado (✕)
            </label>
            <input
              id="chip-neg"
              className="input"
              placeholder={
                label.trim()
                  ? `sin ${label.trim().toLowerCase()}`
                  : 'Ej. sin sonda endopleural'
              }
              value={negText}
              onChange={(e) => setNegText(e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="chip-detail-ph">
              Campo de detalle adicional (opcional)
            </label>
            <input
              id="chip-detail-ph"
              className="input"
              placeholder="Ej. Especificar litros/min o localización..."
              value={detailPlaceholder}
              onChange={(e) => setDetailPlaceholder(e.target.value)}
            />
          </div>

          <div className="sheet-footer">
            {isEditing && initialChip?.isCustom && onDelete && (
              <button
                type="button"
                className="btn-danger-ghost"
                onClick={() => onDelete(initialChip.id)}
              >
                <Trash2 size={16} />
                Eliminar
              </button>
            )}
            <button
              type="button"
              className="btn-secondary-lg"
              style={{ flex: 1 }}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary-lg"
              style={{ flex: 1.4 }}
            >
              Guardar punto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
