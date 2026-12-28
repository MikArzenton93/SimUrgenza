import { COURSE_DIRECTIVE, type ComposedTurn, type Course } from "./quick-actions";

/** Evoluzioni del paziente che il docente programma sul timer del caso. */

export type TimedCourse = Exclude<Course, "auto">;

export type TimedStatus = "programmata" | "in-attesa" | "in-corso" | "applicata";

export interface TimedEvolution {
  id: number;
  /** Secondi di timer dopo i quali scatta. */
  atSeconds: number;
  course: TimedCourse;
  note: string;
  status: TimedStatus;
  /** Se presente, allo scadere si applica questo stato preparato dal docente al posto di un andamento. */
  stage?: { id: string; name: string };
}

/** Evoluzioni a tempo già previste dagli stati del caso. */
export function timedStages(
  stages: readonly { id: string; name: string; afterMinutes: number | null }[],
): TimedEvolution[] {
  return stages
    .filter((stage): stage is typeof stage & { afterMinutes: number } => stage.afterMinutes !== null)
    .map((stage, index) => ({
      id: index + 1,
      atSeconds: Math.round(stage.afterMinutes) * 60,
      course: "stabile" as const,
      note: "",
      status: "programmata" as const,
      stage: { id: stage.id, name: stage.name || "Stato senza nome" },
    }))
    .sort((a, b) => a.atSeconds - b.atSeconds || a.id - b.id);
}

export const TIMED_MINUTES_MAX = 180;
export const TIMED_NOTE_MAX = 150;

/** Minuti validi (1-180, interi) oppure null. */
export function parseTimedMinutes(value: string): number | null {
  const minutes = Number(value.replace(",", "."));
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > TIMED_MINUTES_MAX) return null;
  return Math.round(minutes);
}

export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

/** La prima evoluzione ancora programmata il cui tempo è arrivato. */
export function nextDueEvolution(list: TimedEvolution[], elapsedSeconds: number): TimedEvolution | null {
  const due = list
    .filter((item) => item.status === "programmata" && item.atSeconds <= elapsedSeconds)
    .sort((a, b) => a.atSeconds - b.atSeconds || a.id - b.id);
  return due[0] ?? null;
}

/** Testo visibile anche ai simulanti: non dice quale andamento ha scelto il docente. */
export const TIMED_ACTION = "Passa il tempo senza nuove azioni del team.";

/** Turno generato da un'evoluzione a tempo: l'andamento resta nell'indicazione riservata. */
export function composeTimedTurn(item: Pick<TimedEvolution, "atSeconds" | "course" | "note">): ComposedTurn {
  const note = item.note.trim().slice(0, TIMED_NOTE_MAX);
  const directive = [
    `Evoluzione programmata dal docente a ${formatClock(item.atSeconds)}.`,
    COURSE_DIRECTIVE[item.course],
    ...(note ? [`Dettagli: ${note}`] : []),
  ].join(" ");
  return { action: TIMED_ACTION, directive };
}
