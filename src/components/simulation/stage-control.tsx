import { Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Simulation } from "@/hooks/use-simulation";
import type { CaseStage } from "@/lib/simulation";

function summary(stage: CaseStage): string {
  const v = stage.vitals;
  return `FC ${v.heartRate} · PA ${v.systolic}/${v.diastolic} · SpO₂ ${v.spo2}% · FR ${v.respiratoryRate} · GCS ${v.gcs}`;
}

/** Stati preparati con il caso: il docente porta il paziente in uno stato con un tocco, senza IA. */
export function StageControl({ sim }: { sim: Simulation }) {
  const stages = sim.caseData?.stages ?? [];
  if (stages.length === 0) return null;
  const blocked = sim.advancing || sim.debriefing || sim.conclusion !== null;

  return (
    <section aria-label="Stati del caso" className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Layers className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        <h2 className="text-sm font-semibold text-foreground">Stati del caso</h2>
        <span className="ml-auto text-xs text-muted-foreground">Solo docente</span>
      </div>
      <ul className="mt-3 space-y-1.5">
        {stages.map((stage) => {
          const current = sim.currentStageId === stage.id;
          const name = stage.name || "Stato senza nome";
          return (
            <li
              key={stage.id}
              className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border px-3 py-2 ${
                current ? "border-primary bg-accent" : "border-border bg-background"
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {name}
                  {current ? <span className="text-xs font-normal text-muted-foreground"> · stato attuale</span> : null}
                  {stage.afterMinutes !== null ? (
                    <span className="text-xs font-normal text-muted-foreground"> · a {stage.afterMinutes} min di timer</span>
                  ) : null}
                </p>
                <p className="font-mono text-xs tabular-nums text-muted-foreground">{summary(stage)}</p>
                {stage.description ? (
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{stage.description}</p>
                ) : null}
              </div>
              <Button
                size="sm"
                variant={current ? "outline" : "default"}
                disabled={blocked}
                onClick={() => sim.applyStage(stage.id)}
                aria-label={`Applica lo stato: ${name}`}
              >
                {current ? "Riapplica" : "Applica"}
              </Button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        Applicando uno stato cambiano subito parametri, esame obiettivo ed emogas; la descrizione compare nella
        cronologia e resta nascosta ai simulanti finché non la mostri.
      </p>
    </section>
  );
}
