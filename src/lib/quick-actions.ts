/** Opzioni rapide con cui il docente riporta le azioni dei simulanti senza scriverle a mano. */

export interface QuickGroup {
  title: string;
  options: string[];
}

export const QUICK_GROUPS: QuickGroup[] = [
  {
    title: "Valutazione",
    options: [
      "Valutazione primaria XABCDE",
      "Monitoraggio (ECG, SpO₂, PA)",
      "Rivalutazione dei parametri vitali",
      "Anamnesi mirata (SAMPLE)",
      "Glicemia capillare",
    ],
  },
  {
    title: "Esami",
    options: [
      "ECG a 12 derivazioni",
      "Emogas arterioso",
      "Esami di laboratorio",
      "RX torace",
      "Ecografia bedside (POCUS)",
      "TC",
    ],
  },
  {
    title: "Trattamenti",
    options: [
      "Ossigeno",
      "Accesso venoso",
      "Bolo di cristalloidi ev",
      "Analgesia",
      "Controllo delle emorragie",
      "Gestione avanzata delle vie aeree",
      "RCP e defibrillazione secondo ALS",
      "Chiamata dello specialista",
    ],
  },
];

export const COURSES = ["auto", "miglioramento", "stabile", "peggioramento", "critico", "arresto"] as const;
export type Course = (typeof COURSES)[number];

export const COURSE_LABEL: Record<Course, string> = {
  auto: "Decide il simulatore",
  miglioramento: "Migliora",
  stabile: "Resta stabile",
  peggioramento: "Peggiora",
  critico: "Diventa critico",
  arresto: "Arresto cardiaco",
};

export const COURSE_DIRECTIVE: Record<Exclude<Course, "auto">, string> = {
  miglioramento: "Il paziente deve migliorare in questo turno.",
  stabile: "Il paziente deve restare stabile in questo turno.",
  peggioramento: "Il paziente deve peggiorare in questo turno.",
  critico: "Il paziente deve diventare critico in questo turno.",
  arresto: "Il paziente deve andare in arresto cardiaco in questo turno.",
};

const NO_ACTION = "Nessuna nuova azione: il team osserva il paziente.";

export interface ComposedTurn {
  /** Ciò che i simulanti hanno fatto: è il testo che può essere mostrato anche a loro. */
  action: string;
  /** Indicazione riservata sull'andamento; assente quando decide il simulatore. */
  directive?: string;
  /** Indici delle voci della checklist trasmesse con questo turno. */
  checklist?: number[];
}

/** Unisce voci spuntate e testo libero; restituisce null se non c'è nulla da inviare. */
export function composeTurn(input: { selected: string[]; note: string; course: Course }): ComposedTurn | null {
  const selected = Array.from(new Set(input.selected.map((item) => item.trim()).filter(Boolean)));
  const note = input.note.trim();
  if (selected.length === 0 && !note && input.course === "auto") return null;
  const parts = [...(selected.length > 0 ? [selected.join("; ")] : []), ...(note ? [note] : [])];
  const action = parts.length > 0 ? parts.join(". ") : NO_ACTION;
  return input.course === "auto" ? { action } : { action, directive: COURSE_DIRECTIVE[input.course] };
}
