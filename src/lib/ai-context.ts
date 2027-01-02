import type { AdvanceInput, TurnHistory } from "./simulation";

/**
 * Ciò che si invia al modello a ogni richiesta: solo i campi del caso che le regole del
 * prompt usano, e la cronologia recente per intero con le azioni più vecchie riassunte.
 * Meno testo ripetuto a ogni turno significa meno crediti, senza cambiare prompt né schemi.
 */
type CaseInput = AdvanceInput["clinicalCase"];

/** Azioni più recenti inviate con la narrazione completa. */
export const FULL_TURNS = 6;
/** Azioni che il motore dei turni ricorda in tutto. */
export const TURN_MEMORY = 15;
const SHORT_NARRATIVE = 240;

function without(value: CaseInput, keys: readonly (keyof CaseInput)[]): Partial<CaseInput> {
  const hidden: readonly string[] = keys;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !hidden.includes(key)));
}

/** Il motore dei turni non usa le opzioni rapide iniziali né i suggerimenti di ricerca immagini. */
export function caseForTurn(value: CaseInput): Partial<CaseInput> {
  return without(value, ["quickOptions", "imagingSuggestions", ...(value.stages.length === 0 ? (["stages"] as const) : [])]);
}

/** Il debriefing valuta la condotta: non servono opzioni rapide, immagini né stati preparati. */
export function caseForDebrief(value: CaseInput): Partial<CaseInput> {
  return without(value, ["quickOptions", "imagingSuggestions", "examMedia", "stages"]);
}

/** Prima frase della narrazione, entro un limite: basta a ricordare l'esito di un'azione lontana. */
export function shortNarrative(text: string): string {
  const sentence = /^[\s\S]*?[.!?](?=\s|$)/.exec(text.trim())?.[0] ?? text.trim();
  return sentence.length > SHORT_NARRATIVE ? `${sentence.slice(0, SHORT_NARRATIVE - 1)}…` : sentence;
}

type CompactTurn = Omit<TurnHistory, "narrative"> & { narrative?: string };

/** Ultime azioni per intero; delle precedenti restano azione, esami, andamento e minuti. */
export function historyForTurn(history: TurnHistory[]): CompactTurn[] {
  const recent = history.slice(-TURN_MEMORY);
  const firstFull = Math.max(0, recent.length - FULL_TURNS);
  return recent.map((turn, index) => {
    if (index >= firstFull) return turn;
    const { narrative: _narrative, ...rest } = turn;
    return rest;
  });
}

/** Tutta la simulazione: le azioni più vecchie conservano solo la prima frase della narrazione. */
export function historyForDebrief(history: TurnHistory[]): TurnHistory[] {
  const firstFull = Math.max(0, history.length - FULL_TURNS);
  return history.map((turn, index) =>
    index >= firstFull ? turn : { ...turn, narrative: shortNarrative(turn.narrative) },
  );
}
