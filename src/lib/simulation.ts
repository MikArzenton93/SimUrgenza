import { z } from "zod";

/** Schemi e tipi condivisi tra client e server (nessun import server-only). */

export const modeSchema = z.enum(["gruppo", "individuale"]);
export const difficultySchema = z.enum(["base", "intermedio", "avanzato"]);
export const settingSchema = z.enum(["pronto-soccorso", "territorio"]);

export const startInputSchema = z.object({
  mode: modeSchema,
  difficulty: difficultySchema,
  setting: settingSchema,
  focus: z.string().max(200).optional(),
});

export const vitalsSchema = z.object({
  heartRate: z.number(),
  systolic: z.number(),
  diastolic: z.number(),
  spo2: z.number(),
  respiratoryRate: z.number(),
  temperature: z.number(),
  gcs: z.number(),
  rhythm: z.string(),
});

export const clinicalCaseSchema = z.object({
  title: z.string(),
  patientName: z.string(),
  patientAge: z.number(),
  patientSex: z.string(),
  patientHistory: z.string(),
  presentation: z.string(),
  vitals: vitalsSchema,
  resources: z.array(z.string()),
  objectives: z.array(z.string()),
  idealCourse: z.array(z.string()),
  criticalActions: z.array(z.string()),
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

export const hintSchema = z.object({ hint: z.string() });

export const advanceInputSchema = z.object({
  clinicalCase: clinicalCaseSchema,
  vitals: vitalsSchema,
  history: z.array(turnHistorySchema).max(60),
  action: z.string().min(1).max(2000),
  totalMinutes: z.number(),
});

export const debriefInputSchema = z.object({
  clinicalCase: clinicalCaseSchema,
  history: z.array(turnHistorySchema).max(60),
  totalMinutes: z.number(),
});

export const hintInputSchema = z.object({
  clinicalCase: clinicalCaseSchema,
  vitals: vitalsSchema,
  history: z.array(turnHistorySchema).max(60),
});

export type Mode = z.infer<typeof modeSchema>;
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
export type HintInput = z.infer<typeof hintInputSchema>;

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Classificazione dei parametri vitali per il monitor (soglie didattiche per adulti). */
export type VitalKey =
  | "heartRate"
  | "systolic"
  | "spo2"
  | "respiratoryRate"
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
