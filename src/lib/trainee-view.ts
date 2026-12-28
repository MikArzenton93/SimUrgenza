import { z } from "zod";
import { buildEcgTrace } from "./ecg-trace";
import { buildPlethTrace } from "./monitor-waves";
import { sessionSoundPath } from "./session-rules";
import { ventilatorStateSchema, type VentilatorState } from "./ventilator";
import {
  debriefSchema,
  formatPatientSex,
  PHYSICAL_EXAM_STEPS,
  physicalExamSchema,
  type PhysicalExamStep,
  vitalsSchema,
  type ClinicalCase,
  type Condition,
  type Debrief,
  type Vitals,
} from "./simulation";

/** Ciò che i simulanti vedono: costruito solo da quanto il docente ha rivelato. */

export const VITAL_FIELDS = [
  "heartRate",
  "pressure",
  "spo2",
  "respiratoryRate",
  "etco2",
  "gcs",
  "temperature",
] as const;
export type VitalField = (typeof VITAL_FIELDS)[number];

export const MEDIA_KINDS = ["ecg", "rx", "ecografia", "tc", "altro"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];
export const MEDIA_KIND_LABEL: Record<MediaKind, string> = {
  ecg: "ECG",
  rx: "RX",
  ecografia: "Ecografia",
  tc: "TC",
  altro: "Altro",
};

export type SimEvent =
  | { id: number; type: "inizio"; narrative: string }
  | {
      id: number;
      type: "azione";
      action: string;
      /** Indicazione riservata del docente sull'andamento: mai inviata ai simulanti. */
      directive?: string;
      narrative: string;
      findings: string[];
      condition: Condition;
      minutesElapsed: number;
      instructorNote: string;
    }
  | { id: number; type: "messaggio"; text: string }
  /** Stato preparato dal docente e applicato al paziente: il nome resta riservato. */
  | { id: number; type: "stato"; name: string; narrative: string };

export interface MediaItem {
  id: string;
  kind: MediaKind;
  title: string;
  imageUrl: string;
  sourceUrl: string;
  /** Reperto atteso, visibile solo al docente. */
  note?: string;
  /** Autore e licenza, mostrati anche ai simulanti quando la fonte li richiede. */
  credit?: string;
}

export interface SoundItem {
  id: string;
  title: string;
  url: string;
  /** Se presente, i simulanti leggono questo al posto del titolo (che rivelerebbe il reperto). */
  traineeTitle?: string;
  /** Autore, fonte e licenza, mostrati ai simulanti durante l'ascolto. */
  credit?: string;
}

/** Un file (suono o immagine) è utilizzabile se è un indirizzo https oppure un file della raccolta ospitato dal sito. */
export function isPlayableSoundUrl(url: string): boolean {
  if (url.startsWith("/__l5e/assets-v1/")) return !url.includes("..");
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

export interface PlayingSound {
  soundId: string;
  loop: boolean;
  nonce: number;
}

export const revealKey = {
  presentation: "presentation",
  history: "history",
  narrative: (eventId: number) => `e${eventId}:n`,
  finding: (eventId: number, index: number) => `e${eventId}:f${index}`,
  message: (eventId: number) => `e${eventId}:m`,
  media: (mediaId: string) => `media:${mediaId}`,
  lab: (index: number) => `lab:${index}`,
  bloodGas: (index: number) => `gas:${index}`,
  exam: (step: PhysicalExamStep) => `exam:${step}`,
};

export interface SessionState {
  caseData: ClinicalCase;
  vitals: Vitals;
  totalMinutes: number;
  events: SimEvent[];
  /** Chiavi rivelate, nell'ordine in cui il docente le ha mostrate. */
  revealed: string[];
  visibleVitals: VitalField[];
  media: MediaItem[];
  spotlightId: string | null;
  sounds: SoundItem[];
  playing: PlayingSound | null;
  monitorBeep: boolean;
  debrief: Debrief | null;
  debriefShared: boolean;
  /** Ventilatore acceso dal docente; i simulanti lo vedono solo se `shown`. */
  ventilator?: (VentilatorState & { shown: boolean }) | null;
}

export const feedItemSchema = z.object({
  key: z.string().max(60),
  kind: z.enum(["presentazione", "anamnesi", "evoluzione", "reperto", "laboratorio", "emogas", "messaggio"]),
  text: z.string().max(6000),
  action: z.string().max(2000).optional(),
});

export const traineeViewSchema = z.object({
  patient: z.object({ name: z.string().max(200), age: z.number(), sex: z.string().max(40) }),
  minutes: z.number(),
  vitals: vitalsSchema.omit({ rhythm: true }).partial(),
  /** Curve già calcolate dal docente: il ritmo testuale non viene pubblicato. */
  waves: z
    .object({
      ecg: z.string().nullable(),
      pleth: z.string().nullable(),
    })
    .default({ ecg: null, pleth: null }),
  /** Esame obiettivo XABCDE: solo le voci rivelate. */
  exam: physicalExamSchema.partial(),
  feed: z.array(feedItemSchema).max(400),
  media: z
    .array(
      z.object({
        id: z.string().max(60),
        kind: z.enum(MEDIA_KINDS),
        title: z.string().max(200),
        // Indirizzo https oppure immagine della raccolta ospitata dal sito.
        imageUrl: z.string().max(1000).refine(isPlayableSoundUrl),
        sourceUrl: z.string().url().max(1000),
        credit: z.string().max(300).optional(),
      }),
    )
    .max(40),
  spotlightId: z.string().max(60).nullable(),
  sound: z
    .object({
      nonce: z.number(),
      title: z.string().max(200),
      // Suono della raccolta o https, oppure un suono caricato servito dal sito solo mentre è in riproduzione.
      url: z
        .string()
        .max(2000)
        .refine((url) => isPlayableSoundUrl(url) || sessionSoundPath(url) !== null),
      loop: z.boolean(),
      credit: z.string().max(300).optional(),
    })
    .nullable(),
  monitorBeep: z.boolean(),
  /** Presente solo mentre il docente mostra il ventilatore: i simulanti possono cambiarne le impostazioni. */
  ventilator: ventilatorStateSchema.nullable().default(null),
  debrief: z
    .object({
      title: z.string().max(300),
      totalMinutes: z.number(),
      idealCourse: z.array(z.string()),
      debrief: debriefSchema,
    })
    .nullable(),
});

export type FeedItem = z.infer<typeof feedItemSchema>;
export type TraineeView = z.infer<typeof traineeViewSchema>;

/** Ordine clinico dei referti, indipendente dall'ordine di rivelazione. */
export function orderResults(items: FeedItem[], kind: "laboratorio" | "emogas"): FeedItem[] {
  const groups = kind === "emogas"
    ? [/\bph\b/, /\bpa?o2\b/, /\bpa?co2\b/, /hco3|bicarbonat/, /\bbe\b|base excess|eccesso di basi/, /lattat/]
    : [
        /emocromo|emoglobin|\bhb\b|ematocrit|leucocit|globuli|piastrin|\bwbc\b|\brbc\b|\bplt\b|\bmcv\b|\bmch/,
        /creatinin|urea|azotemia|\bbun\b|egfr|funzione renale/,
        /ionemia|elettrolit|sodio|potassio|cloro|calcio|magnesio|fosfor|\bna\b|\bk\b|\bcl\b/,
        /funzione epatica|\bast\b|\balt\b|bilirubin|fosfatasi alcalina|\bggt\b|transaminas|albumin/,
        /coagulazione|\binr\b|aptt|\bpt\b|\bptt\b|fibrinogen|d.dimero/,
      ];
  const rank = (item: FeedItem) => {
    const text = item.text.toLowerCase().replaceAll("₂", "2").replaceAll("₃", "3");
    const index = groups.findIndex((pattern) => pattern.test(text));
    return index < 0 ? groups.length : index;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

export function buildTraineeView(state: SessionState): TraineeView {
  const available = new Map<string, FeedItem>();
  available.set(revealKey.presentation, {
    key: revealKey.presentation,
    kind: "presentazione",
    text: state.caseData.presentation,
  });
  available.set(revealKey.history, {
    key: revealKey.history,
    kind: "anamnesi",
    text: state.caseData.patientHistory,
  });
  (state.caseData.laboratoryResults ?? []).forEach((result, index) => {
    const key = revealKey.lab(index);
    available.set(key, { key, kind: "laboratorio", text: result });
  });
  (state.caseData.bloodGasResults ?? []).forEach((result, index) => {
    const key = revealKey.bloodGas(index);
    available.set(key, { key, kind: "emogas", text: result });
  });
  for (const event of state.events) {
    if (event.type === "azione") {
      const key = revealKey.narrative(event.id);
      available.set(key, { key, kind: "evoluzione", text: event.narrative, action: event.action });
      event.findings.forEach((finding, index) => {
        const findingKey = revealKey.finding(event.id, index);
        available.set(findingKey, { key: findingKey, kind: "reperto", text: finding });
      });
    } else if (event.type === "stato") {
      const key = revealKey.narrative(event.id);
      if (event.narrative.trim()) available.set(key, { key, kind: "evoluzione", text: event.narrative });
    } else if (event.type === "messaggio") {
      const key = revealKey.message(event.id);
      available.set(key, { key, kind: "messaggio", text: event.text });
    }
  }

  const feed: FeedItem[] = [];
  for (const key of state.revealed) {
    const item = available.get(key);
    if (item) feed.push(item);
  }

  const visible = new Set<VitalField>(state.visibleVitals);
  const vitals: TraineeView["vitals"] = {};
  if (visible.has("heartRate")) vitals.heartRate = state.vitals.heartRate;
  if (visible.has("pressure")) {
    vitals.systolic = state.vitals.systolic;
    vitals.diastolic = state.vitals.diastolic;
  }
  if (visible.has("spo2")) vitals.spo2 = state.vitals.spo2;
  if (visible.has("respiratoryRate")) vitals.respiratoryRate = state.vitals.respiratoryRate;
  if (visible.has("etco2") && state.vitals.etco2 !== undefined) vitals.etco2 = state.vitals.etco2;
  if (visible.has("gcs")) vitals.gcs = state.vitals.gcs;
  if (visible.has("temperature")) vitals.temperature = state.vitals.temperature;

  // La FC resta necessaria per le curve; il ritmo del docente non entra nella vista.
  const waves = {
    ecg: visible.has("heartRate") ? buildEcgTrace(state.vitals.rhythm, state.vitals.heartRate) : null,
    pleth:
      visible.has("spo2") && visible.has("heartRate")
        ? buildPlethTrace(state.vitals.rhythm, state.vitals.heartRate)
        : null,
  };

  const exam: TraineeView["exam"] = {};
  for (const step of PHYSICAL_EXAM_STEPS) {
    const text = state.caseData.physicalExam?.[step]?.trim();
    if (text && state.revealed.includes(revealKey.exam(step))) exam[step] = text;
  }

  // Al simulante arrivano solo titolo, immagine, fonte e crediti: mai il reperto atteso.
  const media = state.media
    .filter((m) => state.revealed.includes(revealKey.media(m.id)))
    .map((m) => ({
      id: m.id,
      kind: m.kind,
      title: m.title,
      imageUrl: m.imageUrl,
      sourceUrl: m.sourceUrl,
      ...(m.credit ? { credit: m.credit } : {}),
    }));
  const spotlightId = media.some((m) => m.id === state.spotlightId) ? state.spotlightId : null;

  const playingSound = state.playing
    ? state.sounds.find((s) => s.id === state.playing?.soundId)
    : undefined;

  return {
    patient: {
      name: state.caseData.patientName,
      age: state.caseData.patientAge,
      sex: formatPatientSex(state.caseData.patientSex),
    },
    minutes: state.totalMinutes,
    vitals,
    waves,
    exam,
    feed,
    media,
    spotlightId,
    sound:
      state.playing && playingSound
        ? {
            nonce: state.playing.nonce,
            title: playingSound.traineeTitle ?? playingSound.title,
            url: playingSound.url,
            loop: state.playing.loop,
            ...(playingSound.credit ? { credit: playingSound.credit } : {}),
          }
        : null,
    monitorBeep: state.monitorBeep && visible.has("heartRate"),
    ventilator:
      state.ventilator?.shown
        ? { support: state.ventilator.support, settings: state.ventilator.settings }
        : null,
    debrief:
      state.debrief && state.debriefShared
        ? {
            title: state.caseData.title,
            totalMinutes: state.totalMinutes,
            idealCourse: state.caseData.idealCourse,
            debrief: state.debrief,
          }
        : null,
  };
}
