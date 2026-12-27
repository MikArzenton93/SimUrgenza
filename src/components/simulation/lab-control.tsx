import { FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Simulation } from "@/hooks/use-simulation";
import { revealKey } from "@/lib/trainee-view";
import { RevealToggle } from "./reveal-toggle";

export function LabControl({ sim }: { sim: Simulation }) {
  const results = sim.caseData?.laboratoryResults ?? [];
  if (results.length === 0) return null;
  const keys = results.map((_, index) => revealKey.lab(index));
  const allShown = keys.every((key) => sim.revealed.includes(key));

  return (
    <section aria-label="Esami di laboratorio" className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <FlaskConical className="h-4 w-4 text-primary" aria-hidden />
          Esami di laboratorio
        </h2>
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-2 text-xs"
          onClick={() => sim.setRevealedKeys(keys, !allShown)}
        >
          {allShown ? "Nascondi tutto" : "Mostra tutto"}
        </Button>
      </div>
      <ul className="mt-3 space-y-2">
        {results.map((result, index) => {
          const key = revealKey.lab(index);
          return (
            <li key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 text-sm">
              <span className="text-foreground">{result}</span>
              <RevealToggle
                compact
                shown={sim.revealed.includes(key)}
                label={`risultato ${index + 1}`}
                onChange={(show) => sim.setRevealedKeys([key], show)}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
