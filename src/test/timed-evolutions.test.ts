import { describe, expect, it } from "vitest";
import {
  TIMED_ACTION,
  composeTimedTurn,
  formatClock,
  nextDueEvolution,
  parseTimedMinutes,
  type TimedEvolution,
} from "../lib/timed-evolutions";

function evolution(patch: Partial<TimedEvolution>): TimedEvolution {
  return { id: 1, atSeconds: 300, course: "peggioramento", note: "", status: "programmata", ...patch };
}

describe("evoluzioni a tempo", () => {
  it("scatta solo quando il timer raggiunge il tempo programmato", () => {
    const list = [evolution({})];
    expect(nextDueEvolution(list, 299)).toBeNull();
    expect(nextDueEvolution(list, 300)?.id).toBe(1);
  });

  it("non riapplica un'evoluzione già applicata, in corso o in attesa di conferma", () => {
    for (const status of ["applicata", "in-corso", "in-attesa"] as const) {
      expect(nextDueEvolution([evolution({ status })], 900)).toBeNull();
    }
  });

  it("applica per prima l'evoluzione programmata più presto", () => {
    const list = [evolution({ id: 2, atSeconds: 600, course: "arresto" }), evolution({ id: 1, atSeconds: 300 })];
    expect(nextDueEvolution(list, 700)?.id).toBe(1);
  });

  it("tiene l'andamento scelto solo nell'indicazione riservata al docente", () => {
    const turn = composeTimedTurn({ atSeconds: 300, course: "arresto", note: " compare FV " });
    expect(turn.action).toBe(TIMED_ACTION);
    expect(turn.action).not.toMatch(/arresto|FV/i);
    expect(turn.directive).toBe(
      "Evoluzione programmata dal docente a 05:00. Il paziente deve andare in arresto cardiaco in questo turno. Dettagli: compare FV",
    );
    expect(turn.directive?.length ?? 0).toBeLessThanOrEqual(300);
  });

  it("accetta solo minuti tra 1 e 180", () => {
    expect(parseTimedMinutes("5")).toBe(5);
    expect(parseTimedMinutes("0")).toBeNull();
    expect(parseTimedMinutes("181")).toBeNull();
    expect(parseTimedMinutes("abc")).toBeNull();
  });

  it("mostra il tempo come minuti e secondi", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(305)).toBe("05:05");
  });
});
