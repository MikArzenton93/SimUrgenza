import { z } from "zod";

/**
 * Modello di riserva gratuito: usato solo quando il gateway Lovable rifiuta la richiesta
 * per crediti esauriti o troppe richieste. La via principale resta il gateway.
 */
export const GEMINI_FALLBACK_MODEL = "gemini-3.5-flash-lite";

const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_FALLBACK_MODEL}:generateContent`;

/** Tentativi che possono restituire una risposta non valida prima di arrendersi: il primo più una ripetizione. */
const MAX_ATTEMPTS = 2;

export type GeminiFailure = "quota" | "key" | "blocked" | "schema" | "unavailable";

/** Errore della riserva; il messaggio per il docente lo compone `friendlyError`. */
export class GeminiFallbackError extends Error {
  readonly failure: GeminiFailure;
  constructor(failure: GeminiFailure) {
    super(`Gemini fallback failed: ${failure}`);
    this.name = "GeminiFallbackError";
    this.failure = failure;
  }
}

// Valida anche la busta del servizio; non mostra mai il suo contenuto grezzo al docente.
const geminiResponseSchema = z.object({
  candidates: z.array(z.object({
    content: z.object({ parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })).optional() }).optional(),
    finishReason: z.string().optional(),
  })).optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});

type GeminiRequest<S extends z.ZodType> = {
  apiKey: string;
  instructions: string;
  input: string;
  /** Lo stesso schema JSON ricavato da zod che riceve il gateway. */
  jsonSchema: Record<string, unknown>;
  schema: S;
  fetchImpl?: typeof fetch;
};

async function callGemini<S extends z.ZodType>(request: GeminiRequest<S>): Promise<Response> {
  const doFetch = request.fetchImpl ?? fetch;
  try {
    return await doFetch(ENDPOINT, {
      method: "POST",
      // La chiave viaggia solo in un'intestazione, mai nell'indirizzo.
      headers: { "Content-Type": "application/json", "x-goog-api-key": request.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: request.instructions }] },
        contents: [{ role: "user", parts: [{ text: request.input }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseJsonSchema: request.jsonSchema,
        },
      }),
    });
  } catch {
    throw new GeminiFallbackError("unavailable");
  }
}

function failureFor(status: number): GeminiFailure {
  if (status === 400) return "schema";
  if (status === 429) return "quota";
  if (status === 401 || status === 403) return "key";
  return "unavailable";
}

/**
 * Ripete la richiesta su Gemini con lo stesso schema e valida la risposta con zod.
 * Una risposta non valida viene ritentata una sola volta; poi l'errore zod risale.
 */
export async function generateWithGemini<S extends z.ZodType>(request: GeminiRequest<S>): Promise<z.infer<S>> {
  let lastError: unknown = new GeminiFallbackError("unavailable");

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const response = await callGemini(request);
    if (!response.ok) {
      // Leggere solo per distinguere la chiave non valida; mai registrare il corpo,
      // che può contenere dati dell'utente o dettagli sensibili del servizio.
      const detail = response.status === 400 ? await response.text().catch(() => "") : "";
      if (response.status === 400 && /API_KEY_INVALID|api key/i.test(detail)) throw new GeminiFallbackError("key");
      throw new GeminiFallbackError(failureFor(response.status));
    }

    const parsed = geminiResponseSchema.safeParse(await response.json().catch(() => null));
    if (!parsed.success) throw new GeminiFallbackError("unavailable");
    const body = parsed.data;
    if (body.promptFeedback?.blockReason) throw new GeminiFallbackError("blocked");
    const candidate = body.candidates?.[0];
    if (candidate?.finishReason && ["SAFETY", "PROHIBITED_CONTENT", "RECITATION", "BLOCKLIST", "SPII"].includes(candidate.finishReason)) {
      throw new GeminiFallbackError("blocked");
    }
    if (!candidate) throw new GeminiFallbackError("unavailable");
    const text = (candidate.content?.parts ?? [])
      .filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("");

    try {
      if (candidate.finishReason && candidate.finishReason !== "STOP") {
        throw new SyntaxError("Risposta incompleta");
      }
      return request.schema.parse(JSON.parse(text));
    } catch (err) {
      // JSON troncato o non conforme: conta come risposta non valida.
      if (!(err instanceof SyntaxError) && !(err instanceof z.ZodError)) throw err;
      lastError = err instanceof SyntaxError
        ? new z.ZodError([{ code: "custom", path: [], message: "Risposta JSON incompleta o non valida" }])
        : err;
    }
  }
  throw lastError;
}
