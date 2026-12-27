import { useEffect, useState } from "react";
import { buildEcgTrace, ECG_SECONDS } from "@/lib/ecg-trace";
import { buildCapnogram, buildPlethTrace } from "@/lib/monitor-waves";
import { classifyVital, type VitalKey, type VitalStatus } from "@/lib/simulation";
import type { TraineeView } from "@/lib/trainee-view";

const dash = "--";
const round = (value: number | undefined) => (value === undefined ? dash : String(Math.round(value)));

/** Colore di ogni parametro, come sui monitor-defibrillatori reali. */
type Channel = "ecg" | "spo2" | "co2" | "pressure" | "resp" | "neutral";
const CHANNEL_COLOR: Record<Channel, string> = {
  ecg: "var(--monitor-ecg)",
  spo2: "var(--monitor-spo2)",
  co2: "var(--monitor-co2)",
  pressure: "var(--monitor-pressure)",
  resp: "var(--monitor-resp)",
  neutral: "var(--monitor-foreground)",
};

const ALARM_CLASS: Record<VitalStatus, string> = {
  normal: "border-monitor-line",
  warning: "border-vital-warning",
  critical: "border-vital-critical monitor-alarm",
};

function status(key: VitalKey, value: number | undefined): VitalStatus {
  return value === undefined ? "normal" : classifyVital(key, value);
}

function Numeric({
  label,
  value,
  unit,
  channel,
  alarm,
  size = "md",
}: {
  label: string;
  value: string;
  unit: string;
  channel: Channel;
  alarm: VitalStatus;
  size?: "lg" | "md";
}) {
  const hidden = value === dash || value.startsWith(dash);
  return (
    <div
      className={`min-w-0 rounded-lg border-2 bg-monitor-panel px-3 py-2 ${ALARM_CLASS[alarm]}`}
      style={{ color: hidden ? "var(--monitor-muted)" : CHANNEL_COLOR[channel] }}
    >
      <div className="flex items-baseline justify-between gap-2 text-xs font-bold uppercase tracking-wider sm:text-sm">
        <span>{label}</span>
        <span className="font-medium normal-case tracking-normal opacity-80">{unit}</span>
      </div>
      <div
        className={`mt-1 whitespace-nowrap text-right font-mono font-bold leading-none tabular-nums ${
          size === "lg" ? "text-5xl sm:text-6xl lg:text-7xl" : "text-4xl sm:text-5xl"
        }`}
      >
        {value}
      </div>
      {alarm !== "normal" && !hidden ? (
        <div
          className={`mt-1 text-right text-[11px] font-bold uppercase tracking-wider ${
            alarm === "critical" ? "text-vital-critical" : "text-vital-warning"
          }`}
        >
          {alarm === "critical" ? "Allarme" : "Attenzione"}
        </div>
      ) : null}
    </div>
  );
}

function Wave({
  path,
  channel,
  label,
  ariaLabel,
  playing,
  tall = false,
}: {
  path: string | null;
  channel: Channel;
  label: string;
  ariaLabel: string;
  playing: boolean;
  tall?: boolean;
}) {
  return (
    <div className={`relative min-w-0 rounded-lg bg-monitor-panel ${tall ? "h-28 sm:h-36" : "h-20 sm:h-24"}`}>
      <span
        className="absolute left-2 top-1 text-[11px] font-bold uppercase tracking-wider"
        style={{ color: CHANNEL_COLOR[channel] }}
      >
        {label}
      </span>
      {path ? (
        <svg
          viewBox="0 0 600 70"
          className="h-full w-full"
          role="img"
          aria-label={ariaLabel}
          preserveAspectRatio="none"
        >
          <path
            key={path}
            className="ecg-trace"
            d={path}
            pathLength={600}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            style={{
              color: CHANNEL_COLOR[channel],
              animationDuration: `${ECG_SECONDS}s`,
              animationName: playing ? "ecg-draw" : "none",
              ...(playing ? {} : { strokeDashoffset: 0 }),
            }}
          />
        </svg>
      ) : (
        <div className="grid h-full place-content-center text-xs text-monitor-muted">Curva non disponibile</div>
      )}
    </div>
  );
}

/** Monitor dei simulanti in stile monitor-defibrillatore: mostra "--" per i parametri non ancora rivelati. */
export function VitalsMonitor({ vitals, minutes }: { vitals: TraineeView["vitals"]; minutes: number }) {
  const ecg = buildEcgTrace(vitals.rhythm, vitals.heartRate);
  // Le curve usano solo valori già rivelati: nessuna frequenza trapela da un'onda.
  const pleth = vitals.spo2 === undefined ? null : buildPlethTrace(vitals.rhythm, vitals.heartRate);
  const capno = buildCapnogram(vitals.respiratoryRate, vitals.etco2);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!preference.matches);
    const onChange = () => setPlaying(!preference.matches);
    preference.addEventListener("change", onChange);
    return () => preference.removeEventListener("change", onChange);
  }, []);

  const ecgMessage =
    vitals.rhythm === undefined || vitals.heartRate === undefined
      ? "Traccia in attesa di FC e ritmo."
      : "Traccia non disponibile per questo ritmo.";
  const rowClass = "grid grid-cols-[minmax(0,1fr)_8.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_13rem] lg:grid-cols-[minmax(0,1fr)_16rem]";

  return (
    <section
      aria-label="Monitor del paziente"
      className="overflow-hidden rounded-2xl border-4 border-monitor-bezel bg-monitor text-monitor-foreground shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-monitor-line px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-vital-normal opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-vital-normal" />
          </span>
          <span className="text-sm font-bold uppercase tracking-widest">Monitor paziente</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-base font-semibold tabular-nums">T+{minutes} min</span>
          <button
            type="button"
            className="rounded border border-monitor-line px-2 py-1 text-xs text-monitor-foreground"
            onClick={() => setPlaying((value) => !value)}
          >
            {playing ? "Ferma traccia" : "Avvia traccia"}
          </button>
        </div>
      </div>

      <div className="space-y-2 p-2 sm:p-3">
        <div className={rowClass}>
          {ecg ? (
            <Wave path={ecg} channel="ecg" label="ECG II" ariaLabel="Traccia ECG simulata" playing={playing} tall />
          ) : (
            <div className="grid h-28 place-content-center rounded-lg bg-monitor-panel px-3 text-center text-sm text-monitor-muted sm:h-36">
              {vitals.heartRate !== undefined || vitals.rhythm !== undefined ? ecgMessage : "ECG non collegato"}
            </div>
          )}
          <Numeric
            label="FC"
            value={round(vitals.heartRate)}
            unit="bpm"
            channel="ecg"
            alarm={status("heartRate", vitals.heartRate)}
            size="lg"
          />
        </div>
        <div className={rowClass}>
          <Wave path={pleth} channel="spo2" label="Pleth" ariaLabel="Curva pletismografica simulata" playing={playing} />
          <Numeric label="SpO₂" value={round(vitals.spo2)} unit="%" channel="spo2" alarm={status("spo2", vitals.spo2)} />
        </div>
        <div className={rowClass}>
          <Wave path={capno} channel="co2" label="CO₂" ariaLabel="Capnogramma simulato" playing={playing} />
          <Numeric
            label="etCO₂"
            value={round(vitals.etco2)}
            unit="mmHg"
            channel="co2"
            alarm={status("etco2", vitals.etco2)}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Numeric
            label="PA"
            value={vitals.systolic === undefined ? dash : `${round(vitals.systolic)}/${round(vitals.diastolic)}`}
            unit="mmHg"
            channel="pressure"
            alarm={status("systolic", vitals.systolic)}
          />
          <Numeric
            label="FR"
            value={round(vitals.respiratoryRate)}
            unit="atti/min"
            channel="resp"
            alarm={status("respiratoryRate", vitals.respiratoryRate)}
          />
          <Numeric
            label="Temp"
            value={vitals.temperature === undefined ? dash : vitals.temperature.toFixed(1)}
            unit="°C"
            channel="neutral"
            alarm={status("temperature", vitals.temperature)}
          />
          <Numeric label="GCS" value={round(vitals.gcs)} unit="/15" channel="neutral" alarm={status("gcs", vitals.gcs)} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-monitor-line px-4 py-2 text-sm">
        <span className="font-medium">{vitals.rhythm ?? "Ritmo non rilevato"}</span>
        <span className="text-xs text-monitor-muted">Curve simulate · 6 s</span>
      </div>
    </section>
  );
}
