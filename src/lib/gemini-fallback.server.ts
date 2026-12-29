import type { z } from "zod";

/**
 * Modello di riserva gratuito: usato solo quando il gateway Lovable rifiuta la richiesta
 * per crediti esauriti o troppe richieste. La via principale resta il gateway.
 */
export const GEMINI_FALLBACK_MODEL = "gemini-3.8-flash";

const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_FALLBACK_MODEL}:generateContent`;

/** Tentativi che possono restituire una risposta non valida prima di arrendersi: il primo più una ripetizione. */
const MAX_ATTEMPTS = 2;

export type GeminiFailure = "quota" | "key" | "blocked" | "unavailable";

/** Errore della riserva; il messaggio per il docente lo compone `friendlyError`. */
export class GeminiFallbackError extends Error {
  readonly failure: GeminiFailure;
  constructor(failure: GeminiFailure) {
    super(`Gemini fallback failed: ${failure}`);
    this.name = "GeminiFallbackError";
    this.failure = failure;
  }
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
};

type GeminiRequest<S extends z.ZodType> = {
  apiKey: string;
  instructions: string;
  input: string;
  /** Lo stesso schema JSON ricavato da zod che riceve il gateway. */
  jsonSchema: Record<string, unknown>;
  schema: S;
  fetchImpl?: typeof fetch;
};

async function callGemini<S extends z.ZodType>(request: GeminiRequest<S>, constrained: boolean): Promise<Response> {
  const doFetch = request.fetchImpl ?? fetch;
  const instructions = constrained
    ? request.instructions
    : `${request.instructions}\n\nRispondi solo con un oggetto JSON conforme esattamente a questo JSON Schema, senza altro testo:\n${JSON.stringify(request.jsonSchema)}`;
  try {
    return await doFetch(ENDPOINT, {
      method: "POST",
      // La chiave viaggia solo in un'intestazione, mai nell'indirizzo.
      headers: { "Content-Type": "application/json", "x-goog-api-key": request.apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions }] },
        contents: [{ role: "user", parts: [{ text: request.input }] }],
        generationConfig: {
          responseMimeType: "application/json",
          ...(constrained ? { responseJsonSchema: request.jsonSchema } : {}),
        },
      }),
    });
  } catch {
    throw new GeminiFallbackError("unavailable");
  }
}

function failureFor(status: number): GeminiFailure {
  if (status === 429) return "quota";
  if (status === 401 || status === 403) return "key";
  return "unavailable";
}

/**
 * Ripete la richiesta su Gemini con lo stesso schema e valida la risposta con zod.
 * Una risposta non valida viene ritentata una sola volta; poi l'errore zod risale.
 */
export async function generateWithGemini<S extends z.ZodType>(request: GeminiRequest<S>): Promise<z.infer<S>> {
  // Se Gemini rifiuta lo schema come vincolo, lo schema passa nelle istruzioni: zod valida comunque.
  let constrained = true;
  let lastError: unknown = new GeminiFallbackError("unavailable");

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let response = await callGemini(request, constrained);
    if (response.status === 400 && constrained) {
      const detail = await response.text().catch(() => "");
      if (/api key/i.test(detail)) throw new GeminiFallbackError("key");
      console.error("Gemini ha rifiutato lo schema di risposta:", detail.slice(0, 500));
      constrained = false;
      response = await callGemini(request, constrained);
    }
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`Gemini ha risposto ${response.status}:`, detail.slice(0, 500));
      if (response.status === 400 && /api key/i.test(detail)) throw new GeminiFallbackError("key");
      throw new GeminiFallbackError(failureFor(response.status));
    }

    const body = (await response.json().catch(() => null)) as GeminiResponse | null;
    if (!body) throw new GeminiFallbackError("unavailable");
    if (body.promptFeedback?.blockReason) throw new GeminiFallbackError("blocked");
    const candidate = body.candidates?.[0];
    if (candidate?.finishReason === "SAFETY" || candidate?.finishReason === "PROHIBITED_CONTENT") {
      throw new GeminiFallbackError("blocked");
    }
    const text = (candidate?.content?.parts ?? [])
      .filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .join("");

    try {
      return request.schema.parse(JSON.parse(text));
    } catch (err) {
      // JSON troncato o non conforme: conta come risposta non valida.
      lastError = err instanceof SyntaxError ? request.schema.safeParse(undefined).error : err;
    }
  }
  throw lastError;
}
