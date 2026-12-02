import {
  BodyFinding,
  ChipCategory,
  ChipSelection,
  ClinicalChip,
  NoteFormat,
  PatientInfo,
  Sex,
} from '../types/clinical';

function applyGenderAgreement(text: string, sex: Sex): string {
  if (sex !== 'femenino') return text;

  return text
    .replace(/\bconsciente y orientado\b/gi, 'consciente y orientada')
    .replace(/\badecuadamente hidratado\b/gi, 'adecuadamente hidratada')
    .replace(/\bbien perfundido\b/gi, 'bien perfundida')
    .replace(/\bcooperador\b/gi, 'cooperadora')
    .replace(/\bpoco cooperador\b/gi, 'poco cooperadora')
    .replace(/\bagitado\b/gi, 'agitada')
    .replace(/\balérgico\b/gi, 'alérgica');
}

function formatAdmission(admission: string, sex: Sex): string {
  const trimmed = admission.trim();
  if (!trimmed) return '';
  let phrase = trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
  if (sex === 'femenino') {
    phrase = phrase.replace(/^referido\b/i, 'referida');
  }
  if (/^(por|en|vía|via|desde|a través)/i.test(phrase)) {
    return `ingresa ${phrase}`;
  }
  if (/^referid[oa]/i.test(phrase)) {
    return `ingresa ${phrase}`;
  }
  return `ingresa vía ${phrase}`;
}

function formatAge(age: string, unit: PatientInfo['ageUnit']): string {
  const clean = age.trim();
  if (!clean) return '';
  if (clean === '1') {
    if (unit === 'años') return '1 año';
    if (unit === 'meses') return '1 mes';
    return '1 día';
  }
  return `${clean} ${unit}`;
}

function formatVitals(vitals: PatientInfo['vitals']): string {
  const parts: string[] = [];
  if (vitals.ta.trim()) parts.push(`TA ${vitals.ta.trim()} mmHg`);
  if (vitals.fc.trim()) parts.push(`FC ${vitals.fc.trim()} lpm`);
  if (vitals.fr.trim()) parts.push(`FR ${vitals.fr.trim()} rpm`);
  if (vitals.temp.trim()) parts.push(`Temp ${vitals.temp.trim()} °C`);
  if (vitals.satO2.trim()) parts.push(`SatO₂ ${vitals.satO2.trim()}%`);
  if (vitals.glucosa.trim()) parts.push(`Glucosa ${vitals.glucosa.trim()} mg/dL`);
  return parts.join(', ');
}

function formatJoinList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} y ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

function formatSingleChipText(
  chip: ClinicalChip,
  sel: ChipSelection,
  sex: Sex
): string {
  const baseRaw = sel.state === 'positive' ? chip.posText : chip.negText;
  const base = applyGenderAgreement(baseRaw.trim(), sex);
  const detail = sel.detail?.trim();
  if (sel.state === 'positive' && detail) {
    return `${base} (${detail})`;
  }
  return base;
}

function formatBodyFindingLine(finding: BodyFinding): string {
  const zoneLabel = finding.subzone
    ? `${finding.regionName} (${finding.subzone})`
    : finding.regionName;

  if (finding.isNormal && finding.tags.length === 0 && !finding.note.trim()) {
    return `${zoneLabel}: sin alteraciones`;
  }

  const tagList = finding.tags.map((t) => t.toLowerCase());
  const details: string[] = [];

  if (tagList.length > 0) {
    let tagsText = formatJoinList(tagList);
    if (finding.severity) {
      tagsText += ` (${finding.severity})`;
    }
    details.push(tagsText);
  } else if (finding.severity) {
    details.push(`hallazgo ${finding.severity}`);
  }

  const freeNote = finding.note.trim();
  if (freeNote) {
    details.push(freeNote);
  }

  if (details.length === 0) {
    return `${zoneLabel}: evaluado`;
  }

  return `${zoneLabel}: ${details.join(' — ')}`;
}

function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function generateClinicalNote(
  patient: PatientInfo,
  chips: ClinicalChip[],
  chipSelections: Record<string, ChipSelection>,
  bodyFindings: Record<string, BodyFinding>,
  diagnosticImpression: string,
  format: NoteFormat
): string {
  // 1. Header / Demographics
  const patientName = patient.name.trim();
  const demoParts: string[] = [];
  if (patient.sex === 'femenino') demoParts.push('Paciente femenino');
  else if (patient.sex === 'masculino') demoParts.push('Paciente masculino');
  else demoParts.push('Paciente');

  if (format === 'narrativa' && patientName) {
    demoParts[0] = `${demoParts[0]} ${patientName}`;
  }

  const ageStr = formatAge(patient.age, patient.ageUnit);
  if (ageStr) {
    demoParts[0] = `${demoParts[0]} de ${ageStr}`;
  }

  if (format === 'narrativa' && patient.identifier.trim()) {
    demoParts[0] = `${demoParts[0]} [${patient.identifier.trim()}]`;
  }

  const admissionStr = formatAdmission(patient.admission, patient.sex);
  if (admissionStr) {
    demoParts.push(admissionStr);
  }

  const complaint = patient.chiefComplaint.trim();
  const dx = diagnosticImpression.trim();
  const hasDemographics =
    Boolean(patientName) ||
    Boolean(patient.sex) ||
    Boolean(ageStr) ||
    Boolean(admissionStr) ||
    Boolean(complaint) ||
    Boolean(patient.identifier.trim());

  // 2. Categorized chips
  const byCat: Record<ChipCategory, { pos: string[]; neg: string[] }> = {
    soporte: { pos: [], neg: [] },
    estado: { pos: [], neg: [] },
    antecedentes: { pos: [], neg: [] },
    sintomas: { pos: [], neg: [] },
    plan: { pos: [], neg: [] },
  };

  for (const chip of chips) {
    const sel = chipSelections[chip.id];
    if (!sel || sel.state === 'neutral') continue;
    const text = formatSingleChipText(chip, sel, patient.sex);
    if (!text) continue;
    if (sel.state === 'positive') {
      byCat[chip.category].pos.push(text);
    } else {
      byCat[chip.category].neg.push(text);
    }
  }

  const vitalsStr = formatVitals(patient.vitals);
  const bodyLines = Object.values(bodyFindings).map(formatBodyFindingLine);

  const hasAnything =
    hasDemographics ||
    Boolean(vitalsStr) ||
    Boolean(dx) ||
    bodyLines.length > 0 ||
    Object.values(byCat).some((c) => c.pos.length > 0 || c.neg.length > 0);

  if (!hasAnything) {
    return '';
  }

  if (format === 'estructurada') {
    const sections: string[] = [];

    // Identificación
    const presLines: string[] = [];
    if (patientName || patient.identifier.trim()) {
      const idParts: string[] = [];
      if (patientName) idParts.push(`Nombre: ${patientName}`);
      if (patient.identifier.trim()) idParts.push(patient.identifier.trim());
      presLines.push(idParts.join(' · '));
    }
    let introLine = demoParts.join(', ');
    if (complaint) {
      introLine += ` por ${complaint.charAt(0).toLowerCase() + complaint.slice(1)}`;
    }
    presLines.push(`${introLine}.`);
    sections.push(`PRESENTACIÓN:\n${presLines.join('\n')}`);

    // Antecedentes
    const appAll = [...byCat.antecedentes.pos, ...byCat.antecedentes.neg];
    if (appAll.length > 0) {
      sections.push(`ANTECEDENTES:\n${capitalize(appAll.join(', '))}.`);
    }

    // Padecimiento actual / Síntomas
    const sintAll = [...byCat.sintomas.pos, ...byCat.sintomas.neg];
    if (sintAll.length > 0) {
      sections.push(`CUADRO CLÍNICO:\n${capitalize(sintAll.join(', '))}.`);
    }

    // Estado general y soporte
    const statusAll = [
      ...byCat.estado.pos,
      ...byCat.soporte.pos,
      ...byCat.estado.neg,
      ...byCat.soporte.neg,
    ];
    if (statusAll.length > 0 || vitalsStr) {
      const lines: string[] = [];
      if (vitalsStr) lines.push(`Signos vitales: ${vitalsStr}.`);
      if (statusAll.length > 0) lines.push(`${capitalize(statusAll.join(', '))}.`);
      sections.push(`ESTADO ACTUAL Y SOPORTE:\n${lines.join('\n')}`);
    }

    // Exploración física por regiones
    if (bodyLines.length > 0) {
      const bullets = bodyLines.map((l) => `• ${l}`).join('\n');
      sections.push(`EXPLORACIÓN POR REGIONES:\n${bullets}`);
    }

    // Impresión diagnóstica
    if (dx) {
      sections.push(`IMPRESIÓN DIAGNÓSTICA:\n${dx}`);
    }

    // Plan
    const planAll = [...byCat.plan.pos, ...byCat.plan.neg];
    if (planAll.length > 0) {
      sections.push(`PLAN / CONDUCTA:\n${capitalize(planAll.join(', '))}.`);
    }

    return sections.join('\n\n');
  }

  // NARRATIVA FORMAT (Natural spoken patient presentation)
  const paragraphs: string[] = [];

  // Paragraph 1: Intro + Support + General State
  let p1 = demoParts.join(', ');
  if (complaint) {
    p1 += ` por ${complaint.charAt(0).toLowerCase() + complaint.slice(1)}`;
  }

  const immediateStatus = [...byCat.estado.pos, ...byCat.soporte.pos];
  const immediateNeg = [...byCat.estado.neg, ...byCat.soporte.neg];
  if (immediateStatus.length > 0) {
    p1 += `. Se encuentra ${formatJoinList(immediateStatus)}`;
  }
  if (immediateNeg.length > 0) {
    p1 +=
      immediateStatus.length > 0
        ? `; ${formatJoinList(immediateNeg)}`
        : `. Se encuentra ${formatJoinList(immediateNeg)}`;
  }
  p1 += '.';
  paragraphs.push(p1);

  // Paragraph 2: Antecedentes & Síntomas
  const p2Sentences: string[] = [];
  const appPos = byCat.antecedentes.pos;
  const appNeg = byCat.antecedentes.neg;
  if (appPos.length > 0 && appNeg.length > 0) {
    p2Sentences.push(
      `Antecedentes: ${appPos.join(', ')}; ${appNeg.join(', ')}.`
    );
  } else if (appPos.length > 0) {
    p2Sentences.push(`Antecedentes: ${appPos.join(', ')}.`);
  } else if (appNeg.length > 0) {
    p2Sentences.push(`${capitalize(appNeg.join(', '))}.`);
  }

  const sintPos = byCat.sintomas.pos;
  const sintNeg = byCat.sintomas.neg;
  if (sintPos.length > 0 && sintNeg.length > 0) {
    p2Sentences.push(
      `${capitalize(sintPos.join(', '))}; ${sintNeg.join(', ')}.`
    );
  } else if (sintPos.length > 0) {
    p2Sentences.push(`${capitalize(sintPos.join(', '))}.`);
  } else if (sintNeg.length > 0) {
    p2Sentences.push(`${capitalize(sintNeg.join(', '))}.`);
  }

  if (p2Sentences.length > 0) {
    paragraphs.push(p2Sentences.join(' '));
  }

  // Paragraph 3: Vitals + Body Map Findings
  const p3Sentences: string[] = [];
  if (vitalsStr) {
    p3Sentences.push(`Signos vitales: ${vitalsStr}.`);
  }
  if (bodyLines.length > 0) {
    p3Sentences.push(`Exploración física dirigida: ${bodyLines.join('; ')}.`);
  }
  if (p3Sentences.length > 0) {
    paragraphs.push(p3Sentences.join(' '));
  }

  // Paragraph 4: Impresión diagnóstica
  if (dx) {
    paragraphs.push(`Impresión diagnóstica:\n${dx}`);
  }

  // Paragraph 5: Plan
  const planAll = [...byCat.plan.pos, ...byCat.plan.neg];
  if (planAll.length > 0) {
    paragraphs.push(`Plan: ${planAll.join(', ')}.`);
  }

  return paragraphs.join('\n\n');
}
