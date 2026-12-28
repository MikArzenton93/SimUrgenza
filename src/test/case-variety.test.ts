import { describe, expect, it } from "vitest";
import {
  CLINICAL_AREAS,
  CONTEXTS,
  RECENT_CASES_LIMIT,
  addRecentCase,
  drawCaseFrame,
  varietyRequest,
  type RecentCase,
} from "../lib/case-variety";
import { startInputSchema } from "../lib/simulation";

/** Sequenza fissa al posto del caso. */
function sequence(values: number[]) {
  let index = 0;
  return () => values[index++ % values.length] ?? 0;
}

describe("varietà dei casi generati", () => {
  it("sorteggia vincoli diversi quando cambia l'estrazione", () => {
    const input = { difficulty: "intermedio", setting: "pronto-soccorso" } as const;
    const first = drawCaseFrame(input, () => 0);
    const last = drawCaseFrame(input, () => 0.999);
    expect(first.areaClinica).toBe(CLINICAL_AREAS[0]);
    expect(last.areaClinica).toBe(CLINICAL_AREAS[CLINICAL_AREAS.length - 1]);
    expect(first.fasciaEta).not.toBe(last.fasciaEta);
    expect(first.sesso).not.toBe(last.sesso);
    expect(first.contesto).not.toBe(last.contesto);
    expect(first.comorbidita).not.toBe(last.comorbidita);
  });

  it("non sorteggia l'area clinica quando il docente indica un focus", () => {
    const frame = drawCaseFrame({ difficulty: "avanzato", setting: "territorio", focus: "sepsi" }, sequence([0.4]));
    expect(frame.areaClinica).toBeUndefined();
  });

  it("prende il contesto dallo scenario scelto", () => {
    const frame = drawCaseFrame({ difficulty: "avanzato", setting: "territorio" }, sequence([0.3, 0.7]));
    expect(CONTEXTS.territorio).toContain(frame.contesto);
    expect(CONTEXTS["pronto-soccorso"]).not.toContain(frame.contesto);
  });

  it("tiene lineari i casi base: presentazione tipica e nessun ostacolo aggiunto", () => {
    for (const value of [0, 0.5, 0.999]) {
      const frame = drawCaseFrame({ difficulty: "base", setting: "pronto-soccorso" }, () => value);
      expect(frame.presentazione).toBe("tipica, da manuale");
      expect(frame.fattoreComplicante).toBe("nessuno");
      expect(frame.risorsaMancante).toBe("nessuna");
    }
  });

  it("passa al modello la cornice e i casi recenti da non ripetere", () => {
    const frame = drawCaseFrame({ difficulty: "intermedio", setting: "pronto-soccorso" }, () => 0.2);
    const recent: RecentCase[] = [{ title: "STEMI inferiore", age: 62, sex: "Maschio", presentation: "Dolore toracico" }];
    expect(varietyRequest(frame, recent)).toEqual({ cornice: frame, casiRecentiDaNonRipetere: recent });
    expect(varietyRequest(frame, [])).toEqual({ cornice: frame });
  });

  it("ricorda gli ultimi casi, il più recente per primo, senza doppioni e fino al limite", () => {
    let list: RecentCase[] = [];
    for (let i = 0; i < RECENT_CASES_LIMIT + 3; i++) {
      list = addRecentCase(list, { title: `Caso ${i}`, patientAge: 40 + i, patientSex: "Femmina", presentation: "x" });
    }
    expect(list).toHaveLength(RECENT_CASES_LIMIT);
    expect(list[0]?.title).toBe(`Caso ${RECENT_CASES_LIMIT + 2}`);
    list = addRecentCase(list, { title: "Caso 5", patientAge: 45, patientSex: "Femmina", presentation: "x" });
    expect(list[0]?.title).toBe("Caso 5");
    expect(list.filter((item) => item.title === "Caso 5")).toHaveLength(1);
  });

  it("rifiuta un elenco di casi recenti oltre il limite", () => {
    const recent = Array.from({ length: RECENT_CASES_LIMIT + 1 }, (_, i) => ({
      title: `Caso ${i}`,
      age: 50,
      sex: "Maschio",
      presentation: "x",
    }));
    const input = { difficulty: "base", setting: "territorio" };
    expect(startInputSchema.safeParse({ ...input, recent }).success).toBe(false);
    expect(startInputSchema.safeParse({ ...input, recent: recent.slice(1) }).success).toBe(true);
  });
});
