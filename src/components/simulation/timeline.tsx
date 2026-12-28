import { useEffect, useRef } from "react";
import { ClipboardList, Layers, MessageSquare, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Condition } from "@/lib/simulation";
import { revealKey, type SimEvent } from "@/lib/trainee-view";
import { RevealToggle } from "./reveal-toggle";

const CONDITION_STYLE: Record<Condition, string> = {
  miglioramento: "bg-vital-soft-normal text-vital-text-normal",
  stabile: "bg-secondary text-secondary-foreground",
  peggioramento: "bg-vital-soft-warning text-vital-text-warning",
  critico: "bg-vital-soft-critical text-vital-text-critical",
};

const CONDITION_LABEL: Record<Condition, string> = {
  miglioramento: "In miglioramento",
  stabile: "Stabile",
  peggioramento: "In peggioramento",
  critico: "Critico",
};

export function Timeline({
  events,
  revealed,
  onReveal,
  onEditPresentation,
}: {
  onEditPresentation?: (value: string) => void;
  events: SimEvent[];
  revealed: string[];
  onReveal: (keys: string[], show: boolean) => void;
}) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [events.length]);

  return (
    <div className="space-y-4">
      {events.map((event, index) => {
        if (event.type === "inizio") {
          return (
            <article key={event.id} className="rounded-xl border border-border bg-card p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Stethoscope className="h-4 w-4 text-primary" aria-hidden />
                  Presentazione del caso
                </div>
                <RevealToggle
                  shown={revealed.includes(revealKey.presentation)}
                  label="presentazione del caso"
                  onChange={(show) => onReveal([revealKey.presentation], show)}
                />
              </div>
              {onEditPresentation ? (
                <Textarea
                  aria-label="Presentazione del caso"
                  value={event.narrative}
                  onChange={(e) => onEditPresentation(e.target.value)}
                  rows={2}
                  maxLength={3000}
                  placeholder="Ciò che i simulanti osservano all'arrivo del paziente"
                  className="min-h-0 resize-none overflow-hidden [field-sizing:content] px-2 py-1.5 text-sm leading-relaxed"
                />
              ) : (
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                  {event.narrative}
                </p>
              )}
            </article>
          );
        }
        if (event.type === "messaggio") {
          const key = revealKey.message(event.id);
          return (
            <article key={event.id} className="rounded-xl border border-border bg-accent p-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <MessageSquare className="h-4 w-4 text-primary" aria-hidden />
                  Messaggio ai simulanti
                </div>
                <RevealToggle
                  shown={revealed.includes(key)}
                  label="messaggio"
                  onChange={(show) => onReveal([key], show)}
                />
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {event.text}
              </p>
            </article>
          );
        }
        if (event.type === "stato") {
          const key = revealKey.narrative(event.id);
          return (
            <article key={event.id} className="rounded-xl border border-primary/30 bg-card p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Layers className="h-3.5 w-3.5" aria-hidden />
                Stato applicato dal docente · {event.name || "senza nome"}
              </div>
              {event.narrative.trim() ? (
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{event.narrative}</p>
                  <RevealToggle
                    shown={revealed.includes(key)}
                    label={`descrizione dello stato ${event.name}`}
                    onChange={(show) => onReveal([key], show)}
                  />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Parametri ed esame obiettivo aggiornati.</p>
              )}
            </article>
          );
        }
        const narrativeKey = revealKey.narrative(event.id);
        const findingKeys = event.findings.map((_, i) => revealKey.finding(event.id, i));
        const allKeys = [narrativeKey, ...findingKeys];
        const allShown = allKeys.every((k) => revealed.includes(k));
        const turnLabel = `turno ${index}`;
        return (
          <article key={event.id} className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 rounded-lg bg-secondary p-3">
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <ClipboardList className="h-3.5 w-3.5" aria-hidden />
                Decisione del team
              </div>
              <p className="whitespace-pre-line text-sm text-foreground">{event.action}</p>
              {event.directive ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  <span className="font-semibold">Andamento scelto dal docente: </span>
                  {event.directive}
                </p>
              ) : null}
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {event.narrative}
              </p>
              <RevealToggle
                shown={revealed.includes(narrativeKey)}
                label={`evoluzione, ${turnLabel}`}
                onChange={(show) => onReveal([narrativeKey], show)}
              />
            </div>
            {event.findings.length > 0 ? (
              <ul className="mt-3 space-y-2 rounded-lg border border-border bg-background p-3 text-sm">
                {event.findings.map((finding, i) => {
                  const key = findingKeys[i] ?? "";
                  return (
                    <li key={key} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <span className="text-foreground">{finding}</span>
                      <RevealToggle
                        shown={revealed.includes(key)}
                        label={`reperto ${i + 1}, ${turnLabel}`}
                        onChange={(show) => onReveal([key], show)}
                      />
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${CONDITION_STYLE[event.condition]}`}
              >
                {CONDITION_LABEL[event.condition]}
              </span>
              <span className="text-xs text-muted-foreground">+{event.minutesElapsed} min</span>
              <Button
                variant="outline"
                size="sm"
                className="ml-auto"
                onClick={() => onReveal(allKeys, !allShown)}
              >
                {allShown ? "Nascondi tutto" : "Mostra tutto ai simulanti"}
              </Button>
            </div>
            {event.instructorNote ? (
              <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                <span className="font-semibold">Nota docente: </span>
                {event.instructorNote}
              </p>
            ) : null}
          </article>
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
