import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { GeminiFallbackError, generateWithGemini } from "../lib/gemini-fallback.server";

const schema = z.object({ title: z.string().min(1), minutes: z.number().int() });
const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;

function reply(value: unknown, status = 200): Response {
  const body = status === 200 ? { candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] } : value;
  return new Response(JSON.stringify(body), { status });
}

function run(fetchImpl: typeof fetch) {
  return generateWithGemini({ apiKey: "prova", instructions: "Istruzioni", input: "{}", jsonSchema, schema, fetchImpl });
}

describe("modello di riserva", () => {
  it("invia lo stesso schema JSON e la chiave solo nell'intestazione", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => reply({ title: "Caso", minutes: 3 }));
    await expect(run(fetchImpl)).resolves.toEqual({ title: "Caso", minutes: 3 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(String(url)).not.toContain("prova");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("prova");
    const sent = JSON.parse(String(init?.body));
    expect(sent.generationConfig.responseJsonSchema).toEqual(jsonSchema);
    expect(sent.systemInstruction.parts[0].text).toBe("Istruzioni");
  });

  it("riprova una volta se la risposta non rispetta lo schema", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(reply({ title: "", minutes: "tre" }))
      .mockResolvedValueOnce(reply({ title: "Caso", minutes: 3 }));
    await expect(run(fetchImpl)).resolves.toEqual({ title: "Caso", minutes: 3 });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("dopo due risposte non valide restituisce l'errore di validazione, senza altri tentativi", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => reply({ title: "" }));
    await expect(run(fetchImpl)).rejects.toBeInstanceOf(z.ZodError);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("tratta un JSON troncato come risposta non valida", async () => {
    const broken = new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"title":' }] } }] }));
    const fetchImpl = vi.fn<typeof fetch>(async () => broken.clone());
    await expect(run(fetchImpl)).rejects.toBeInstanceOf(z.ZodError);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("segnala la quota esaurita senza riprovare", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => reply({ error: { status: "RESOURCE_EXHAUSTED" } }, 429));
    await expect(run(fetchImpl)).rejects.toMatchObject({ failure: "quota" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("segnala una chiave non valida", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () =>
      reply({ error: { message: "API key not valid. Please pass a valid API key." } }, 400),
    );
    await expect(run(fetchImpl)).rejects.toMatchObject({ failure: "key" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("non indebolisce lo schema né riprova se il servizio lo rifiuta", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => reply({ error: { message: "Unsupported schema keyword" } }, 400));
    await expect(run(fetchImpl)).rejects.toMatchObject({ failure: "schema" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("non riprova una risposta bloccata dai filtri", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ candidates: [{ finishReason: "SAFETY" }] })));
    await expect(run(fetchImpl)).rejects.toMatchObject({ failure: "blocked" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("non accetta una risposta incompleta anche se il JSON è valido", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ candidates: [{
      finishReason: "MAX_TOKENS", content: { parts: [{ text: JSON.stringify({ title: "Caso", minutes: 3 }) }] },
    }] })));
    await expect(run(fetchImpl)).rejects.toBeInstanceOf(z.ZodError);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("un errore di rete diventa un errore della riserva", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed");
    });
    await expect(run(fetchImpl)).rejects.toBeInstanceOf(GeminiFallbackError);
  });
});
