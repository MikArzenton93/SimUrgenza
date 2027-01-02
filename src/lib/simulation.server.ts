import { streamResponse, GatewayError, PaymentRequiredError } from "@lovable.dev/ai-gateway";
import type { z } from "zod";
import { z as zod } from "zod";
import {
  clinicalCaseSchema,
  turnResultSchema,
  debriefSchema,
  caseAssistResultSchema,
  stageDraftSchema,
  type CaseAssistInput,
  type CaseAssistResult,
  type StageDraft,
  type StageDraftInput,
  type ApiResult,
  type ClinicalCase,
  type TurnResult,
  type Debrief,
  type StartInput,
  type AdvanceInput,
  type DebriefInput,
} from "./simulation";
import { EXAM_CATALOG } from "./exam-catalog";
import { describeVentilator } from "./ventilator";
import { drawCaseFrame, varietyRequest, VARIETY_RULE } from "./case-variety";
import { GeminiFallbackError, generateWithGemini, type GeminiFailure } from "./gemini-fallback.server";
import { caseForDebrief, caseForTurn, historyForDebrief, historyForTurn } from "./ai-context";

const MODEL = "openai/gpt-6-astra" as const;

const GUIDELINES =
  "Attieniti alle linee guida più accreditate e aggiornate: 2025 AHA Guidelines for CPR and ECC (Circulation), 2023 ESC Guidelines for the management of acute coronary syndromes, 2025 ESC Guidelines for miocardite e pericardite, ACEP Clinical Policies, e le altre linee guida internazionali pertinenti (es. Surviving Sepsis Campaign, GINA, GOLD, linee guida trauma) quando servono. Non inventare riferimenti bibliografici né dosaggi: usa dosaggi e condotte standard da linee guida.";

const PREHOSPITAL_GUIDELINES =
  "Scenario preospedaliero: applica inoltre PHTLS (Prehospital Trauma Life Support, NAEMT, 10ª edizione), ITLS (ITLS Course Manual for Emergency Care Providers, 1ª edizione 2025, che sostituisce la 9ª edizione), AMLS (Advanced Medical Life Support, NAEMT, 4ª edizione) per i quadri medici ed ERC Guidelines 2025 per la rianimazione. Principi da rispettare: sicurezza della scena e dinamica dell'evento; valutazione primaria con controllo immediato delle emorragie massive prima di vie aeree, respiro e circolo (XABCDE nel PHTLS, CABC nell'ITLS); trattare subito i pericoli per la vita man mano che vengono identificati; ridurre i tempi sulla scena e non ritardare il trasporto verso l'ospedale adeguato secondo i criteri di triage sul campo; somministrazione ridotta di cristalloidi; prevenire ipossia e ipotensione nel trauma cranico. Sulla scena sono disponibili solo le risorse di un'ambulanza medicalizzata: TC, RX e laboratorio centrale arrivano solo dopo l'ingresso in ospedale.";

function guidelinesFor(setting: StartInput["setting"] | undefined): string {
  return setting === "territorio" ? `${GUIDELINES} ${PREHOSPITAL_GUIDELINES}` : GUIDELINES;
}

type StructuredOptions<S extends zod.ZodType> = {
  name: string;
  instructions: string;
  input: string;
  schema: S;
};

/** Motivi per cui il gateway non ha servito la richiesta e la riserva può subentrare. */
type FallbackReason = "payment_required" | "rate_limited";

/** La riserva gratuita è fallita dopo che il gateway aveva rifiutato la richiesta per `reason`. */
class FallbackFailedError extends Error {
  constructor(
    readonly reason: FallbackReason,
    readonly failure: GeminiFallbackError["failure"],
  ) {
    super(`Fallback failed (${failure}) after gateway ${reason}`);
    this.name = "FallbackFailedError";
  }
}

function fallbackReason(err: unknown): FallbackReason | null {
  if (!(err instanceof GatewayError)) return null;
  return err.code === "payment_required" || err.code === "rate_limited" ? err.code : null;
}

type Generated<T> = { data: T; fallback: boolean; saverMissed: boolean };

/**
 * Prova il gateway Lovable; solo se rifiuta per crediti esauriti o troppe richieste, e
 * `GEMINI_API_KEY` è configurata, ripete la stessa richiesta una volta sul modello gratuito.
 * Con `saver` (risparmio crediti scelto dal docente) l'ordine si inverte: prima il modello
 * gratuito, e il gateway solo se quello non riesce a rispondere.
 */
async function generateStructured<S extends zod.ZodType>(
  options: StructuredOptions<S>,
  saver = false,
): Promise<Generated<z.infer<S>>> {
  const jsonSchema = zod.toJSONSchema(options.schema) as Record<string, unknown>;
  delete jsonSchema["$schema"];
  const apiKey = process.env["GEMINI_API_KEY"];
  const withGemini = (key: string) =>
    generateWithGemini({
      apiKey: key,
      instructions: options.instructions,
      input: options.input,
      jsonSchema,
      schema: options.schema,
    });

  // Esito del modello gratuito se è già stato provato per primo: non va richiamato una seconda volta.
  let saverFailure: GeminiFailure | "invalid" | null = null;
  if (saver && apiKey) {
    try {
      return { data: await withGemini(apiKey), fallback: true, saverMissed: false };
    } catch (err) {
      if (err instanceof GeminiFallbackError) saverFailure = err.failure;
      else if (err instanceof zod.ZodError) saverFailure = "invalid";
      else throw err;
    }
  }

  try {
    // Interruttore di prova, solo lato server: simula i crediti esauriti senza chiamare il gateway.
    if (import.meta.env.DEV && process.env["AI_FALLBACK_TEST"] === "1") {
      throw new PaymentRequiredError("Simulated: credits exhausted");
    }
    return { data: await generateWithGateway(options, jsonSchema), fallback: false, saverMissed: saver };
  } catch (err) {
    const reason = fallbackReason(err);
    if (!reason || !apiKey || saverFailure === "invalid") throw err;
    if (saverFailure) throw new FallbackFailedError(reason, saverFailure);
    try {
      return { data: await withGemini(apiKey), fallback: true, saverMissed: false };
    } catch (fallbackErr) {
      if (fallbackErr instanceof GeminiFallbackError) {
        throw new FallbackFailedError(reason, fallbackErr.failure);
      }
      throw fallbackErr;
    }
  }
}

function okResult<T>(result: Generated<T>): ApiResult<T> {
  return {
    ok: true,
    data: result.data,
    ...(result.fallback ? { fallback: true as const } : {}),
    ...(result.saverMissed ? { saverMissed: true as const } : {}),
  };
}

async function generateWithGateway<S extends zod.ZodType>(
  options: StructuredOptions<S>,
  jsonSchema: Record<string, unknown>,
): Promise<z.infer<S>> {
  const stream = await streamResponse({
    model: MODEL,
    instructions: options.instructions,
    input: options.input,
    text: {
      format: {
        type: "json_schema",
        name: options.name,
        schema: jsonSchema,
        strict: true,
      },
    },
  });

  let text = "";
  let completed = false;
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") {
      text += event.delta;
    } else if (event.type === "response.completed") {
      completed = true;
    } else if (event.type === "response.incomplete") {
      const reason = event.response.incomplete_details?.reason;
      if (reason === "content_filter") {
        throw new Error(
          "Il contenuto è stato bloccato dai filtri di sicurezza. Riformula l'azione e riprova.",
        );
      }
      throw new Error("La generazione è stata interrotta prima del completamento. Riprova.");
    }
  }

  if (!completed) {
    throw new Error("Risposta incompleta dal modello. Riprova.");
  }
  return options.schema.parse(JSON.parse(text));
}

function fallbackFailedMessage(err: FallbackFailedError): string {
  const gateway =
    err.reason === "payment_required"
      ? "I crediti per l'intelligenza artificiale sono esauriti"
      : "Il servizio principale ha ricevuto troppe richieste";
  switch (err.failure) {
    case "quota":
      return `${gateway} e anche la quota gratuita del modello di riserva (richieste al minuto o al giorno) è esaurita. Attendi un minuto e riprova; se non basta, controlla il rinnovo della quota giornaliera in Google AI Studio, oppure ricarica i crediti.`;
    case "schema":
      return `${gateway} e il modello di riserva non supporta lo schema JSON rigido di questa richiesta. Non è stata accettata alcuna risposta: ricarica i crediti per usare il servizio principale.`;
    case "key":
      return `${gateway} e la chiave del modello di riserva non è valida o non è abilitata: controllala nei segreti del progetto.`;
    case "blocked":
      return `${gateway} e il modello di riserva ha bloccato il contenuto con i suoi filtri di sicurezza. Riformula e riprova.`;
    default:
      return `${gateway} e il modello di riserva non è disponibile al momento. Riprova tra poco.`;
  }
}

function friendlyError(err: unknown): string {
  if (err instanceof FallbackFailedError) return fallbackFailedMessage(err);
  if (err instanceof GatewayError) {
    switch (err.code) {
      case "configuration_error":
      case "authentication_error":
        return "Il servizio di intelligenza artificiale non è configurato correttamente.";
      case "payment_required":
        return "I crediti per l'intelligenza artificiale sono esauriti: ricaricali per continuare.";
      case "rate_limited":
        return "Troppe richieste in questo momento: attendi qualche secondo e riprova.";
      default:
        return "Il servizio di intelligenza artificiale non è disponibile al momento. Riprova.";
    }
  }
  if (err instanceof zod.ZodError) {
    return "Il modello ha restituito una risposta non valida. Riprova.";
  }
  if (err instanceof Error) return err.message;
  return "Si è verificato un errore imprevisto. Riprova.";
}

const DIFFICULTY_TEXT: Record<StartInput["difficulty"], string> = {
  base: "quadro clinico tipico e relativamente stabile, adatto ai primi anni di specializzazione",
  intermedio:
    "presentazione sfumata, comorbidità e possibile peggioramento se il trattamento ritarda",
  avanzato:
    "quadro complesso o subdolamente grave, evoluzione rapida, rischio di arresto se non trattato tempestivamente",
};

/** Elenco della raccolta verificata: il modello sceglie solo tra questi identificativi. */
const CATALOG_TEXT = EXAM_CATALOG.map((entry) => `${entry.id} — ${entry.kind} — ${entry.finding}`).join("\n");

const CATALOG_RULE = `Raccolta di immagini verificate (identificativo — tipo — reperto):
${CATALOG_TEXT}`;

/** Regole sui campi del caso, comuni alla generazione e all'assistente dei casi manuali. */
const CASE_FIELD_RULES = `- Il caso deve essere fisiologicamente coerente: parametri vitali, anamnesi e reperti devono essere compatibili tra loro e con il quadro clinico scelto.
- "presentation" descrive in 3-6 frasi ciò che i simulanti osservano all'arrivo del paziente (aspetto, sintomi riferiti, primi reperti): NON rivelare la diagnosi.
- "physicalExam" è l'esame obiettivo iniziale secondo XABCDE, con reperti concreti e coerenti con il caso, 1-2 frasi telegrafiche per voce: "x" emorragie massive esterne, "a" vie aeree, "b" respiro (ispezione, auscultazione, lavoro respiratorio), "c" circolo (polsi, cute, refill, toni cardiaci, giugulari), "d" stato neurologico (coscienza, pupille, deficit, glicemia se nota), "e" esposizione (cute, temperatura, addome, arti, segni di trauma). Scrivi sempre ogni voce, anche se negativa (es. "Nessuna emorragia esterna visibile"). Solo reperti, mai la diagnosi.
- "checklist" elenca da 5 a 12 azioni attese in questo caso, in ordine cronologico, ciascuna spuntabile dal docente quando i simulanti la eseguono: voci brevi (massimo 10 parole), concrete e specifiche del caso (es. "ECG a 12 derivazioni entro 10 minuti", "ASA 300 mg per os"). Riservata al docente.
- "quickOptions" elenca da 6 a 12 azioni plausibili che i simulanti potrebbero scegliere nei primi minuti di questo caso, massimo 8 parole ciascuna: includi sia scelte corrette sia 2-3 scelte subottimali o errate ma realistiche, senza contrassegnarle. Non ripetere azioni generiche come ossigeno, accesso venoso, monitoraggio, ECG, emogas, RX, ecografia, laboratorio: sono già disponibili.
- "examMedia" elenca gli identificativi delle immagini della raccolta verificata che corrispondono a ciò che gli esami mostrerebbero in QUESTO paziente all'inizio del caso: un ECG, e una RX, un'ecografia o una TC quando pertinenti. Scegli solo immagini il cui reperto coincide con il caso (anche un esame normale, se è ciò che il paziente avrebbe); se nessuna è adatta per un esame, non inserirla. Non usare un'immagine con un reperto diverso.
- "resources" elenca esami e risorse disponibili nello scenario (es. ECG 12 derivazioni, emogas arterioso, RX torace, ecografia bedside, TAC, esami di laboratorio, presidi per vie aeree).
- "laboratoryResults" elenca da 4 a 8 risultati di laboratorio già disponibili, coerenti con il caso: ogni voce contiene esame, valore, unità e, se utile, range di riferimento. Se clinicamente pertinenti, includi pannelli opzionali come funzione epatica (AST, ALT, bilirubina, fosfatasi alcalina, GGT) e coagulazione (INR, aPTT, fibrinogeno, D-dimero), sempre con valori e unità; non aggiungerli se non utili. Non includere diagnosi o commenti.
- "bloodGasResults" elenca i valori dell'emogas (pH, PaO₂, PaCO₂, HCO₃⁻, lattati, BE, con unità) solo se l'emogas è clinicamente pertinente al caso; altrimenti lista vuota. Non ripetere questi valori in "laboratoryResults".
- "imagingSuggestions" elenca da 2 a 5 immagini diagnostiche che il docente potrà mostrare ai simulanti quando richiedono l'esame (ECG, RX, ecografia, TC): "description" dice in italiano cosa dovrebbe mostrare l'immagine in questo caso, "searchTerm" è un termine di ricerca breve IN INGLESE adatto a trovarla su Life in the Fast Lane (ECG) o Radiopaedia (imaging), es. "inferior STEMI", "tension pneumothorax". "sourceUrl" è l'URL https di una pagina LITFL reale e pertinente, se la conosci; altrimenti usa una stringa vuota. Non inventare URL. Riservato al docente.
- "objectives", "idealCourse" e "criticalActions" sono riservati al docente: obiettivi didattici, condotta ideale sintetica e azioni critiche attese.
- I parametri vitali iniziali devono riflettere la gravità del quadro; "rhythm" descrive il ritmo al monitor. "respiratoryRate" è la frequenza respiratoria (FR) in atti/min e "etco2" è la CO₂ teleespiratoria in mmHg: fornisci sempre entrambi, con valori coerenti con ventilazione e perfusione; il docente deciderà se mostrarli.
- "rhythm" (massimo 200 caratteri) deve essere coerente con l’ECG descritto nel caso: indica il ritmo esplicito (es. sinusale, fibrillazione atriale, flutter, tachicardia ventricolare, fibrillazione ventricolare, asistolia) e, solo se pertinenti alla singola derivazione monitorizzata, "QRS larghi", "sopraslivellamento ST", "sottoslivellamento ST", "onde T invertite". Non trasferire automaticamente al monitor alterazioni presenti solo in altre derivazioni dell’ECG a 12 derivazioni.`;

const CASE_STYLE_RULES = `- Per "objectives", "criticalActions", "idealCourse" e "resources": voci brevi e telegrafiche, massimo 12 parole ciascuna, senza ripetizioni.
- "patientSex" deve essere esattamente "Maschio" oppure "Femmina" (non "Maschile", "Femminile", "Uomo" o "Donna").`;

const STAGE_RULES = `- Uno stato descrive come si presenta il paziente in un momento successivo a quello iniziale (es. intermedio, avanzato), deciso dal docente.
- "name": massimo 6 parole, riservato al docente (es. "Shock scompensato").
- "description": 2-4 frasi su ciò che i simulanti osservano in quello stato, senza rivelare la diagnosi.
- "vitals": tutti i parametri in quello stato, coerenti con la descrizione e con il caso, compresi "rhythm", "respiratoryRate" ed "etco2".
- "physicalExam": l'esame obiettivo XABCDE completo in quello stato, 1-2 frasi telegrafiche per voce, solo reperti.
- "bloodGasResults": i valori dell'emogas in quello stato (pH, PaO₂, PaCO₂, HCO₃⁻, lattati, BE con unità), una voce per valore, se l'emogas è pertinente; altrimenti lista vuota.
- "afterMinutes": i minuti di timer dopo i quali lo stato deve scattare da solo, solo se il docente indica un tempo (numero intero tra 1 e 180); altrimenti null.`;

export async function generateCase(
  data: StartInput,
): Promise<ApiResult<ClinicalCase>> {
  const instructions = `Sei un docente esperto di medicina d'emergenza-urgenza che crea casi clinici per simulazioni con specializzandi. Genera un caso realistico, coerente e didatticamente utile, interamente in italiano.

Regole:
${CASE_FIELD_RULES}
- Pazienti adulti.
${VARIETY_RULE}
${CASE_STYLE_RULES} ${guidelinesFor(data.setting)}

${CATALOG_RULE}`;

  const input = JSON.stringify({
    richiesta: "Genera un nuovo caso clinico",
    contesto:
      data.setting === "pronto-soccorso"
        ? "DEA/Pronto Soccorso ospedaliero"
        : "intervento sul territorio con ambulanza medicalizzata",
    difficolta: DIFFICULTY_TEXT[data.difficulty],
    focusClinico:
      data.focus && data.focus.trim().length > 0
        ? data.focus
        : "scegli tu un quadro clinico realistico e didatticamente interessante, dentro l'area clinica della cornice",
    // Sorteggio a ogni richiesta: il modello riempie la cornice invece di scegliere il caso più tipico.
    ...varietyRequest(drawCaseFrame(data), data.recent),
  });

  try {
    const result = await generateStructured({
      name: "clinical_case",
      instructions,
      input,
      schema: clinicalCaseSchema,
    }, data.saver);
    return okResult(result);
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function generateTurn(data: AdvanceInput): Promise<ApiResult<TurnResult>> {
  const instructions = `Sei il motore di una simulazione clinica interattiva per specializzandi in emergenza-urgenza. Ricevi il caso, lo stato attuale del paziente, la cronologia e l'ultima azione dei simulanti (testo libero in italiano). Restituisci l'evoluzione realistica.

Regole:
- Interpreta l'azione in modo fisiologicamente realistico: trattamenti corretti migliorano il quadro in tempi plausibili; omissioni, ritardi o trattamenti errati lo peggiorano. Nessun miglioramento spontaneo immotivato.
- "narrative": descrivi in 2-6 frasi ciò che i simulanti osservano dopo l'azione (reperti, risposta del paziente, comunicazioni del personale). Non rivelare la diagnosi se non confermata dai reperti.
- "findings": elenca SOLO i risultati degli esami o rivalutazioni richiesti nell'azione, con valori realistici e coerenti; se nessun esame è richiesto, restituisci un array vuoto.
- "minutesElapsed": tempo simulato trascorso in questo turno (1-15 minuti), coerente con l'azione.
- "vitals": parametri aggiornati e coerenti con l'evoluzione, inclusi "rhythm", "respiratoryRate" (FR, atti/min) ed "etco2" (CO₂ teleespiratoria, mmHg).
- Aggiorna "rhythm" (massimo 200 caratteri) con ritmo esplicito ed eventuali "QRS larghi", "sopraslivellamento ST", "sottoslivellamento ST", "onde T invertite" solo se presenti nella singola derivazione monitorizzata: la traccia deve seguire l’evoluzione corrente, non un vecchio ECG.
- "condition": "miglioramento", "stabile", "peggioramento" o "critico" rispetto al turno precedente.
- Se l'azione non è una decisione clinica (es. una domanda), rispondi in modo utile e fai trascorrere pochi minuti.
- "caseConcluded": true solo quando il caso è ragionevolmente concluso (diagnosi e trattamento impostati, paziente stabilizzato con destinazione decisa, oppure decesso). In quel caso "conclusionReason" spiega l'esito in 1-2 frasi, altrimenti è una stringa vuota.
- "patientDeceased": true solo se il paziente muore in questo turno.
- "instructorNote": breve nota per il docente sulla qualità dell'azione (cosa è stato fatto bene, cosa manca), non rivolta ai simulanti.
- Se è presente "indicazioneDocente", l'evoluzione di questo turno DEVE seguirla (miglioramento, stabilità, peggioramento, criticità o arresto cardiaco), motivandola in modo clinicamente plausibile; non citare mai l'indicazione nei testi. Se assente, decidi tu in base alle azioni.
- "nuovaAzione" può essere un elenco di voci spuntate separate da punto e virgola: trattale come azioni eseguite in questo turno.
- "physicalExam": l'esame obiettivo XABCDE aggiornato allo stato attuale del paziente dopo questo turno (stesse sei voci del caso, 1-2 frasi telegrafiche ciascuna); lascia invariato il testo delle voci che non cambiano.
- "performedExams": gli esami effettivamente eseguiti in questo turno tra "ecg" (ECG a 12 derivazioni), "emogas", "laboratorio", "rx", "ecografia", "tc"; array vuoto se nessuno.
- "examMedia": per ogni ECG, RX, ecografia o TC eseguito in questo turno, l'identificativo dell'immagine della raccolta verificata che corrisponde a ciò che l'esame mostra ORA in questo paziente (dopo l'evoluzione); preferisci le immagini già in "caso.examMedia" se il quadro non è cambiato. Se nessuna immagine ha il reperto giusto, non inserirne. Array vuoto se nessun esame di immagine è eseguito.
- "bloodGas": se in questo turno è eseguito un emogas, i valori attuali (pH, PaO₂, PaCO₂, HCO₃⁻, lattati, BE con unità), una voce per valore; riusa esattamente "caso.bloodGasResults" se il quadro non è cambiato. Altrimenti array vuoto. Non ripetere in "findings" i valori dell'emogas, il referto di ECG o immagini né i risultati di laboratorio già presenti in "caso.laboratoryResults": compariranno al docente come materiale pronto da mostrare.
- "completedChecklist": gli indici (da 0) delle voci di "caso.checklist" soddisfatte dalle azioni di questo turno e non ancora in "checklistGiaSpuntata".
- "nextOptions": da 4 a 8 azioni plausibili come prossimo passo nello stato attuale, massimo 8 parole ciascuna, con scelte corrette e 1-2 subottimali non contrassegnate; non ripetere azioni già eseguite né quelle generiche (ossigeno, accesso venoso, monitoraggio, ECG, emogas, RX, ecografia, laboratorio).
- "caso.stages", se presente, elenca gli stati che il docente ha preparato per questo paziente: sono solo il suo piano. Non portarci il paziente di tua iniziativa, ma quando la cronologia dice che il docente ha portato il paziente a uno stato, prosegui da lì.
- Se è presente "ventilatore", il paziente è ventilato con quelle impostazioni: l'evoluzione ne tiene conto con effetti fisiologicamente coerenti su SpO₂, etCO₂, frequenza respiratoria, emogas, emodinamica e quadro clinico (es. FiO₂ e PEEP sull'ossigenazione; supporto, volume corrente e frequenza su ventilazione e PaCO₂; PEEP o pressioni elevate su ritorno venoso e pressione arteriosa; volumi o pressioni eccessive su barotrauma; intolleranza, perdite o asincronia in NIV). Impostazioni inadeguate peggiorano il quadro, impostazioni corrette lo migliorano in tempi plausibili. Nella narrazione descrivi ciò che il team osserva, senza giudicare le impostazioni.
- Tutti i testi in italiano. ${guidelinesFor(data.setting)}

${CATALOG_RULE}`;

  const input = JSON.stringify({
    ...(data.setting === "territorio" ? { contesto: "intervento preospedaliero con ambulanza medicalizzata" } : {}),
    caso: caseForTurn(data.clinicalCase),
    ...(data.ventilator ? { ventilatore: describeVentilator(data.ventilator) } : {}),
    checklistGiaSpuntata: data.checklistDone,
    ...(data.directive ? { indicazioneDocente: data.directive } : {}),
    parametriAttuali: data.vitals,
    minutiTotaliTrascorsi: data.totalMinutes,
    cronologia: historyForTurn(data.history),
    nuovaAzione: data.action,
  });

  try {
    const result = await generateStructured({
      name: "simulation_turn",
      instructions,
      input,
      schema: turnResultSchema,
    }, data.saver);
    return okResult(result);
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

const SETTING_TEXT: Record<StartInput["setting"], string> = {
  "pronto-soccorso": "DEA/Pronto Soccorso ospedaliero",
  territorio: "intervento sul territorio con ambulanza medicalizzata",
};

/** L'assistente compila o corregge la bozza di un caso manuale seguendo le richieste del docente. */
export async function assistCase(data: CaseAssistInput): Promise<ApiResult<CaseAssistResult>> {
  const instructions = `Sei un docente esperto di medicina d'emergenza-urgenza che aiuta un collega a scrivere un caso clinico per una simulazione con specializzandi. Ricevi la bozza attuale del caso (anche vuota o parziale), la conversazione precedente e la nuova richiesta del docente. Restituisci la bozza completa aggiornata e una breve risposta, tutto in italiano.

Come lavorare:
- Esegui la richiesta del docente. Conserva identici i campi già compilati che la richiesta non riguarda: non riscrivere, accorciare o riordinare ciò che il docente ha scritto.
- Compila in modo coerente i campi ancora vuoti; se la bozza è vuota scrivi l'intero caso. Dopo una modifica, riallinea solo ciò che diventerebbe incoerente (es. parametri, esame obiettivo, emogas).
- "reply": 1-3 frasi che dicono cosa hai scritto o cambiato. Se la richiesta è una domanda, rispondi in "reply" e restituisci la bozza invariata. Se la richiesta è ambigua, fai la scelta clinicamente più ragionevole e dichiarala.
- "stages": gli stati successivi a quello iniziale. Conserva quelli già presenti se la richiesta non li riguarda; aggiungili, cambiali o toglili solo quando il docente lo chiede. Il caso stesso è lo stato iniziale e non va ripetuto tra gli stati.
- Il paziente può essere pediatrico se il docente lo chiede.
- I limiti sul numero di voci valgono per ciò che scrivi tu: non tagliare le liste già scritte dal docente.

Regole sugli stati:
${STAGE_RULES}

Regole sui campi del caso:
${CASE_FIELD_RULES}
${CASE_STYLE_RULES} ${guidelinesFor(data.setting)}

${CATALOG_RULE}`;

  const input = JSON.stringify({
    contesto: SETTING_TEXT[data.setting],
    bozzaAttuale: data.clinicalCase,
    conversazione: data.messages,
    richiestaDelDocente: data.request,
  });

  try {
    const result = await generateStructured({
      name: "case_assistant",
      instructions,
      input,
      schema: caseAssistResultSchema,
    }, data.saver);
    return okResult(result);
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

/** Scrive un solo stato del caso a partire dalla frase del docente. */
export async function draftStage(data: StageDraftInput): Promise<ApiResult<StageDraft>> {
  const instructions = `Sei un docente esperto di medicina d'emergenza-urgenza. Ricevi un caso clinico per una simulazione, con gli stati già preparati, e la descrizione di un nuovo stato del paziente scritta dal docente. Scrivi quel solo stato, in italiano, fisiologicamente coerente con il caso e con l'evoluzione descritta.

Regole:
${STAGE_RULES}
- Parti dallo stato iniziale del caso, o dall'ultimo stato già presente se la richiesta ne è la continuazione, e cambia solo ciò che l'evoluzione descritta giustifica.
- Non inventare dosaggi né esiti di trattamenti non citati nella richiesta. ${guidelinesFor(data.setting)}`;

  const input = JSON.stringify({
    contesto: SETTING_TEXT[data.setting],
    caso: data.clinicalCase,
    nuovoStatoRichiesto: data.request,
  });

  try {
    const result = await generateStructured({
      name: "case_stage",
      instructions,
      input,
      schema: stageDraftSchema,
    }, data.saver);
    return okResult(result);
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function generateDebrief(data: DebriefInput): Promise<ApiResult<Debrief>> {
  const instructions = `Sei un docente di medicina d'emergenza-urgenza che valuta una simulazione appena conclusa. Valuta la condotta dei simulanti rispetto alla condotta ideale e alle azioni critiche del caso.

Regole:
- "score": voto complessivo da 0 a 10 (sono ammessi decimali), coerente con la valutazione.
- "summary": giudizio sintetico in 3-5 frasi.
- "strengths": da 2 a 6 punti di forza concreti emersi dalla cronologia.
- "improvements": da 2 a 6 aspetti da migliorare, specifici e costruttivi.
- "missedCriticalActions": azioni critiche omesse o eseguite in ritardo (array vuoto se nessuna).
- "teachingPoints": da 3 a 6 perle didattiche legate al caso.
- "references": linee guida REALI e pertinenti al caso, con anno e fonte (es. "2025 AHA Guidelines for CPR and ECC, Circulation"; "2023 ESC Guidelines for the management of acute coronary syndromes, European Heart Journal"). Non inventare riferimenti: se non sei certo di un documento specifico, cita solo la linea guida generale dell'ente.
- Tutto in italiano, tranne i titoli delle linee guida. ${guidelinesFor(data.setting)}`;

  const input = JSON.stringify({
    ...(data.setting === "territorio" ? { contesto: "intervento preospedaliero con ambulanza medicalizzata" } : {}),
    caso: caseForDebrief(data.clinicalCase),
    minutiTotali: data.totalMinutes,
    cronologia: historyForDebrief(data.history),
  });

  try {
    const result = await generateStructured({
      name: "simulation_debrief",
      instructions,
      input,
      schema: debriefSchema,
    }, data.saver);
    return okResult(result);
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}
