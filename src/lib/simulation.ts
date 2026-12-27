import { z } from "zod";

export const patientSexSchema = z.enum(["Maschio", "Femmina"]);
export type PatientSex = z.infer<typeof patientSexSchema>;

/** Converte i valori dei casi già generati alla dicitura corrente. */
export function normalizePatientSex(value: string): PatientSex | null {
  switch (value.trim().toLowerCase()) {
    case "maschio":
    case "maschile":
    case "uomo":
    case "m":
      return "Maschio";
    case "femmina":
    case "femminile":
    case "donna":
    case "f":
      return "Femmina";
    default:
      return null;
  }
}

export function formatPatientSex(value: string): string {
  return normalizePatientSex(value) ?? value;
}

/** Schemi e tipi condivisi tra client e server (nessun import server-only). */

export const difficultySchema = z.enum(["base", "intermedio", "avanzato"]);
export const settingSchema = z.enum(["pronto-soccorso", "territorio"]);

export const startInputSchema = z.object({
  difficulty: difficultySchema,
  setting: settingSchema,
  focus: z.string().max(200).optional(),
});

export const imagingKindSchema = z.enum(["ecg", "rx", "ecografia", "tc", "altro"]);

export const preparedMediaSchema = z.object({
  kind: imagingKindSchema,
  title: z.string(),
  imageUrl: z.string().url(),
  sourceUrl: z.string().url(),
});
export type PreparedMedia = z.infer<typeof preparedMediaSchema>;

export const vitalsSchema = z.object({
  heartRate: z.number(),
  systolic: z.number(),
  diastolic: z.number(),
  spo2: z.number(),
  respiratoryRate: z.number(),
  etco2: z.number(),
  temperature: z.number(),
  gcs: z.number(),
  rhythm: z.string(),
});

export const clinicalCaseSchema = z.object({
  title: z.string(),
  patientName: z.string(),
  patientAge: z.number(),
  patientSex: patientSexSchema,
  patientHistory: z.string(),
  presentation: z.string(),
  laboratoryResults: z.array(z.string()).min(4).max(8),
  // Obbligatorio: lo schema strict del modello rifiuta le chiavi facoltative.
  bloodGasResults: z.array(z.string()).max(8),
  vitals: vitalsSchema,
  resources: z.array(z.string()),
  imagingSuggestions: z.array(
    z.object({
      kind: imagingKindSchema,
      description: z.string(),
      searchTerm: z.string(),
      sourceUrl: z.string().max(500).default(""),
    }),
  ),
  objectives: z.array(z.string()),
  idealCourse: z.array(z.string()),
  criticalActions: z.array(z.string()),
});

// I casi già aperti possono contenere la dicitura precedente.
// I casi aperti prima dell'introduzione dell'etCO₂ restano utilizzabili.
const vitalsInputSchema = vitalsSchema.extend({
  etco2: z.number().optional(),
});

const clinicalCaseInputSchema = clinicalCaseSchema.extend({
  patientSex: z.string().transform(formatPatientSex),
  vitals: vitalsInputSchema,
  laboratoryResults: z.array(z.string()).default([]),
  bloodGasResults: z.array(z.string()).default([]),
});

export const conditionSchema = z.enum([
  "stabile",
  "miglioramento",
  "peggioramento",
  "critico",
]);

export const turnResultSchema = z.object({
  narrative: z.string(),
  findings: z.array(z.string()),
  vitals: vitalsSchema,
  minutesElapsed: z.number(),
  condition: conditionSchema,
  patientDeceased: z.boolean(),
  caseConcluded: z.boolean(),
  conclusionReason: z.string(),
  instructorNote: z.string(),
});

export const turnHistorySchema = z.object({
  action: z.string(),
  narrative: z.string(),
  findings: z.array(z.string()),
  minutesElapsed: z.number(),
  condition: conditionSchema,
});

export const debriefSchema = z.object({
  score: z.number(),
  summary: z.string(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  missedCriticalActions: z.array(z.string()),
  teachingPoints: z.array(z.string()),
  references: z.array(z.string()),
});

export const advanceInputSchema = z.object({
  clinicalCase: clinicalCaseInputSchema,
  vitals: vitalsInputSchema,
  history: z.array(turnHistorySchema).max(60),
  action: z.string().min(1).max(2000),
  totalMinutes: z.number(),
});

export const debriefInputSchema = z.object({
  clinicalCase: clinicalCaseInputSchema,
  history: z.array(turnHistorySchema).max(60),
  totalMinutes: z.number(),
});

export type Difficulty = z.infer<typeof difficultySchema>;
export type Setting = z.infer<typeof settingSchema>;
export type StartInput = z.infer<typeof startInputSchema>;
export type Vitals = z.infer<typeof vitalsSchema>;
export type ClinicalCase = z.infer<typeof clinicalCaseSchema>;
export type Condition = z.infer<typeof conditionSchema>;
export type TurnResult = z.infer<typeof turnResultSchema>;
export type TurnHistory = z.infer<typeof turnHistorySchema>;
export type Debrief = z.infer<typeof debriefSchema>;
export type AdvanceInput = z.infer<typeof advanceInputSchema>;
export type DebriefInput = z.infer<typeof debriefInputSchema>;

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Classificazione dei parametri vitali per il monitor (soglie didattiche per adulti). */
export type VitalKey =
  | "heartRate"
  | "systolic"
  | "spo2"
  | "respiratoryRate"
  | "etco2"
  | "gcs"
  | "temperature";
export type VitalStatus = "normal" | "warning" | "critical";

interface VitalRule {
  criticalLow?: number;
  warningLow?: number;
  warningHigh?: number;
  criticalHigh?: number;
}

const vitalRules: Record<VitalKey, VitalRule> = {
  heartRate: { criticalLow: 40, warningLow: 50, warningHigh: 110, criticalHigh: 150 },
  systolic: { criticalLow: 80, warningLow: 90, warningHigh: 180, criticalHigh: 220 },
  spo2: { criticalLow: 88, warningLow: 94 },
  respiratoryRate: { criticalLow: 8, warningLow: 12, warningHigh: 24, criticalHigh: 36 },
  etco2: { criticalLow: 20, warningLow: 35, warningHigh: 45, criticalHigh: 60 },
  gcs: { criticalLow: 9, warningLow: 13 },
  temperature: { criticalLow: 34, warningLow: 36, warningHigh: 38, criticalHigh: 40 },
};

export function classifyVital(key: VitalKey, value: number): VitalStatus {
  const rule = vitalRules[key];
  if (rule.criticalLow !== undefined && value < rule.criticalLow) return "critical";
  if (rule.criticalHigh !== undefined && value > rule.criticalHigh) return "critical";
  if (rule.warningLow !== undefined && value < rule.warningLow) return "warning";
  if (rule.warningHigh !== undefined && value > rule.warningHigh) return "warning";
  return "normal";
}
