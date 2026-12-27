import { Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Simulation } from "@/hooks/use-simulation";
import { PHYSICAL_EXAM_LABEL, PHYSICAL_EXAM_STEPS } from "@/lib/simulation";
import { revealKey } from "@/lib/trainee-view";
import { RevealToggle } from "./reveal-toggle";

/** Esame obiettivo XABCDE: il docente modifica i reperti e li rivela voce per voce. */
export function ExamControl({ sim }: { sim: Simulation }) {
  const exam = sim.caseData?.physicalExam;
  const keys = PHYSICAL_EXAM_STEPS.map(revealKey.exam);
  const allShown = keys.every((key) => sim.revealed.includes(key));

  return (
    <section aria-label="Esame obiettivo XABCDE" className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Stethoscope className="h-4 w-4 text-primary" aria-hidden />
          Esame obiettivo XABCDE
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
        {PHYSICAL_EXAM_STEPS.map((step) => {
          const key = revealKey.exam(step);
          const label = `${step.toUpperCase()} · ${PHYSICAL_EXAM_LABEL[step]}`;
          return (
            <li key={step} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-2">
              <span
                aria-hidden
                className="grid h-8 w-8 place-content-center rounded-md bg-primary text-sm font-bold text-primary-foreground"
              >
                {step.toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-muted-foreground">{PHYSICAL_EXAM_LABEL[step]}</p>
                <Textarea
                  aria-label={label}
                  value={exam?.[step] ?? ""}
                  onChange={(event) => sim.updateExam(step, event.target.value)}
                  rows={1}
                  maxLength={600}
                  placeholder="Reperto non inserito"
                  className="mt-1 min-h-0 resize-none overflow-hidden [field-sizing:content] px-2 py-1.5 text-sm"
                />
              </div>
              <RevealToggle
                compact
                shown={sim.revealed.includes(key)}
                label={`esame obiettivo ${step.toUpperCase()}`}
                onChange={(show) => sim.setRevealedKeys([key], show)}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
