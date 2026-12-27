import { useEffect, useState } from "react";
import { buildEcgTrace, ECG_SECONDS } from "@/lib/ecg-trace";
import { classifyVital, type VitalKey, type VitalStatus } from "@/lib/simulation";
import type { TraineeView } from "@/lib/trainee-view";

const STATUS_CLASS: Record<VitalStatus, string> = {
  normal: "text-vital-normal",
  warning: "text-vital-warning",
  critical: "text-vital-critical",
};

const dash = "--";
const round = (value: number | undefined) => (value === undefined ? dash : String(Math.round(value)));

/** Monitor dei simulanti: mostra "--" per i parametri che il docente non ha ancora rivelato. */
export function VitalsMonitor({ vitals, minutes }: { vitals: TraineeView["vitals"]; minutes: number }) {
  const items: { key: VitalKey; label: string; value: string; unit: string; raw: number | undefined }[] = [
    { key: "heartRate", label: "FC", value: round(vitals.heartRate), unit: "bpm", raw: vitals.heartRate },
    {
      key: "systolic",
      label: "PA",
      value: vitals.systolic === undefined ? dash : `${round(vitals.systolic)}/${round(vitals.diastolic)}`,
      unit: "mmHg",
      raw: vitals.systolic,
    },
    { key: "spo2", label: "SpO2", value: round(vitals.spo2), unit: "%", raw: vitals.spo2 },
    {
      key: "respiratoryRate",
      label: "FR",
      value: round(vitals.respiratoryRate),
      unit: "atti/min",
      raw: vitals.respiratoryRate,
    },
    { key: "etco2", label: "etCO₂", value: round(vitals.etco2), unit: "mmHg", raw: vitals.etco2 },
    { key: "gcs", label: "GCS", value: round(vitals.gcs), unit: "/15", raw: vitals.gcs },
    {
      key: "temperature",
      label: "Temp",
      value: vitals.temperature === undefined ? dash : vitals.temperature.toFixed(1),
      unit: "°C",
      raw: vitals.temperature,
    },
  ];
  const trace = buildEcgTrace(vitals.rhythm, vitals.heartRate);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const onChange = () => setPlaying(!preference.matches);
    preference.addEventListener("change", onChange);
    return () => preference.removeEventListener("change", onChange);
  }, []);

  return (
    <section
      aria-label="Monitor del paziente"
      className="overflow-hidden rounded-2xl bg-monitor text-monitor-foreground shadow-sm"
    >
      <div className="flex items-center justify-between border-b border-monitor-line px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-vital-normal opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-vital-normal" />
          </span>
          <span className="text-xs font-semibold uppercase tracking-widest">Monitor paziente</span>
        </div>
        <span className="font-mono text-xs text-monitor-muted">T+{minutes} min</span>
      </div>

      {trace ? (
      <div className="px-4 pt-3">
        <svg viewBox="0 0 600 70" className="h-16 w-full" role="img" aria-label="Traccia ECG simulata" preserveAspectRatio="none">
          <path
            key={trace}
            className="ecg-trace"
            d={trace}
            pathLength={600}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ color: "var(--vital-normal)", animationDuration: `${ECG_SECONDS}s`, animationName: playing ? "ecg-draw" : "none", ...(playing ? {} : { strokeDashoffset: 0 }) }}
          />
        </svg>
        <div className="flex items-center justify-between gap-2 text-[10px] text-monitor-muted">
          <span>ECG simulato · singola derivazione · 6 s</span>
          <button type="button" className="rounded border border-monitor-line px-2 py-1 text-monitor-foreground" onClick={() => setPlaying((value) => !value)}>
            {playing ? "Ferma traccia" : "Avvia traccia"}
          </button>
        </div>
      </div>
      ) : vitals.heartRate !== undefined || vitals.rhythm !== undefined ? (
        <p className="px-4 pt-3 text-xs text-monitor-muted">
          {vitals.rhythm === undefined || vitals.heartRate === undefined ? "Traccia in attesa di FC e ritmo." : "Traccia non disponibile per questo ritmo."}
        </p>
      ) : null}

      <div className="grid grid-cols-2 gap-x-4 gap-y-5 p-4 sm:grid-cols-3">
        {items.map((item) => (
          <div key={item.key} className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-monitor-muted">
              {item.label}
            </div>
            <div
              className={`mt-0.5 flex items-baseline gap-1.5 font-mono ${
                item.raw === undefined ? "text-monitor-muted" : STATUS_CLASS[classifyVital(item.key, item.raw)]
              }`}
            >
              <span className="whitespace-nowrap text-2xl font-semibold leading-none sm:text-3xl">{item.value}</span>
              <span className="text-xs text-monitor-muted">{item.unit}</span>
            </div>
          </div>
        ))}
      </div>

      {vitals.rhythm !== undefined ? (
        <div className="border-t border-monitor-line px-4 py-2.5 text-xs text-monitor-muted">
          {vitals.rhythm}
        </div>
      ) : null}
    </section>
  );
}
