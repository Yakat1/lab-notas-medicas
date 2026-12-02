import React, { useMemo, useState } from 'react';
import {
  Check,
  Filter,
  Pencil,
  Plus,
  Search,
  ShieldOff,
  X,
} from 'lucide-react';
import {
  ChipCategory,
  ChipSelection,
  ChipState,
  ClinicalChip,
} from '../types/clinical';
import {
  CATEGORY_SHORT_LABELS,
  COMMON_NEGATIVE_IDS,
} from '../data/defaultChips';
import { ChipModal } from './ChipModal';

interface ChipBoardProps {
  chips: ClinicalChip[];
  selections: Record<string, ChipSelection>;
  onToggleState: (chipId: string, targetState: ChipState) => void;
  onUpdateDetail: (chipId: string, detail: string) => void;
  onSaveChip: (chip: ClinicalChip) => void;
  onDeleteChip: (chipId: string) => void;
  onNegateCommonApp: () => void;
}

const CATEGORIES: Array<'all' | ChipCategory> = [
  'all',
  'soporte',
  'estado',
  'antecedentes',
  'sintomas',
  'plan',
];

export const ChipBoard: React.FC<ChipBoardProps> = ({
  chips,
  selections,
  onToggleState,
  onUpdateDetail,
  onSaveChip,
  onDeleteChip,
  onNegateCommonApp,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | ChipCategory>(
    'all'
  );
  const [onlyActive, setOnlyActive] = useState(false);
  const [editingChip, setEditingChip] = useState<ClinicalChip | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const activeCount = useMemo(
    () =>
      Object.values(selections).filter((s) => s.state !== 'neutral').length,
    [selections]
  );

  const filteredChips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return chips.filter((chip) => {
      if (activeCategory !== 'all' && chip.category !== activeCategory) {
        return false;
      }
      const sel = selections[chip.id];
      if (onlyActive && (!sel || sel.state === 'neutral')) {
        return false;
      }
      if (!q) return true;
      return (
        chip.label.toLowerCase().includes(q) ||
        chip.posText.toLowerCase().includes(q) ||
        chip.negText.toLowerCase().includes(q)
      );
    });
  }, [chips, activeCategory, onlyActive, search, selections]);

  const commonAppAllNegated = useMemo(
    () =>
      COMMON_NEGATIVE_IDS.every(
        (id) => selections[id]?.state === 'negative'
      ),
    [selections]
  );

  const openNewModal = () => {
    setEditingChip(null);
    setIsModalOpen(true);
  };

  const openEditModal = (chip: ClinicalChip) => {
    setEditingChip(chip);
    setIsModalOpen(true);
  };

  return (
    <div>
      <section className="card">
        <div className="chips-toolbar">
          <div className="search-row">
            <div className="search-wrap">
              <Search size={17} />
              <input
                type="text"
                className="search-input"
                placeholder="Buscar punto (ej. oxígeno, tabaquismo...)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button
                  type="button"
                  className="clear-search-btn"
                  aria-label="Limpiar búsqueda"
                  onClick={() => setSearch('')}
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <button
              type="button"
              className="btn-add-chip"
              onClick={openNewModal}
            >
              <Plus size={18} />
              Nuevo punto
            </button>
          </div>

          <div className="cat-scroll" role="tablist" aria-label="Categorías">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={activeCategory === cat}
                className={`cat-pill ${activeCategory === cat ? 'active' : ''}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat === 'all' ? 'Todos' : CATEGORY_SHORT_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="quick-actions-row">
            <button
              type="button"
              className={`btn-outline-sm ${onlyActive ? 'active' : ''}`}
              onClick={() => setOnlyActive((v) => !v)}
            >
              <Filter size={14} />
              Solo activos ({activeCount})
            </button>

            <button
              type="button"
              className="btn-neg-batch"
              onClick={onNegateCommonApp}
            >
              <ShieldOff size={14} />
              {commonAppAllNegated
                ? 'APP comunes negados ✓'
                : 'Negar APP comunes'}
            </button>
          </div>
        </div>

        <div className="chips-list">
          {filteredChips.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '24px 12px',
                color: 'var(--text-muted)',
              }}
            >
              No se encontraron puntos con ese filtro.
            </div>
          ) : (
            filteredChips.map((chip) => {
              const sel = selections[chip.id] || { state: 'neutral' };
              const isPos = sel.state === 'positive';
              const isNeg = sel.state === 'negative';

              const preview = isPos
                ? `${chip.posText}${sel.detail?.trim() ? ` (${sel.detail.trim()})` : ''}`
                : isNeg
                  ? chip.negText
                  : `Sí: "${chip.posText}" · No: "${chip.negText}"`;

              const hasDetailArea =
                isPos &&
                (Boolean(chip.detailPlaceholder) ||
                  (chip.detailPresets && chip.detailPresets.length > 0));

              return (
                <div
                  key={chip.id}
                  className={`chip-card ${isPos ? 'is-positive' : ''} ${isNeg ? 'is-negative' : ''}`}
                >
                  <div className="chip-main-row">
                    <div className="chip-info">
                      <div className="chip-title-line">
                        <span className="chip-label">{chip.label}</span>
                        {chip.isCustom && (
                          <span className="chip-custom-tag">Personal</span>
                        )}
                      </div>
                      <div className="chip-preview-text" title={preview}>
                        {preview}
                      </div>
                    </div>

                    <div className="chip-controls">
                      <button
                        type="button"
                        className="btn-chip-edit"
                        aria-label={`Editar ${chip.label}`}
                        onClick={() => openEditModal(chip)}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        type="button"
                        className={`btn-state pos ${isPos ? 'active' : ''}`}
                        aria-label={`${chip.label} sí`}
                        aria-pressed={isPos}
                        onClick={() =>
                          onToggleState(
                            chip.id,
                            isPos ? 'neutral' : 'positive'
                          )
                        }
                      >
                        <Check size={15} />
                        Sí
                      </button>

                      <button
                        type="button"
                        className={`btn-state neg ${isNeg ? 'active' : ''}`}
                        aria-label={`${chip.label} no`}
                        aria-pressed={isNeg}
                        onClick={() =>
                          onToggleState(
                            chip.id,
                            isNeg ? 'neutral' : 'negative'
                          )
                        }
                      >
                        <X size={15} />
                        No
                      </button>
                    </div>
                  </div>

                  {hasDetailArea && (
                    <div className="chip-detail-panel">
                      {chip.detailPresets && chip.detailPresets.length > 0 && (
                        <div className="detail-presets">
                          {chip.detailPresets.map((preset) => {
                            const active = sel.detail === preset;
                            return (
                              <button
                                key={preset}
                                type="button"
                                className={`detail-preset-btn ${active ? 'active' : ''}`}
                                onClick={() =>
                                  onUpdateDetail(
                                    chip.id,
                                    active ? '' : preset
                                  )
                                }
                              >
                                {preset}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <input
                        type="text"
                        className="detail-input"
                        placeholder={
                          chip.detailPlaceholder || 'Agregar detalle...'
                        }
                        value={sel.detail || ''}
                        onChange={(e) =>
                          onUpdateDetail(chip.id, e.target.value)
                        }
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {isModalOpen && (
        <ChipModal
          initialChip={editingChip}
          onClose={() => setIsModalOpen(false)}
          onSave={(saved) => {
            onSaveChip(saved);
            setIsModalOpen(false);
          }}
          onDelete={(id) => {
            onDeleteChip(id);
            setIsModalOpen(false);
          }}
        />
      )}
    </div>
  );
};
