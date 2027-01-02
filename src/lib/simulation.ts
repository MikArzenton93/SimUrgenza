import { z } from "zod";
import { EXAM_CATALOG_IDS } from "./exam-catalog";
import { recentCasesSchema } from "./case-variety";
import { ventilatorStateSchema } from "./ventilator";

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

/** Risparmio crediti: il docente chiede di far rispondere il modello gratuito. */
const saverField = { saver: z.boolean().optional() };

export const startInputSchema = z.object({
  ...saverField,
  difficulty: difficultySchema,
  setting: settingSchema,
  focus: z.string().max(200).optional(),
  /** Ultimi casi generati su questo dispositivo, da non ripetere. */
  recent: recentCasesSchema.optional(),
});

export const imagingKindSchema = z.enum(["ecg", "rx", "ecografia", "tc", "altro"]);

/** Esami che, quando richiesti dai simulanti, fanno comparire al docente il materiale pronto da mostrare. */
export const EXAM_KINDS = ["ecg", "emogas", "laboratorio", "rx", "ecografia", "tc"] as const;
export const examKindSchema = z.enum(EXAM_KINDS);
export type ExamKind = z.infer<typeof examKindSchema>;

/** Immagini scelte solo dalla raccolta verificata: il modello non può inventare indirizzi. */
const catalogIdSchema = z.enum(EXAM_CATALOG_IDS);

/** Esame obiettivo secondo lo schema XABCDE. */
export const PHYSICAL_EXAM_STEPS = ["x", "a", "b", "c", "d", "e"] as const;
export type PhysicalExamStep = (typeof PHYSICAL_EXAM_STEPS)[number];
export const PHYSICAL_EXAM_LABEL: Record<PhysicalExamStep, string> = {
  x: "Emorragie massive esterne",
  a: "Vie aeree",
  b: "Respiro",
  c: "Circolo",
  d: "Stato neurologico",
  e: "Esposizione",
};
export const physicalExamSchema = z.object({
  x: z.string(),
  a: z.string(),
  b: z.string(),
  c: z.string(),
  d: z.string(),
  e: z.string(),
});
export type PhysicalExam = z.infer<typeof physicalExamSchema>;
export const EMPTY_PHYSICAL_EXAM: PhysicalExam = { x: "", a: "", b: "", c: "", d: "", e: "" };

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
  physicalExam: physicalExamSchema,
  checklist: z.array(z.string()).min(5).max(12),
  quickOptions: z.array(z.string()).min(6).max(12),
  examMedia: z.array(catalogIdSchema).max(8),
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

/** Stato successivo del caso scritto dall'IA: stessi campi di uno stato, senza identificativo. */
export const stageDraftSchema = z.object({
  name: z.string(),
  description: z.string(),
  /** Minuti di timer dopo i quali lo stato scatta da solo; null se lo applica solo il docente. */
  afterMinutes: z.number().nullable(),
  vitals: vitalsSchema,
  physicalExam: physicalExamSchema,
  bloodGasResults: z.array(z.string()).max(8),
});
export type StageDraft = z.infer<typeof stageDraftSchema>;

export const STAGES_MAX = 8;

/** Stato del caso preparato dal docente (es. intermedio, avanzato): lo applica lui o il timer. */
export const caseStageSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().max(120),
  description: z.string().max(3000),
  afterMinutes: z.number().min(1).max(180).nullable().default(null),
  vitals: vitalsSchema,
  physicalExam: physicalExamSchema.default(EMPTY_PHYSICAL_EXAM),
  bloodGasResults: z.array(z.string().max(300)).max(12).default([]),
});
export type CaseStage = z.infer<typeof caseStageSchema>;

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
  // I casi aperti prima di checklist, opzioni rapide ed esame obiettivo restano utilizzabili.
  physicalExam: physicalExamSchema.default(EMPTY_PHYSICAL_EXAM),
  checklist: z.array(z.string()).default([]),
  quickOptions: z.array(z.string()).default([]),
  examMedia: z.array(z.string()).default([]),
  // Gli stati esistono solo nei casi preparati dal docente: i casi generati e quelli vecchi non ne hanno.
  stages: z.array(caseStageSchema).max(STAGES_MAX).default([]),
});

/** Bozza che l'assistente restituisce al docente: stessi campi del caso, limiti larghi per non tagliare ciò che ha scritto. */
export const assistedCaseSchema = clinicalCaseSchema.extend({
  checklist: z.array(z.string()).max(15),
  quickOptions: z.array(z.string()).max(15),
  laboratoryResults: z.array(z.string()).max(30),
  bloodGasResults: z.array(z.string()).max(10),
  stages: z.array(stageDraftSchema).max(6),
});
export const caseAssistResultSchema = z.object({ reply: z.string(), case: assistedCaseSchema });
export type CaseAssistResult = z.infer<typeof caseAssistResultSchema>;

const assistantMessageSchema = z.object({
  role: z.enum(["docente", "assistente"]),
  text: z.string().max(2000),
});
export type AssistantMessage = z.infer<typeof assistantMessageSchema>;

export const ASSIST_REQUEST_MAX = 1500;

export const caseAssistInputSchema = z.object({
  ...saverField,
  setting: settingSchema,
  clinicalCase: clinicalCaseInputSchema,
  messages: z.array(assistantMessageSchema).max(12).default([]),
  request: z.string().trim().min(2).max(ASSIST_REQUEST_MAX),
});

export const stageDraftInputSchema = z.object({
  ...saverField,
  setting: settingSchema,
  clinicalCase: clinicalCaseInputSchema,
  request: z.string().trim().min(2).max(ASSIST_REQUEST_MAX),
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
  physicalExam: physicalExamSchema,
  performedExams: z.array(examKindSchema),
  examMedia: z.array(catalogIdSchema).max(4),
  bloodGas: z.array(z.string()).max(8),
  completedChecklist: z.array(z.number()),
  nextOptions: z.array(z.string()).max(10),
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
  ...saverField,
  /** Scenario: nel preospedaliero valgono anche PHTLS, ITLS e AMLS. */
  setting: settingSchema.optional(),
  clinicalCase: clinicalCaseInputSchema,
  vitals: vitalsInputSchema,
  history: z.array(turnHistorySchema).max(60),
  action: z.string().min(1).max(2000),
  /** Indicazione riservata del docente sull'andamento: non viene mai mostrata ai simulanti. */
  directive: z.string().max(300).optional(),
  /** Voci della checklist già spuntate (indici). */
  checklistDone: z.array(z.number()).max(20).default([]),
  totalMinutes: z.number(),
  /** Ventilatore attivo sul paziente: l'evoluzione tiene conto delle impostazioni. */
  ventilator: ventilatorStateSchema.optional(),
});

export const debriefInputSchema = z.object({
  ...saverField,
  setting: settingSchema.optional(),
  clinicalCase: clinicalCaseInputSchema,
  history: z.array(turnHistorySchema).max(60),
  totalMinutes: z.number(),
});

export type Difficulty = z.infer<typeof difficultySchema>;
export type Setting = z.infer<typeof settingSchema>;
export type StartInput = z.infer<typeof startInputSchema>;
export type Vitals = z.infer<typeof vitalsSchema>;
export type ClinicalCase = z.infer<typeof clinicalCaseSchema> & { stages?: CaseStage[] };
export type CaseAssistInput = z.infer<typeof caseAssistInputSchema>;
export type StageDraftInput = z.infer<typeof stageDraftInputSchema>;
export type Condition = z.infer<typeof conditionSchema>;
export type TurnResult = z.infer<typeof turnResultSchema>;
export type TurnHistory = z.infer<typeof turnHistorySchema>;
export type Debrief = z.infer<typeof debriefSchema>;
export type AdvanceInput = z.infer<typeof advanceInputSchema>;
export type DebriefInput = z.infer<typeof debriefInputSchema>;

/** Caso vuoto da cui il docente parte per scriverne uno a mano. */
export function emptyCase(): ClinicalCase {
  return {
    title: "",
    patientName: "",
    patientAge: 60,
    patientSex: "Maschio",
    patientHistory: "",
    presentation: "",
    physicalExam: { ...EMPTY_PHYSICAL_EXAM },
    checklist: [],
    quickOptions: [],
    examMedia: [],
    laboratoryResults: [],
    bloodGasResults: [],
    vitals: {
      heartRate: 80,
      systolic: 120,
      diastolic: 80,
      spo2: 98,
      respiratoryRate: 16,
      etco2: 38,
      temperature: 36.5,
      gcs: 15,
      rhythm: "Ritmo sinusale",
    },
    resources: [],
    imagingSuggestions: [],
    objectives: [],
    idealCourse: [],
    criticalActions: [],
  };
}

/** Legge un caso salvato; restituisce null se il contenuto non è un caso valido. */
export function parseStoredCase(value: unknown): ClinicalCase | null {
  const parsed = clinicalCaseInputSchema.safeParse(value);
  if (!parsed.success) return null;
  const { stages, ...data } = parsed.data;
  const catalogIds: readonly string[] = EXAM_CATALOG_IDS;
  return {
    ...data,
    patientSex: normalizePatientSex(data.patientSex) ?? "Maschio",
    examMedia: data.examMedia.filter((id): id is z.infer<typeof catalogIdSchema> =>
      catalogIds.includes(id),
    ),
    vitals: { ...data.vitals, etco2: data.vitals.etco2 ?? 38 },
    // Un caso senza stati torna identico a come è stato salvato.
    ...(stages.length > 0 ? { stages } : {}),
  };
}

/**
 * `fallback` segnala al solo docente che ha risposto il modello gratuito; `saverMissed` che il
 * risparmio crediti era acceso ma la richiesta è passata dai crediti Lovable.
 */
export type ApiResult<T> =
  | { ok: true; data: T; fallback?: true; saverMissed?: true }
  | { ok: false; error: string };

/** Avviso per il docente dopo una generazione con il modello di riserva; mai inviato ai simulanti. */
export const FALLBACK_NOTICE =
  "Generato con modello gratuito di riserva (crediti IA esauriti o troppe richieste): verifica il contenuto prima di mostrarlo ai simulanti.";

/** Avvisi del risparmio crediti, solo per il docente. */
export const SAVER_NOTICE =
  "Generato con Gemini gratuito (risparmio crediti attivo): verifica il contenuto prima di mostrarlo ai simulanti.";
export const SAVER_MISSED_NOTICE =
  "Gemini gratuito non ha potuto rispondere all'ultima richiesta: sono stati usati i crediti Lovable.";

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
