import { examCatalogEntry } from "./exam-catalog";
import type { ClinicalCase, ExamKind } from "./simulation";
import { revealKey, type MediaItem, type MediaKind } from "./trainee-view";

/** Materiale di un esame richiesto dai simulanti, pronto per essere mostrato dal docente. */
export interface ReadyExam {
  id: string;
  kind: ExamKind;
  minute: number;
  /** Chiavi da rivelare; vuoto quando non c'è materiale pronto per questo esame. */
  keys: string[];
}

export const EXAM_LABEL: Record<ExamKind, string> = {
  ecg: "ECG",
  emogas: "Emogas",
  laboratorio: "Laboratorio",
  rx: "RX",
  ecografia: "Ecografia",
  tc: "TC",
};

const IMAGING: Partial<Record<ExamKind, MediaKind>> = {
  ecg: "ecg",
  rx: "rx",
  ecografia: "ecografia",
  tc: "tc",
};

export function catalogMediaId(catalogId: string): string {
  return `c:${catalogId}`;
}

/** Immagine della raccolta verificata: ai simulanti arriva un titolo neutro, la diagnosi resta al docente. */
export function catalogMediaItem(catalogId: string): MediaItem | null {
  const entry = examCatalogEntry(catalogId);
  if (!entry) return null;
  return {
    id: catalogMediaId(entry.id),
    kind: entry.kind,
    title: entry.traineeTitle,
    note: entry.finding,
    imageUrl: entry.imageUrl,
    sourceUrl: entry.sourceUrl,
    ...(entry.credit ? { credit: entry.credit } : {}),
  };
}

export interface ExamPlan {
  media: MediaItem[];
  bloodGasResults: string[];
  ready: ReadyExam[];
}

/** Decide quale materiale diventa «pronto da mostrare» per gli esami eseguiti in un turno. */
export function planExamMaterial(
  state: { caseData: ClinicalCase; media: MediaItem[]; revealed: string[]; minute: number },
  turn: { performedExams: ExamKind[]; examMedia: string[]; bloodGas: string[] },
): ExamPlan {
  const media = [...state.media];
  let bloodGasResults = state.caseData.bloodGasResults ?? [];
  const ready: ReadyExam[] = [];
  const hidden = (key: string) => !state.revealed.includes(key);

  for (const kind of Array.from(new Set(turn.performedExams))) {
    let keys: string[] = [];
    const mediaKind = IMAGING[kind];
    if (mediaKind) {
      const chosen = turn.examMedia
        .map(catalogMediaItem)
        .filter((item): item is MediaItem => item !== null && item.kind === mediaKind);
      for (const item of chosen) {
        if (!media.some((existing) => existing.id === item.id)) media.push(item);
      }
      // Senza un'immagine nuova si propone quella già preparata per il caso.
      const candidates = chosen.length > 0 ? chosen : media.filter((item) => item.kind === mediaKind);
      keys = candidates.map((item) => revealKey.media(item.id)).filter(hidden);
    } else if (kind === "emogas") {
      const values = turn.bloodGas.map((value) => value.trim()).filter(Boolean);
      const current = bloodGasResults;
      const anyShown = current.some((_, index) => !hidden(revealKey.bloodGas(index)));
      const unchanged = values.length === current.length && values.every((value, i) => value === current[i]);
      if (values.length === 0 || unchanged) {
        keys = current.map((_, index) => revealKey.bloodGas(index)).filter(hidden);
      } else if (!anyShown) {
        bloodGasResults = values;
        keys = values.map((_, index) => revealKey.bloodGas(index));
      } else {
        // Un emogas già mostrato non viene riscritto: il controllo si aggiunge con il suo tempo.
        bloodGasResults = [...current, ...values.map((value) => `T+${state.minute} min · ${value}`)];
        keys = values.map((_, index) => revealKey.bloodGas(current.length + index));
      }
    } else {
      keys = (state.caseData.laboratoryResults ?? []).map((_, index) => revealKey.lab(index)).filter(hidden);
    }
    ready.push({ id: `${kind}:${state.minute}:${ready.length}`, kind, minute: state.minute, keys });
  }
  return { media, bloodGasResults, ready };
}
