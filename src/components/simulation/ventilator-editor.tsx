import { Minus, Plus } from "lucide-react";
import {
  VENT_LIMITS,
  VENT_MODE_HINT,
  VENT_MODE_LABEL,
  VENT_SUPPORT_MODES,
  VENT_TRACE,
  buildPressureTrace,
  minuteVolume,
  stepVentField,
  ventFieldLabel,
  ventFieldsFor,
  type VentSupport,
  type VentilatorSettings,
} from "@/lib/ventilator";

/** Schermo del ventilatore: modalità, impostazioni con i loro limiti e curva di pressione. */
export function VentilatorEditor({
  support,
  settings,
  onChange,
  disabled = false,
}: {
  support: VentSupport;
  settings: VentilatorSettings;
  onChange: (settings: VentilatorSettings) => void;
  disabled?: boolean;
}) {
  const fields = ventFieldsFor(settings.mode);
  const volume = minuteVolume(settings);

  return (
    <div className="rounded-xl border-4 border-monitor-bezel bg-monitor p-3 text-monitor-foreground">
      <div role="group" aria-label="Modalità di ventilazione" className="flex flex-wrap gap-1.5">
        {VENT_SUPPORT_MODES[support].map((mode) => (
          <button
            key={mode}
            type="button"
            disabled={disabled}
            aria-pressed={settings.mode === mode}
            title={VENT_MODE_HINT[mode]}
            onClick={() => onChange({ ...settings, mode })}
            className={`min-h-10 rounded-md border-2 px-3 text-sm font-bold transition-colors disabled:opacity-60 ${
              settings.mode === mode
                ? "border-monitor-co2 bg-monitor-panel text-monitor-co2"
                : "border-monitor-line bg-monitor-panel text-monitor-muted"
            }`}
          >
            {VENT_MODE_LABEL[mode]}
          </button>
        ))}
        <span className="ml-auto self-center text-xs text-monitor-muted">{VENT_MODE_HINT[settings.mode]}</span>
      </div>

      <svg
        viewBox={`0 0 ${VENT_TRACE.width} ${VENT_TRACE.height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label="Curva pressione-tempo delle impostazioni"
        className="mt-3 h-20 w-full rounded-md border border-monitor-line bg-monitor-panel"
      >
        <path
          d={buildPressureTrace(settings)}
          fill="none"
          stroke="var(--monitor-co2)"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {fields.map((field) => {
          const limit = VENT_LIMITS[field];
          const label = ventFieldLabel(field, settings.mode);
          return (
            <div key={field} className="min-w-0 rounded-lg border-2 border-monitor-line bg-monitor-panel p-2">
              <div className="flex items-baseline justify-between gap-2 text-xs font-bold uppercase tracking-wide text-monitor-muted">
                <span className="truncate">{label}</span>
                <span className="shrink-0 font-medium normal-case">{limit.unit}</span>
              </div>
              <div className="mt-1 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1">
                <button
                  type="button"
                  disabled={disabled || settings[field] <= limit.min}
                  onClick={() => onChange(stepVentField(settings, field, -1))}
                  aria-label={`Diminuisci ${label}`}
                  className="grid h-11 w-11 place-content-center rounded-md border border-monitor-line text-monitor-foreground disabled:opacity-40"
                >
                  <Minus className="h-5 w-5" aria-hidden />
                </button>
                <output
                  aria-label={`${label} (${limit.unit})`}
                  className="text-center font-mono text-3xl font-bold tabular-nums text-monitor-foreground"
                >
                  {settings[field]}
                </output>
                <button
                  type="button"
                  disabled={disabled || settings[field] >= limit.max}
                  onClick={() => onChange(stepVentField(settings, field, 1))}
                  aria-label={`Aumenta ${label}`}
                  className="grid h-11 w-11 place-content-center rounded-md border border-monitor-line text-monitor-foreground disabled:opacity-40"
                >
                  <Plus className="h-5 w-5" aria-hidden />
                </button>
              </div>
              <p className="mt-1 text-center text-[11px] text-monitor-muted">
                {limit.min}–{limit.max}
              </p>
            </div>
          );
        })}
      </div>
      {volume !== null ? (
        <p className="mt-2 text-xs text-monitor-muted">
          Ventilazione minuto impostata: <span className="font-mono text-monitor-foreground">{volume} L/min</span>
        </p>
      ) : null}
    </div>
  );
}
