import { Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { Vitals } from "@/lib/simulation";
import { VITAL_FIELDS, type VitalField } from "@/lib/trainee-view";
import type { Simulation } from "@/hooks/use-simulation";
import { RevealToggle } from "./reveal-toggle";

type NumericKey = Exclude<keyof Vitals, "rhythm">;

const ROWS: { field: VitalField; label: string; unit: string; keys: NumericKey[] }[] = [
  { field: "heartRate", label: "FC", unit: "bpm", keys: ["heartRate"] },
  { field: "pressure", label: "PA", unit: "mmHg", keys: ["systolic", "diastolic"] },
  { field: "spo2", label: "SpO2", unit: "%", keys: ["spo2"] },
  { field: "respiratoryRate", label: "FR", unit: "atti/min", keys: ["respiratoryRate"] },
  { field: "etco2", label: "etCO₂", unit: "mmHg", keys: ["etco2"] },
  { field: "gcs", label: "GCS", unit: "/15", keys: ["gcs"] },
  { field: "temperature", label: "Temp", unit: "°C", keys: ["temperature"] },
];

const KEY_LABEL: Record<NumericKey, string> = {
  heartRate: "Frequenza cardiaca",
  systolic: "Pressione sistolica",
  diastolic: "Pressione diastolica",
  spo2: "Saturazione",
  respiratoryRate: "Frequenza respiratoria",
  etco2: "CO₂ teleespiratoria (etCO₂)",
  gcs: "Glasgow Coma Scale",
  temperature: "Temperatura",
};

/** Il docente vede e corregge tutti i parametri e decide quali compaiono sul monitor dei simulanti. */
export function MonitorControl({ sim, vitals }: { sim: Simulation; vitals: Vitals }) {
  const allShown = VITAL_FIELDS.every((f) => sim.visibleVitals.includes(f));
  const heartRateShown = sim.visibleVitals.includes("heartRate");

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Activity className="h-4 w-4 text-primary" aria-hidden />
          Monitor · T+{sim.totalMinutes} min
        </h2>
        <Button size="sm" variant="outline" onClick={() => sim.setAllVitalsVisible(!allShown)}>
          {allShown ? "Nascondi tutti" : "Mostra tutti"}
        </Button>
      </div>
      <div className="mt-3 space-y-2">
        {ROWS.map((row) => (
          <div key={row.field} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">{row.label}</span>
            <div className="flex items-center gap-1.5">
              {row.keys.map((key) => (
                <Input
                  key={key}
                  type="number"
                  inputMode="decimal"
                  step={key === "temperature" ? 0.1 : 1}
                  aria-label={KEY_LABEL[key]}
                  value={Number.isFinite(vitals[key]) ? vitals[key] : ""}
                  onChange={(e) => {
                    const value = e.target.valueAsNumber;
                    if (Number.isFinite(value)) sim.updateVitals({ [key]: value });
                  }}
                  className="h-8 min-w-0 px-2 font-mono text-sm"
                />
              ))}
              <span className="shrink-0 text-xs text-muted-foreground">{row.unit}</span>
            </div>
            <RevealToggle
              compact
              shown={sim.visibleVitals.includes(row.field)}
              label={row.label}
              onChange={(show) => sim.setVitalVisible(row.field, show)}
            />
          </div>
        ))}
        <div className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Ritmo</span>
          <Input
            aria-label="Ritmo al monitor"
            value={vitals.rhythm}
            maxLength={200}
            onChange={(e) => sim.updateVitals({ rhythm: e.target.value })}
            className="h-8 px-2 text-sm"
          />
          <RevealToggle
            compact
            shown={sim.visibleVitals.includes("rhythm")}
            label="Ritmo"
            onChange={(show) => sim.setVitalVisible("rhythm", show)}
          />
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        La traccia segue FC e Ritmo rivelati. Specifica nel ritmo eventuali QRS larghi o alterazioni ST/T; l’immagine ECG non viene letta automaticamente.
      </p>
      <label className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3 text-sm text-foreground">
        <span>
          Bip del monitor
          <span className="block text-xs text-muted-foreground">
            Segue la frequenza cardiaca; richiede la FC visibile.
          </span>
        </span>
        <Switch
          checked={sim.monitorBeep && heartRateShown}
          disabled={!heartRateShown}
          onCheckedChange={sim.setMonitorBeep}
          aria-label="Bip del monitor"
        />
      </label>
    </section>
  );
}
