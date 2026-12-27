import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { classifyVital, type VitalKey, type VitalStatus, type Vitals } from "@/lib/simulation";

const STATUS_CLASS: Record<VitalStatus, string> = {
  normal: "text-vital-normal",
  warning: "text-vital-warning",
  critical: "text-vital-critical",
};

function Trend({ current, previous }: { current: number; previous: number | undefined }) {
  if (previous === undefined || previous === current) {
    return <Minus className="h-3.5 w-3.5 text-monitor-muted" aria-hidden />;
  }
  if (current > previous) {
    return <TrendingUp className="h-3.5 w-3.5 text-monitor-muted" aria-hidden />;
  }
  return <TrendingDown className="h-3.5 w-3.5 text-monitor-muted" aria-hidden />;
}

export function VitalsMonitor({
  vitals,
  previous,
  minutes,
}: {
  vitals: Vitals;
  previous: Vitals | null;
  minutes: number;
}) {
  const items: {
    key: VitalKey;
    label: string;
    value: string;
    unit: string;
    previousValue: number | undefined;
  }[] = [
    {
      key: "heartRate",
      label: "FC",
      value: String(Math.round(vitals.heartRate)),
      unit: "bpm",
      previousValue: previous?.heartRate,
    },
    {
      key: "systolic",
      label: "PA",
      value: `${Math.round(vitals.systolic)}/${Math.round(vitals.diastolic)}`,
      unit: "mmHg",
      previousValue: previous?.systolic,
    },
    {
      key: "spo2",
      label: "SpO2",
      value: String(Math.round(vitals.spo2)),
      unit: "%",
      previousValue: previous?.spo2,
    },
    {
      key: "respiratoryRate",
      label: "FR",
      value: String(Math.round(vitals.respiratoryRate)),
      unit: "atti/min",
      previousValue: previous?.respiratoryRate,
    },
    {
      key: "gcs",
      label: "GCS",
      value: String(Math.round(vitals.gcs)),
      unit: "/15",
      previousValue: previous?.gcs,
    },
    {
      key: "temperature",
      label: "Temp",
      value: vitals.temperature.toFixed(1),
      unit: "°C",
      previousValue: previous?.temperature,
    },
  ];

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

      <div className="px-4 pt-3">
        <svg viewBox="0 0 600 60" className="h-12 w-full" aria-hidden>
          <path
            className="ecg-trace"
            d="M0 30 L50 30 L60 30 L68 18 L76 44 L84 30 L120 30 L150 30 L160 30 L168 18 L176 44 L184 30 L220 30 L250 30 L260 30 L268 18 L276 44 L284 30 L320 30 L350 30 L360 30 L368 18 L376 44 L384 30 L420 30 L450 30 L460 30 L468 18 L476 44 L484 30 L520 30 L550 30 L560 30 L568 18 L576 44 L584 30 L600 30"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            style={{ color: "var(--vital-normal)" }}
          />
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-5 p-4 sm:grid-cols-3">
        {items.map((item) => (
          <div key={item.key} className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-monitor-muted">
              {item.label}
            </div>
            <div
              className={`mt-0.5 flex items-baseline gap-1.5 font-mono ${STATUS_CLASS[classifyVital(item.key, item.key === "systolic" ? vitals.systolic : vitals[item.key])]}`}
            >
              <span className="text-2xl font-semibold leading-none sm:text-3xl">{item.value}</span>
              <span className="text-xs text-monitor-muted">{item.unit}</span>
              <Trend current={item.key === "systolic" ? vitals.systolic : vitals[item.key]} previous={item.previousValue} />
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-monitor-line px-4 py-2.5 text-xs text-monitor-muted">
        {vitals.rhythm}
      </div>
    </section>
  );
}
