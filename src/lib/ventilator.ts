import { z } from "zod";
import type { ComposedTurn } from "./quick-actions";

/** Ventilatore: tipi di supporto, modalità e limiti di sicurezza delle impostazioni. */

export const VENT_SUPPORTS = ["niv", "invasiva"] as const;
export type VentSupport = (typeof VENT_SUPPORTS)[number];

export const VENT_SUPPORT_LABEL: Record<VentSupport, string> = {
  niv: "NIV",
  invasiva: "Paziente intubato",
};

export const VENT_MODES = ["CPAP", "PSV", "PCV", "VCV"] as const;
export type VentMode = (typeof VENT_MODES)[number];

export const VENT_MODE_LABEL: Record<VentMode, string> = {
  CPAP: "CPAP",
  PSV: "PSV",
  PCV: "PCV",
  VCV: "VCV",
};

export const VENT_MODE_HINT: Record<VentMode, string> = {
  CPAP: "Pressione positiva continua",
  PSV: "Pressione di supporto",
  PCV: "Pressione controllata",
  VCV: "Volume controllato",
};

/** Modalità disponibili per ciascun supporto. */
export const VENT_SUPPORT_MODES: Record<VentSupport, readonly VentMode[]> = {
  niv: ["CPAP", "PSV"],
  invasiva: ["VCV", "PCV", "PSV"],
};

export const VENT_FIELDS = ["fio2", "peep", "pressure", "rate", "tidalVolume"] as const;
export type VentField = (typeof VENT_FIELDS)[number];

interface VentLimit {
  min: number;
  max: number;
  step: number;
  unit: string;
}

/** Limiti di sicurezza: nessun dispositivo può inviare valori fuori da questi intervalli. */
export const VENT_LIMITS: Record<VentField, VentLimit> = {
  fio2: { min: 21, max: 100, step: 5, unit: "%" },
  peep: { min: 0, max: 24, step: 1, unit: "cmH₂O" },
  pressure: { min: 0, max: 35, step: 1, unit: "cmH₂O" },
  rate: { min: 4, max: 40, step: 1, unit: "atti/min" },
  tidalVolume: { min: 200, max: 800, step: 10, unit: "mL" },
};

const limited = (field: VentField) => z.number().min(VENT_LIMITS[field].min).max(VENT_LIMITS[field].max);

export const ventilatorSettingsSchema = z.object({
  mode: z.enum(VENT_MODES),
  fio2: limited("fio2"),
  peep: limited("peep"),
  /** Pressione sopra PEEP: supporto in PSV, pressione inspiratoria in PCV. */
  pressure: limited("pressure"),
  rate: limited("rate"),
  tidalVolume: limited("tidalVolume"),
});
export type VentilatorSettings = z.infer<typeof ventilatorSettingsSchema>;

export const ventilatorStateSchema = z.object({
  support: z.enum(VENT_SUPPORTS),
  settings: ventilatorSettingsSchema,
});
export type VentilatorState = z.infer<typeof ventilatorStateSchema>;

/** Le impostazioni che contano in ciascuna modalità, nell'ordine in cui compaiono sullo schermo. */
export function ventFieldsFor(mode: VentMode): VentField[] {
  switch (mode) {
    case "CPAP":
      return ["fio2", "peep"];
    case "PSV":
      return ["fio2", "peep", "pressure", "rate"];
    case "PCV":
      return ["fio2", "peep", "pressure", "rate"];
    case "VCV":
      return ["fio2", "peep", "tidalVolume", "rate"];
  }
}

export function ventFieldLabel(field: VentField, mode: VentMode): string {
  switch (field) {
    case "fio2":
      return "FiO₂";
    case "peep":
      return mode === "CPAP" ? "CPAP" : "PEEP";
    case "pressure":
      return mode === "PSV" ? "PS" : "P insp";
    case "rate":
      return mode === "PSV" ? "FR minima" : "FR";
    case "tidalVolume":
      return "Vt";
  }
}

export function defaultVentilatorSettings(support: VentSupport): VentilatorSettings {
  return support === "niv"
    ? { mode: "PSV", fio2: 40, peep: 5, pressure: 8, rate: 12, tidalVolume: 450 }
    : { mode: "VCV", fio2: 50, peep: 5, pressure: 12, rate: 14, tidalVolume: 450 };
}

function clampField(field: VentField, value: number): number {
  const { min, max, step } = VENT_LIMITS[field];
  if (!Number.isFinite(value)) return min;
  const stepped = field === "fio2" ? Math.round(value) : Math.round(value / step) * step;
  return Math.min(max, Math.max(min, stepped));
}

/** Riporta ogni valore dentro i limiti e la modalità tra quelle del supporto in uso. */
export function clampVentilatorSettings(support: VentSupport, raw: VentilatorSettings): VentilatorSettings {
  const modes = VENT_SUPPORT_MODES[support];
  return {
    mode: modes.includes(raw.mode) ? raw.mode : (modes[0] ?? "PSV"),
    fio2: clampField("fio2", raw.fio2),
    peep: clampField("peep", raw.peep),
    pressure: clampField("pressure", raw.pressure),
    rate: clampField("rate", raw.rate),
    tidalVolume: clampField("tidalVolume", raw.tidalVolume),
  };
}

export function stepVentField(settings: VentilatorSettings, field: VentField, direction: 1 | -1): VentilatorSettings {
  return { ...settings, [field]: clampField(field, settings[field] + direction * VENT_LIMITS[field].step) };
}

export function sameVentilatorSettings(a: VentilatorSettings, b: VentilatorSettings): boolean {
  return a.mode === b.mode && ventFieldsFor(a.mode).every((field) => a[field] === b[field]);
}

/** Ventilazione minuto impostata (L/min), nota solo a volume controllato. */
export function minuteVolume(settings: VentilatorSettings): number | null {
  return settings.mode === "VCV" ? Math.round((settings.tidalVolume * settings.rate) / 100) / 10 : null;
}

export function describeVentilator(state: VentilatorState): string {
  const { settings } = state;
  const values = ventFieldsFor(settings.mode).map(
    (field) => `${ventFieldLabel(field, settings.mode)} ${settings[field]} ${VENT_LIMITS[field].unit}`,
  );
  const support = state.support === "niv" ? "Ventilazione non invasiva (NIV)" : "Ventilazione invasiva (paziente intubato)";
  return `${support}, modalità ${settings.mode} (${VENT_MODE_HINT[settings.mode].toLowerCase()}): ${values.join(", ")}`;
}

/** Turno con cui il docente fa evolvere il paziente secondo le impostazioni scelte dal team. */
export function ventilatorTurn(state: VentilatorState): ComposedTurn {
  return { action: `Il team imposta il ventilatore. ${describeVentilator(state)}.` };
}

export const VENT_TRACE = { width: 600, height: 120, seconds: 8 } as const;

/** Curva pressione-tempo didattica costruita dalle sole impostazioni (non misura il paziente). */
export function buildPressureTrace(settings: VentilatorSettings): string {
  const { width, height, seconds } = VENT_TRACE;
  const top = settings.mode === "CPAP" ? settings.peep + 2 : settings.peep + (settings.mode === "VCV" ? Math.max(8, settings.tidalVolume / 30) : settings.pressure);
  const scale = Math.max(30, top + 5);
  const y = (pressure: number) => (height - 6 - (pressure / scale) * (height - 12)).toFixed(1);
  const x = (time: number) => ((time / seconds) * width).toFixed(1);
  const period = 60 / settings.rate;
  const inspiration = Math.min(1.2, period / 3);
  const base = settings.peep;
  let path = `M0,${y(base)}`;
  for (let start = 0.4; start < seconds; start += period) {
    const end = Math.min(seconds, start + inspiration);
    if (settings.mode === "CPAP") {
      // Respiro spontaneo: piccola oscillazione attorno alla pressione continua.
      path += ` L${x(start)},${y(base)} Q${x(start + inspiration / 2)},${y(base - 2)} ${x(end)},${y(base)} Q${x(Math.min(seconds, end + inspiration / 2))},${y(base + 2)} ${x(Math.min(seconds, end + inspiration))},${y(base)}`;
    } else if (settings.mode === "VCV") {
      path += ` L${x(start)},${y(base)} L${x(start + 0.05)},${y(base + (top - base) * 0.45)} L${x(end)},${y(top)} L${x(Math.min(seconds, end + 0.08))},${y(base)}`;
    } else {
      path += ` L${x(start)},${y(base)} L${x(start + 0.08)},${y(top)} L${x(end)},${y(top)} L${x(Math.min(seconds, end + 0.08))},${y(base)}`;
    }
  }
  return `${path} L${width},${y(base)}`;
}
