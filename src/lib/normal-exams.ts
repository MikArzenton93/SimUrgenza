import { catalogMediaItem } from "./exam-ready";
import type { ClinicalCase } from "./simulation";
import type { MediaItem } from "./trainee-view";

export const NORMAL_EXAM_LABELS = {
  laboratorio: "Laboratorio nella norma",
  emogas: "Emogas nella norma",
  rx: "RX torace normale",
  ecografia: "Ecografia polmonare normale",
} as const;
export type NormalExamKind = keyof typeof NORMAL_EXAM_LABELS;

// Valori esemplificativi per adulto: ABIM Laboratory Test Reference Ranges (2026).
export const NORMAL_RESULTS_SOURCE = "https://www.abim.org/media/e2wdwdqu/laboratory-reference-ranges.pdf";
export const NORMAL_LAB = [
  "Emoglobina 14,0 g/dL", "Ematocrito 42%", "MCV 90 fL",
  "Leucociti 7,0 ×10⁹/L", "Piastrine 250 ×10⁹/L",
  "Creatinina 0,9 mg/dL", "Azotemia (urea) 30 mg/dL",
  "Sodio 140 mmol/L", "Potassio 4,0 mmol/L", "Cloro 103 mmol/L",
  "Calcio totale 9,5 mg/dL", "Glicemia 90 mg/dL",
  "AST 22 U/L", "ALT 20 U/L", "Bilirubina totale 0,7 mg/dL",
  "Fosfatasi alcalina 75 U/L", "Albumina 4,2 g/dL",
  "INR 1,0", "aPTT 30 s", "Fibrinogeno 300 mg/dL",
];
export const NORMAL_GAS = [
  "pH 7,40", "PaO₂ 95 mmHg", "PaCO₂ 40 mmHg", "HCO₃⁻ 24 mmol/L",
  "BE 0 mmol/L", "Lattati 1,0 mmol/L", "SaO₂ 97%",
];

/** L'assenza di dati non prova la normalità: questi modelli si applicano solo su scelta del docente. */
export function canPrepareNormalExam(caseData: ClinicalCase, media: MediaItem[], kind: NormalExamKind): boolean {
  if (kind === "laboratorio" || kind === "emogas") {
    const field = kind === "laboratorio" ? "laboratoryResults" : "bloodGasResults";
    return caseData.patientAge >= 18 && (caseData[field] ?? []).length === 0;
  }
  return !media.some((item) => item.kind === kind);
}

export function prepareNormalExam(caseData: ClinicalCase, media: MediaItem[], kind: NormalExamKind) {
  if (!canPrepareNormalExam(caseData, media, kind)) return { caseData, media };
  if (kind === "laboratorio") return { caseData: { ...caseData, laboratoryResults: [...NORMAL_LAB] }, media };
  if (kind === "emogas") return { caseData: { ...caseData, bloodGasResults: [...NORMAL_GAS] }, media };
  const item = catalogMediaItem(kind === "rx" ? "rx-torace-normale" : "eco-polmone-normale");
  return { caseData, media: item ? [...media, item] : media };
}