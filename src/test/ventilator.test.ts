import { describe, expect, it } from "vitest";
import { emptyCase } from "@/lib/simulation";
import { buildTraineeView, traineeViewSchema, type SessionState } from "@/lib/trainee-view";
import {
  clampVentilatorSettings,
  defaultVentilatorSettings,
  describeVentilator,
  minuteVolume,
  stepVentField,
  ventFieldsFor,
  ventilatorSettingsSchema,
  ventilatorTurn,
} from "@/lib/ventilator";

const niv = defaultVentilatorSettings("niv");

function state(ventilator: NonNullable<SessionState["ventilator"]> | null): SessionState {
  const caseData = emptyCase();
  return {
    caseData,
    vitals: caseData.vitals,
    totalMinutes: 0,
    events: [],
    revealed: [],
    visibleVitals: [],
    media: [],
    spotlightId: null,
    sounds: [],
    playing: null,
    monitorBeep: false,
    debrief: null,
    debriefShared: false,
    ventilator,
  };
}

describe("ventilatore", () => {
  it("rifiuta le impostazioni fuori dai limiti di sicurezza", () => {
    expect(ventilatorSettingsSchema.safeParse({ ...niv, fio2: 20 }).success).toBe(false);
    expect(ventilatorSettingsSchema.safeParse({ ...niv, peep: 25 }).success).toBe(false);
    expect(ventilatorSettingsSchema.safeParse({ ...niv, pressure: 36 }).success).toBe(false);
    expect(ventilatorSettingsSchema.safeParse({ ...niv, rate: 41 }).success).toBe(false);
    expect(ventilatorSettingsSchema.safeParse({ ...niv, tidalVolume: 900 }).success).toBe(false);
    expect(ventilatorSettingsSchema.safeParse(niv).success).toBe(true);
  });

  it("in NIV non si può scegliere una modalità da paziente intubato", () => {
    expect(clampVentilatorSettings("niv", { ...niv, mode: "VCV" }).mode).toBe("CPAP");
    expect(clampVentilatorSettings("invasiva", { ...niv, mode: "VCV" }).mode).toBe("VCV");
  });

  it("i pulsanti + e − si fermano ai limiti", () => {
    expect(stepVentField({ ...niv, fio2: 100 }, "fio2", 1).fio2).toBe(100);
    expect(stepVentField({ ...niv, fio2: 21 }, "fio2", -1).fio2).toBe(21);
    expect(stepVentField({ ...niv, peep: 5 }, "peep", 1).peep).toBe(6);
  });

  it("ogni modalità espone solo le sue impostazioni", () => {
    expect(ventFieldsFor("CPAP")).toEqual(["fio2", "peep"]);
    expect(ventFieldsFor("VCV")).toEqual(["fio2", "peep", "tidalVolume", "rate"]);
    expect(ventFieldsFor("PSV")).not.toContain("tidalVolume");
  });

  it("la ventilazione minuto è nota solo a volume controllato", () => {
    expect(minuteVolume({ ...niv, mode: "VCV", tidalVolume: 500, rate: 14 })).toBe(7);
    expect(minuteVolume(niv)).toBeNull();
  });

  it("il turno riporta le impostazioni scelte dal team", () => {
    const text = describeVentilator({ support: "niv", settings: { ...niv, fio2: 60, peep: 8, pressure: 12 } });
    expect(text).toContain("non invasiva");
    expect(text).toContain("FiO₂ 60 %");
    expect(text).toContain("PEEP 8 cmH₂O");
    expect(ventilatorTurn({ support: "niv", settings: niv }).directive).toBeUndefined();
  });

  it("i simulanti vedono il ventilatore solo quando il docente lo mostra", () => {
    expect(buildTraineeView(state({ support: "niv", settings: niv, shown: false })).ventilator).toBeNull();
    expect(buildTraineeView(state(null)).ventilator).toBeNull();
    expect(buildTraineeView(state({ support: "niv", settings: niv, shown: true })).ventilator).toEqual({
      support: "niv",
      settings: niv,
    });
  });

  it("le schermate pubblicate prima del ventilatore restano leggibili", () => {
    const { ventilator: _omitted, ...old } = buildTraineeView(state(null));
    expect(traineeViewSchema.parse(old).ventilator).toBeNull();
  });
});
