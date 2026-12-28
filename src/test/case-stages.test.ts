import { describe, expect, it } from "vitest";
import { applyStage, newStageId, stageFromDraft, stageHistory, stageMinutes } from "@/lib/case-stages";
import { emptyCase, parseStoredCase, type CaseStage } from "@/lib/simulation";
import { timedStages } from "@/lib/timed-evolutions";

const shock: CaseStage = {
  id: "stato-1",
  name: "Shock scompensato",
  description: "Il paziente è soporoso e marezzato.",
  afterMinutes: 10,
  vitals: { ...emptyCase().vitals, heartRate: 135, systolic: 75, diastolic: 40, spo2: 89 },
  physicalExam: { x: "", a: "", b: "", c: "Polsi periferici assenti, refill 5 secondi", d: "", e: "" },
  bloodGasResults: ["pH 7,18", "Lattati 6,2 mmol/L"],
};

describe("stati del caso", () => {
  it("un caso salvato conserva i suoi stati e un caso vecchio senza stati resta leggibile", () => {
    const withStages = parseStoredCase({ ...emptyCase(), title: "Sepsi", stages: [shock] });
    expect(withStages?.stages).toEqual([shock]);
    const old = parseStoredCase({ ...emptyCase(), title: "Vecchio" });
    expect(old).not.toBeNull();
    expect(old?.stages ?? []).toEqual([]);
  });

  it("applicare uno stato cambia i parametri e solo le voci dell'esame obiettivo compilate", () => {
    const caseData = { ...emptyCase(), physicalExam: { ...emptyCase().physicalExam, a: "Vie aeree pervie", c: "Polsi validi" } };
    const applied = applyStage({ caseData, revealed: [] }, shock);
    expect(applied.vitals.systolic).toBe(75);
    expect(applied.caseData.physicalExam.c).toBe("Polsi periferici assenti, refill 5 secondi");
    expect(applied.caseData.physicalExam.a).toBe("Vie aeree pervie");
  });

  it("l'emogas dello stato sostituisce il precedente e torna nascosto ai simulanti", () => {
    const caseData = { ...emptyCase(), bloodGasResults: ["pH 7,40"] };
    const applied = applyStage({ caseData, revealed: ["gas:0", "history", "lab:1"] }, shock);
    expect(applied.caseData.bloodGasResults).toEqual(["pH 7,18", "Lattati 6,2 mmol/L"]);
    expect(applied.revealed).toEqual(["history", "lab:1"]);
  });

  it("uno stato senza emogas lascia quello del caso e ciò che è già mostrato", () => {
    const caseData = { ...emptyCase(), bloodGasResults: ["pH 7,40"] };
    const applied = applyStage({ caseData, revealed: ["gas:0"] }, { ...shock, bloodGasResults: [] });
    expect(applied.caseData.bloodGasResults).toEqual(["pH 7,40"]);
    expect(applied.revealed).toEqual(["gas:0"]);
  });

  it("solo gli stati con un tempo entrano nel timer, in ordine di tempo", () => {
    const timed = timedStages([
      { id: "b", name: "Arresto", afterMinutes: 20 },
      { id: "a", name: "Solo a mano", afterMinutes: null },
      { id: "c", name: "Shock", afterMinutes: 10 },
    ]);
    expect(timed.map((item) => [item.stage?.id, item.atSeconds, item.status])).toEqual([
      ["c", 600, "programmata"],
      ["b", 1200, "programmata"],
    ]);
  });

  it("i minuti di uno stato valgono solo tra 1 e 180", () => {
    expect(stageMinutes(10.4)).toBe(10);
    expect(stageMinutes(0)).toBeNull();
    expect(stageMinutes(181)).toBeNull();
    expect(stageMinutes(null)).toBeNull();
  });

  it("lo stato scritto dall'IA riceve un identificativo nuovo e un tempo valido", () => {
    const stage = stageFromDraft({ ...shock, afterMinutes: 500 }, newStageId([{ id: "stato-1" }]));
    expect(stage.id).toBe("stato-2");
    expect(stage.afterMinutes).toBeNull();
  });

  it("la cronologia dice che lo stato è stato deciso dal docente", () => {
    expect(stageHistory(shock).action).toContain("Shock scompensato");
    expect(stageHistory(shock).narrative).toBe(shock.description);
  });
});
