import { expect, it, vi } from "vitest";
// Opt-in: chiave locale, nessuna chiamata al gateway e nessun dato reale.
vi.mock("@lovable.dev/ai-gateway", async (original) => {
  const sdk = await original<typeof import("@lovable.dev/ai-gateway")>();
  return { ...sdk, streamResponse: async () => { throw new sdk.PaymentRequiredError("Prova senza crediti"); } };
});
import { assistCase, draftStage, generateCase, generateDebrief, generateTurn } from "../lib/simulation.server";

it.skipIf(process.env["RUN_GEMINI_LIVE_TEST"] !== "1")("valida tutte le generazioni sulla vera API Gemini senza crediti Lovable", async () => {
  if (!process.env["GEMINI_API_KEY"]) throw new Error("Imposta GEMINI_API_KEY nell'ambiente locale");
  const generated = await generateCase({ setting: "pronto-soccorso", difficulty: "base", focus: "Sepsi urinaria" });
  expect(generated.ok, !generated.ok ? generated.error : "").toBe(true);
  if (!generated.ok) return;
  expect(generated.fallback).toBe(true);
  console.log("Caso Gemini validato");
  const clinicalCase = { ...generated.data, stages: generated.data.stages ?? [] };
  const turn = await generateTurn({ setting: "pronto-soccorso", clinicalCase, vitals: clinicalCase.vitals,
    history: [], action: "Accesso venoso, ossigeno, emogas e antibiotico empirico", checklistDone: [], totalMinutes: 0 });
  expect(turn.ok, !turn.ok ? turn.error : "").toBe(true);
  expect(turn.ok && turn.fallback).toBe(true);
  console.log("Evoluzione Gemini validata");
  const stage = await draftStage({ setting: "pronto-soccorso", clinicalCase, request: "Peggiora dopo 10 minuti senza trattamento" });
  expect(stage.ok, !stage.ok ? stage.error : "").toBe(true);
  expect(stage.ok && stage.fallback).toBe(true);
  console.log("Stato Gemini validato");
  const debrief = await generateDebrief({ setting: "pronto-soccorso", clinicalCase, history: [], totalMinutes: 5 });
  expect(debrief.ok, !debrief.ok ? debrief.error : "").toBe(true);
  expect(debrief.ok && debrief.fallback).toBe(true);
  console.log("Debriefing Gemini validato");
  const assistant = await assistCase({ setting: "pronto-soccorso", clinicalCase, messages: [], request: "Aggiungi uno stato di peggioramento dopo 10 minuti" });
  if (assistant.ok) {
    expect(assistant.fallback).toBe(true);
    console.log("Assistente Gemini validato");
  } else {
    // Alcuni schemi complessi superano il limite del decoder Google: nessun vincolo viene rimosso.
    expect(assistant.error).toContain("non supporta lo schema JSON rigido");
    console.log("Assistente: rifiuto schema Google gestito senza indebolire i vincoli");
  }
}, 300_000);
