import React, { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  UserRound,
} from 'lucide-react';
import { AgeUnit, PatientInfo, Sex } from '../types/clinical';
import { ADMISSION_PRESETS } from '../data/defaultChips';

interface PatientFormProps {
  patient: PatientInfo;
  onChange: (next: PatientInfo) => void;
}

export const PatientForm: React.FC<PatientFormProps> = ({
  patient,
  onChange,
}) => {
  const [showVitals, setShowVitals] = useState(false);

  const updateField = <K extends keyof PatientInfo>(
    key: K,
    value: PatientInfo[K]
  ) => {
    onChange({ ...patient, [key]: value });
  };

  const updateVital = (
    key: keyof PatientInfo['vitals'],
    value: string
  ) => {
    onChange({
      ...patient,
      vitals: { ...patient.vitals, [key]: value },
    });
  };

  const hasVitals = Object.values(patient.vitals).some((v) => v.trim() !== '');

  return (
    <div>
      <section className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">
              <UserRound size={18} color="#0f6cbd" />
              Datos básicos del paciente
            </h2>
            <p className="section-subtitle">
              Se integran automáticamente al inicio de la presentación
            </p>
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="patient-name">
            Nombre del paciente (opcional)
          </label>
          <input
            id="patient-name"
            className="input"
            type="text"
            autoComplete="name"
            placeholder="Ej. María González López"
            value={patient.name}
            onChange={(e) => updateField('name', e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="patient-age">
            Edad
          </label>
          <div className="age-row">
            <input
              id="patient-age"
              className="input"
              type="text"
              inputMode="numeric"
              placeholder="Ej. 45"
              value={patient.age}
              onChange={(e) => updateField('age', e.target.value)}
            />
            <select
              aria-label="Unidad de edad"
              className="select"
              value={patient.ageUnit}
              onChange={(e) =>
                updateField('ageUnit', e.target.value as AgeUnit)
              }
            >
              <option value="años">años</option>
              <option value="meses">meses</option>
              <option value="días">días</option>
            </select>
          </div>
        </div>

        <div className="field-group">
          <span className="field-label">Sexo</span>
          <div className="segmented-2">
            {(['femenino', 'masculino'] as Sex[]).map((s) => (
              <button
                key={s}
                type="button"
                className={`seg-btn ${patient.sex === s ? 'active' : ''}`}
                onClick={() =>
                  updateField('sex', patient.sex === s ? '' : s)
                }
              >
                {s === 'femenino' ? '♀ Femenino' : '♂ Masculino'}
              </button>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="patient-admission">
            ¿Cómo ingresó?
          </label>
          <div className="preset-pills">
            {ADMISSION_PRESETS.map((preset) => {
              const active = patient.admission === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  className={`preset-pill ${active ? 'active' : ''}`}
                  onClick={() =>
                    updateField('admission', active ? '' : preset)
                  }
                >
                  {preset}
                </button>
              );
            })}
          </div>
          <input
            id="patient-admission"
            className="input"
            type="text"
            placeholder="O escribe otra forma de ingreso..."
            value={patient.admission}
            onChange={(e) => updateField('admission', e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="patient-complaint">
            Motivo de ingreso / Cuadro principal
          </label>
          <input
            id="patient-complaint"
            className="input"
            type="text"
            placeholder="Ej. dolor abdominal de 12 horas de evolución"
            value={patient.chiefComplaint}
            onChange={(e) => updateField('chiefComplaint', e.target.value)}
          />
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="patient-id">
            Cama / Expediente (opcional)
          </label>
          <input
            id="patient-id"
            className="input"
            type="text"
            placeholder="Ej. Cama 4 / Exp. 12345"
            value={patient.identifier}
            onChange={(e) => updateField('identifier', e.target.value)}
          />
        </div>
      </section>

      <section className="card">
        <button
          type="button"
          className="collapse-toggle"
          onClick={() => setShowVitals((v) => !v)}
        >
          <span className="section-title">
            <Activity size={18} color="#0d9488" />
            Signos vitales {hasVitals ? '· (capturados)' : '(opcional)'}
          </span>
          {showVitals ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>

        {showVitals && (
          <div className="vitals-grid">
            <div className="vital-box">
              <label htmlFor="v-ta">TA (mmHg)</label>
              <input
                id="v-ta"
                type="text"
                placeholder="120/80"
                value={patient.vitals.ta}
                onChange={(e) => updateVital('ta', e.target.value)}
              />
            </div>
            <div className="vital-box">
              <label htmlFor="v-fc">FC (lpm)</label>
              <input
                id="v-fc"
                type="text"
                inputMode="numeric"
                placeholder="80"
                value={patient.vitals.fc}
                onChange={(e) => updateVital('fc', e.target.value)}
              />
            </div>
            <div className="vital-box">
              <label htmlFor="v-fr">FR (rpm)</label>
              <input
                id="v-fr"
                type="text"
                inputMode="numeric"
                placeholder="18"
                value={patient.vitals.fr}
                onChange={(e) => updateVital('fr', e.target.value)}
              />
            </div>
            <div className="vital-box">
              <label htmlFor="v-temp">Temp (°C)</label>
              <input
                id="v-temp"
                type="text"
                inputMode="decimal"
                placeholder="36.6"
                value={patient.vitals.temp}
                onChange={(e) => updateVital('temp', e.target.value)}
              />
            </div>
            <div className="vital-box">
              <label htmlFor="v-sat">SatO₂ (%)</label>
              <input
                id="v-sat"
                type="text"
                inputMode="numeric"
                placeholder="98"
                value={patient.vitals.satO2}
                onChange={(e) => updateVital('satO2', e.target.value)}
              />
            </div>
            <div className="vital-box">
              <label htmlFor="v-glu">Glucosa (mg/dL)</label>
              <input
                id="v-glu"
                type="text"
                inputMode="numeric"
                placeholder="95"
                value={patient.vitals.glucosa}
                onChange={(e) => updateVital('glucosa', e.target.value)}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
