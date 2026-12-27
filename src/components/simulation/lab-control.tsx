import { useState } from "react";
import { FlaskConical, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Simulation } from "@/hooks/use-simulation";
import { revealKey } from "@/lib/trainee-view";
import { RevealToggle } from "./reveal-toggle";

type ResultField = "laboratoryResults" | "bloodGasResults";
type OptionalPanel = { label: string; text: string };

const OPTIONAL_LAB_PANELS: OptionalPanel[] = [
  {
    label: "Funzione epatica",
    text: "Funzione epatica: AST ___ U/L; ALT ___ U/L; bilirubina totale ___ mg/dL; fosfatasi alcalina ___ U/L; GGT ___ U/L",
  },
  {
    label: "Coagulazione",
    text: "Coagulazione: INR ___; aPTT ___ s; fibrinogeno ___ mg/dL; D-dimero ___ ng/mL",
  },
];

function ResultGroup({
  sim,
  field,
  title,
  results,
  keyFor,
  placeholder,
  panels = [],
}: {
  sim: Simulation;
  field: ResultField;
  title: string;
  results: string[];
  keyFor: (index: number) => string;
  placeholder: string;
  panels?: OptionalPanel[];
}) {
  const [draft, setDraft] = useState("");
  const keys = results.map((_, index) => keyFor(index));
  const allShown = results.length > 0 && keys.every((key) => sim.revealed.includes(key));

  return (
    <div className="mt-4 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        {results.length > 0 ? (
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-2 text-xs"
            onClick={() => sim.setRevealedKeys(keys, !allShown)}
          >
            {allShown ? "Nascondi tutto" : "Mostra tutto"}
          </Button>
        ) : null}
      </div>

      {results.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {results.map((result, index) => {
            const key = keyFor(index);
            return (
              <li key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                <Input
                  aria-label={`${title}: risultato ${index + 1}`}
                  value={result}
                  maxLength={1000}
                  onChange={(event) => sim.updateResults(field, index, event.target.value)}
                  className="h-8 px-2 text-sm"
                />
                <RevealToggle
                  compact
                  shown={sim.revealed.includes(key)}
                  label={`${title.toLowerCase()} ${index + 1}`}
                  onChange={(show) => sim.setRevealedKeys([key], show)}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Nessun risultato inserito.</p>
      )}

      <form
        className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!draft.trim()) return;
          sim.addResult(field, draft);
          setDraft("");
        }}
      >
        <Input
          aria-label={`Nuovo risultato: ${title}`}
          value={draft}
          maxLength={1000}
          placeholder={placeholder}
          onChange={(event) => setDraft(event.target.value)}
          className="h-8 px-2 text-sm"
        />
        <Button type="submit" size="sm" variant="outline" className="h-8 px-2" disabled={!draft.trim()}>
          <Plus className="mr-1 h-3.5 w-3.5" aria-hidden />
          Aggiungi
        </Button>
      </form>
      {panels.length > 0 ? (
        <div className="mt-3 border-t border-border pt-3">
          <p className="text-xs font-medium text-muted-foreground">Pannelli opzionali · modelli modificabili</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {panels.map((panel) => (
              <Button
                key={panel.label}
                type="button"
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs"
                onClick={() => sim.addResult(field, panel.text)}
              >
                <Plus className="mr-1 h-3.5 w-3.5" aria-hidden />
                {panel.label}
              </Button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function LabControl({ sim }: { sim: Simulation }) {
  return (
    <section aria-label="Laboratorio ed emogas" className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <FlaskConical className="h-4 w-4 text-primary" aria-hidden />
        Laboratorio ed emogas
      </h2>
      <ResultGroup
        sim={sim}
        field="laboratoryResults"
        title="Laboratorio"
        results={sim.caseData?.laboratoryResults ?? []}
        keyFor={revealKey.lab}
        placeholder="Es. Troponina I 0,12 ng/mL"
        panels={OPTIONAL_LAB_PANELS}
      />
      <ResultGroup
        sim={sim}
        field="bloodGasResults"
        title="Emogas"
        results={sim.caseData?.bloodGasResults ?? []}
        keyFor={revealKey.bloodGas}
        placeholder="Es. pH 7,28; PaO₂ 62 mmHg; PaCO₂ 48 mmHg"
      />
    </section>
  );
}
