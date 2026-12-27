import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";
import type { z } from "zod";
import { z as zod } from "zod";
import {
  clinicalCaseSchema,
  turnResultSchema,
  debriefSchema,
  type ApiResult,
  type ClinicalCase,
  type TurnResult,
  type Debrief,
  type StartInput,
  type AdvanceInput,
  type DebriefInput,
  type PreparedMedia,
} from "./simulation";
import { isLitflUrl } from "./media-sources";
import { findLitflImages } from "./session.server";

const MODEL = "openai/gpt-6-astra" as const;

const GUIDELINES =
  "Attieniti alle linee guida più accreditate e aggiornate: 2025 AHA Guidelines for CPR and ECC (Circulation), 2023 ESC Guidelines for the management of acute coronary syndromes, 2025 ESC Guidelines for miocardite e pericardite, ACEP Clinical Policies, e le altre linee guida internazionali pertinenti (es. Surviving Sepsis Campaign, GINA, GOLD, linee guida trauma) quando servono. Non inventare riferimenti bibliografici né dosaggi: usa dosaggi e condotte standard da linee guida.";

async function generateStructured<S extends zod.ZodType>(options: {
  name: string;
  instructions: string;
  input: string;
  schema: S;
}): Promise<z.infer<S>> {
  const jsonSchema = zod.toJSONSchema(options.schema) as Record<string, unknown>;
  delete jsonSchema["$schema"];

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

function friendlyError(err: unknown): string {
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

async function prepareCaseMedia(
  suggestions: ClinicalCase["imagingSuggestions"],
): Promise<PreparedMedia[]> {
  const prepared = await Promise.all(
    suggestions.slice(0, 5).map(async (suggestion): Promise<PreparedMedia | null> => {
      const sourceUrl = suggestion.sourceUrl.trim();
      if (!isLitflUrl(sourceUrl)) return null;
      const page = await findLitflImages(sourceUrl);
      if (!page.ok) return null;
      const tokens = suggestion.searchTerm
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((token) => token.length > 3);
      const imageUrl =
        page.images.length === 1
          ? page.images[0]
          : page.images.find((url) => tokens.some((token) => url.toLowerCase().includes(token)));
      if (!imageUrl) return null;
      return {
        kind: suggestion.kind,
        title: suggestion.description,
        imageUrl,
        sourceUrl,
      };
    }),
  );
  return prepared.filter((item): item is PreparedMedia => item !== null);
}

export async function generateCase(
  data: StartInput,
): Promise<ApiResult<ClinicalCase & { preparedMedia: PreparedMedia[] }>> {
  const instructions = `Sei un docente esperto di medicina d'emergenza-urgenza che crea casi clinici per simulazioni con specializzandi. Genera un caso realistico, coerente e didatticamente utile, interamente in italiano.

Regole:
- Il caso deve essere fisiologicamente coerente: parametri vitali, anamnesi e reperti devono essere compatibili tra loro e con il quadro clinico scelto.
- "presentation" descrive in 3-6 frasi ciò che i simulanti osservano all'arrivo del paziente (aspetto, sintomi riferiti, primi reperti): NON rivelare la diagnosi.
- "resources" elenca esami e risorse disponibili nello scenario (es. ECG 12 derivazioni, emogas arterioso, RX torace, ecografia bedside, TAC, esami di laboratorio, presidi per vie aeree).
- "laboratoryResults" elenca da 4 a 8 risultati di laboratorio già disponibili, coerenti con il caso: ogni voce contiene esame, valore, unità e, se utile, range di riferimento. Non includere diagnosi o commenti.
- "bloodGasResults" elenca i valori dell'emogas (pH, PaO₂, PaCO₂, HCO₃⁻, lattati, BE, con unità) solo se l'emogas è clinicamente pertinente al caso; altrimenti lista vuota. Non ripetere questi valori in "laboratoryResults".
- "imagingSuggestions" elenca da 2 a 5 immagini diagnostiche che il docente potrà mostrare ai simulanti quando richiedono l'esame (ECG, RX, ecografia, TC): "description" dice in italiano cosa dovrebbe mostrare l'immagine in questo caso, "searchTerm" è un termine di ricerca breve IN INGLESE adatto a trovarla su Life in the Fast Lane (ECG) o Radiopaedia (imaging), es. "inferior STEMI", "tension pneumothorax". "sourceUrl" è l'URL https di una pagina LITFL reale e pertinente, se la conosci; altrimenti usa una stringa vuota. Non inventare URL. Riservato al docente.
- "objectives", "idealCourse" e "criticalActions" sono riservati al docente: obiettivi didattici, condotta ideale sintetica e azioni critiche attese.
- I parametri vitali iniziali devono riflettere la gravità del quadro; "rhythm" descrive il ritmo al monitor. "respiratoryRate" è la frequenza respiratoria (FR) in atti/min e "etco2" è la CO₂ teleespiratoria in mmHg: fornisci sempre entrambi, con valori coerenti con ventilazione e perfusione; il docente deciderà se mostrarli.
- "rhythm" (massimo 200 caratteri) deve essere coerente con l’ECG descritto nel caso: indica il ritmo esplicito (es. sinusale, fibrillazione atriale, flutter, tachicardia ventricolare, fibrillazione ventricolare, asistolia) e, solo se pertinenti alla singola derivazione monitorizzata, "QRS larghi", "sopraslivellamento ST", "sottoslivellamento ST", "onde T invertite". Non trasferire automaticamente al monitor alterazioni presenti solo in altre derivazioni dell’ECG a 12 derivazioni.
- Pazienti adulti.
- Per "objectives", "criticalActions", "idealCourse" e "resources": voci brevi e telegrafiche, massimo 12 parole ciascuna, senza ripetizioni.
- "patientSex" deve essere esattamente "Maschio" oppure "Femmina" (non "Maschile", "Femminile", "Uomo" o "Donna"). ${GUIDELINES}`;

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
        : "scegli tu un quadro clinico realistico e didatticamente interessante",
  });

  try {
    const result = await generateStructured({
      name: "clinical_case",
      instructions,
      input,
      schema: clinicalCaseSchema,
    });
    const preparedMedia = await prepareCaseMedia(result.imagingSuggestions);
    return { ok: true, data: { ...result, preparedMedia } };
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
- Tutti i testi in italiano. ${GUIDELINES}`;

  const input = JSON.stringify({
    caso: data.clinicalCase,
    parametriAttuali: data.vitals,
    minutiTotaliTrascorsi: data.totalMinutes,
    cronologia: data.history.slice(-15),
    nuovaAzione: data.action,
  });

  try {
    const result = await generateStructured({
      name: "simulation_turn",
      instructions,
      input,
      schema: turnResultSchema,
    });
    return { ok: true, data: result };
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
- Tutto in italiano, tranne i titoli delle linee guida. ${GUIDELINES}`;

  const input = JSON.stringify({
    caso: data.clinicalCase,
    minutiTotali: data.totalMinutes,
    cronologia: data.history,
  });

  try {
    const result = await generateStructured({
      name: "simulation_debrief",
      instructions,
      input,
      schema: debriefSchema,
    });
    return { ok: true, data: result };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}
