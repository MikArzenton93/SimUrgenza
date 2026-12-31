import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PaymentRequiredError, RateLimitError, OperationFailedError } from "@lovable.dev/ai-gateway";

const streamResponse = vi.fn();
vi.mock("@lovable.dev/ai-gateway", async (original) => ({
  ...(await original<typeof import("@lovable.dev/ai-gateway")>()),
  streamResponse: (...args: unknown[]) => streamResponse(...args),
}));

import { draftStage } from "../lib/simulation.server";
import type { StageDraftInput } from "../lib/simulation";

const vitals = {
  heartRate: 120, systolic: 85, diastolic: 50, spo2: 90, respiratoryRate: 28, etco2: 30, temperature: 36.5, gcs: 14,
  rhythm: "Tachicardia sinusale",
};
const exam = { x: "Nessuna", a: "Pervie", b: "Tachipnea", c: "Polso filiforme", d: "Vigile", e: "Cute fredda" };
const stage = { name: "Shock scompensato", description: "Il paziente peggiora.", vitals, physicalExam: exam, bloodGasResults: [], afterMinutes: null };
const input = { setting: "pronto-soccorso", clinicalCase: {}, request: "peggiora" } as unknown as StageDraftInput;

const gemini = (value: unknown, status = 200) =>
  new Response(
    JSON.stringify(status === 200 ? { candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }] } : value),
    { status },
  );

describe("riserva quando il gateway rifiuta la richiesta", () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("GEMINI_API_KEY", "prova");
    vi.stubEnv("AI_FALLBACK_TEST", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    fetchMock.mockReset();
    streamResponse.mockReset();
  });

  it("con crediti esauriti ripete la richiesta una volta sulla riserva e lo segnala", async () => {
    streamResponse.mockRejectedValue(new PaymentRequiredError("no credits"));
    fetchMock.mockResolvedValue(gemini(stage));
    const result = await draftStage(input);
    expect(result).toMatchObject({ ok: true, fallback: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("subentra anche con troppe richieste al gateway", async () => {
    streamResponse.mockRejectedValue(new RateLimitError("slow down"));
    fetchMock.mockResolvedValue(gemini(stage));
    expect(await draftStage(input)).toMatchObject({ ok: true, fallback: true });
  });

  it("senza chiave resta il messaggio di oggi e non chiama la riserva", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    streamResponse.mockRejectedValue(new PaymentRequiredError("no credits"));
    expect(await draftStage(input)).toEqual({
      ok: false,
      error: "I crediti per l'intelligenza artificiale sono esauriti: ricaricali per continuare.",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("non subentra per altri errori del gateway", async () => {
    streamResponse.mockRejectedValue(new OperationFailedError("boom"));
    const result = await draftStage(input);
    expect(result.ok).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("se anche la quota gratuita è finita lo dice chiaramente", async () => {
    streamResponse.mockRejectedValue(new PaymentRequiredError("no credits"));
    fetchMock.mockResolvedValue(gemini({ error: { status: "RESOURCE_EXHAUSTED" } }, 429));
    const result = await draftStage(input);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain("crediti per l'intelligenza artificiale sono esauriti");
      expect(result.error).toContain("quota gratuita");
    }
  });

  it("dopo due risposte non valide della riserva mostra l'errore amichevole esistente", async () => {
    streamResponse.mockRejectedValue(new PaymentRequiredError("no credits"));
    fetchMock.mockImplementation(async () => gemini({ name: "" }));
    expect(await draftStage(input)).toEqual({
      ok: false,
      error: "Il modello ha restituito una risposta non valida. Riprova.",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("spiega il rifiuto dello schema senza togliere i vincoli originali", async () => {
    streamResponse.mockRejectedValue(new PaymentRequiredError("no credits"));
    fetchMock.mockResolvedValue(gemini({ error: { message: "Too many states" } }, 400));
    const result = await draftStage(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("non supporta lo schema JSON rigido");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("quando il gateway risponde non segnala la riserva", async () => {
    streamResponse.mockResolvedValue(
      (async function* () {
        yield { type: "response.output_text.delta", delta: JSON.stringify(stage) };
        yield { type: "response.completed" };
      })(),
    );
    const result = await draftStage(input);
    expect(result).toMatchObject({ ok: true });
    expect(result.ok && result.fallback).toBeFalsy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
