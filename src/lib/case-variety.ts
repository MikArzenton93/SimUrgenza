import { z } from "zod";

/**
 * Varietà dei casi generati: l'app sorteggia i vincoli del caso e ricorda gli ultimi casi,
 * così il modello riempie una cornice diversa ogni volta invece di proporre il quadro più tipico.
 */

export const recentCaseSchema = z.object({
  title: z.string().max(200),
  age: z.number(),
  sex: z.string().max(20),
  presentation: z.string().max(300),
});
export type RecentCase = z.infer<typeof recentCaseSchema>;

export const RECENT_CASES_LIMIT = 12;
export const recentCasesSchema = z.array(recentCaseSchema).max(RECENT_CASES_LIMIT);

type Difficulty = "base" | "intermedio" | "avanzato";
type Setting = "pronto-soccorso" | "territorio";

export interface CaseFrame {
  /** Assente quando il docente ha indicato un focus clinico. */
  areaClinica?: string;
  fasciaEta: string;
  sesso: "Maschio" | "Femmina";
  contesto: string;
  presentazione: string;
  comorbidita: string;
  fattoreComplicante: string;
  risorsaMancante: string;
  evoluzioneAttesa: string;
}

export const CLINICAL_AREAS = [
  "cardiovascolare",
  "respiratoria",
  "neurologica",
  "infettiva e sepsi",
  "metabolica ed endocrina",
  "tossicologica",
  "traumatica",
  "addominale e gastrointestinale",
  "allergica e anafilassi",
  "ambientale (caldo, freddo, annegamento, folgorazione)",
  "nefro-urologica ed elettrolitica",
  "ematologica ed emorragica",
  "ostetrico-ginecologica",
  "vascolare (aorta, embolia, ischemia acuta)",
] as const;

export const AGE_BANDS = ["18-30 anni", "31-45 anni", "46-60 anni", "61-75 anni", "76-92 anni"] as const;

export const CONTEXTS: Record<Setting, readonly string[]> = {
  "pronto-soccorso": [
    "arrivo in autonomia al triage",
    "portato dal 118 con preallerta",
    "portato dal 118 senza preallerta",
    "accompagnato da un familiare, di notte con personale ridotto",
    "inviato dal medico curante",
    "trasferito da una RSA",
    "peggioramento in sala d'attesa dopo un triage a bassa priorità",
    "Pronto Soccorso sovraffollato, unico box libero",
  ],
  territorio: [
    "abitazione al terzo piano senza ascensore",
    "strada urbana trafficata",
    "luogo di lavoro (cantiere o officina)",
    "RSA",
    "impianto sportivo",
    "locale pubblico affollato",
    "zona rurale lontana dall'ospedale",
    "abitazione di notte, paziente solo",
  ],
};

const PRESENTATIONS: Record<Difficulty, readonly string[]> = {
  base: ["tipica, da manuale"],
  intermedio: ["tipica", "atipica, con sintomi sfumati", "tipica ma con un elemento che distrae"],
  avanzato: [
    "atipica, con sintomi sfumati",
    "inizialmente fuorviante verso un'altra diagnosi",
    "paucisintomatica nonostante la gravità",
  ],
};

export const COMORBIDITIES = [
  "nessuna rilevante",
  "diabete mellito",
  "insufficienza renale cronica",
  "BPCO",
  "scompenso cardiaco cronico",
  "terapia anticoagulante orale",
  "immunodepressione",
  "obesità grave",
  "etilismo cronico",
  "decadimento cognitivo",
  "cardiopatia ischemica nota",
  "terapia con betabloccante",
] as const;

export const COMPLICATING_FACTORS = [
  "barriera linguistica",
  "paziente agitato e poco collaborante",
  "familiare ansioso che interferisce",
  "anamnesi non raccoglibile dal paziente",
  "allergia al farmaco di prima scelta",
  "accesso venoso difficile",
  "vie aeree prevedibilmente difficili",
  "rifiuto iniziale delle cure",
  "informazioni iniziali errate o incomplete",
] as const;

export const MISSING_RESOURCES: Record<Setting, readonly string[]> = {
  "pronto-soccorso": [
    "TC non disponibile per 30 minuti",
    "specialista reperibile fuori sede",
    "ecografo occupato in un altro box",
    "emocomponenti disponibili solo dopo 30 minuti",
    "nessun posto libero in terapia intensiva",
  ],
  territorio: [
    "elisoccorso non disponibile",
    "ospedale di riferimento a 40 minuti",
    "un solo soccorritore di supporto",
    "secondo mezzo in arrivo non prima di 15 minuti",
    "scorta di ossigeno limitata",
  ],
};

const EVOLUTIONS: Record<Difficulty, readonly string[]> = {
  base: ["risposta rapida al trattamento corretto", "stabile se trattato correttamente"],
  intermedio: [
    "stabile se trattato correttamente",
    "peggioramento se il trattamento ritarda",
    "peggioramento precoce nonostante il primo trattamento",
    "complicanza del trattamento da riconoscere",
  ],
  avanzato: [
    "peggioramento improvviso dopo una fase di apparente stabilità",
    "peggioramento precoce nonostante il primo trattamento",
    "seconda diagnosi concomitante che emerge durante il caso",
    "complicanza del trattamento da riconoscere",
    "rischio di arresto se il trattamento ritarda",
  ],
};

const NONE_FACTOR = "nessuno";
const NONE_RESOURCE = "nessuna";

function pick<T>(list: readonly T[], random: () => number): T {
  const index = Math.min(list.length - 1, Math.max(0, Math.floor(random() * list.length)));
  const item = list[index];
  if (item === undefined) throw new Error("Lista di vincoli vuota");
  return item;
}

/** Sorteggia la cornice del caso; `random` è iniettabile per i test. */
export function drawCaseFrame(
  input: { difficulty: Difficulty; setting: Setting; focus?: string | undefined },
  random: () => number = Math.random,
): CaseFrame {
  const hasFocus = Boolean(input.focus && input.focus.trim().length > 0);
  const base = input.difficulty === "base";
  return {
    ...(hasFocus ? {} : { areaClinica: pick(CLINICAL_AREAS, random) }),
    fasciaEta: pick(AGE_BANDS, random),
    sesso: random() < 0.5 ? "Maschio" : "Femmina",
    contesto: pick(CONTEXTS[input.setting], random),
    presentazione: pick(PRESENTATIONS[input.difficulty], random),
    comorbidita: pick(COMORBIDITIES, random),
    // Nei casi base nessun ostacolo aggiuntivo: il quadro resta lineare.
    fattoreComplicante: base ? NONE_FACTOR : pick([NONE_FACTOR, ...COMPLICATING_FACTORS], random),
    risorsaMancante: base ? NONE_RESOURCE : pick([NONE_RESOURCE, ...MISSING_RESOURCES[input.setting]], random),
    evoluzioneAttesa: pick(EVOLUTIONS[input.difficulty], random),
  };
}

export const VARIETY_RULE = `- "cornice" contiene i vincoli sorteggiati per questo caso: rispettali tutti (area clinica se presente, fascia d'età, sesso, contesto, tipo di presentazione, comorbidità, fattore complicante, risorsa mancante, evoluzione attesa) scegliendo una diagnosi realistica e coerente con essi. Se "focusClinico" è indicato e un vincolo è clinicamente incompatibile con esso, prevale il focus e adatti solo quel vincolo. La risorsa mancante non deve comparire in "resources"; fattore complicante ed evoluzione attesa vanno riflessi in presentazione, "idealCourse" e "criticalActions". Non sacrificare mai la coerenza clinica per rispettare la cornice.
- "casiRecentiDaNonRipetere" elenca gli ultimi casi generati: non riproporre la stessa diagnosi né la stessa combinazione di diagnosi, età e presentazione; scegli un quadro chiaramente diverso.`;

/** Parte della richiesta al modello che porta varietà: cornice e casi da non ripetere. */
export function varietyRequest(frame: CaseFrame, recent: RecentCase[] | undefined) {
  return {
    cornice: frame,
    ...(recent && recent.length > 0 ? { casiRecentiDaNonRipetere: recent } : {}),
  };
}

/** Aggiunge un caso in testa all'elenco dei recenti, senza doppioni e senza superare il limite. */
export function addRecentCase(
  list: RecentCase[],
  item: { title: string; patientAge: number; patientSex: string; presentation: string },
): RecentCase[] {
  const entry: RecentCase = {
    title: item.title.slice(0, 200),
    age: item.patientAge,
    sex: item.patientSex.slice(0, 20),
    presentation: item.presentation.slice(0, 300),
  };
  return [entry, ...list.filter((other) => other.title !== entry.title)].slice(0, RECENT_CASES_LIMIT);
}

const STORAGE_KEY = "simurgenza:casi-recenti";

/** Ultimi casi generati su questo dispositivo; elenco vuoto se non leggibile. */
export function readRecentCases(): RecentCase[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = z.array(recentCaseSchema).safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.slice(0, RECENT_CASES_LIMIT) : [];
  } catch {
    return [];
  }
}

export function rememberGeneratedCase(item: Parameters<typeof addRecentCase>[1]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(addRecentCase(readRecentCases(), item)));
  } catch {
    // Senza memoria locale la generazione funziona comunque, solo senza elenco anti-ripetizione.
  }
}
