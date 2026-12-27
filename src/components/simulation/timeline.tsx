import { useEffect, useRef } from "react";
import { ClipboardList, Lightbulb, Stethoscope } from "lucide-react";
import type { Condition, Mode } from "@/lib/simulation";
import type { SimEvent } from "@/hooks/use-simulation";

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

export function Timeline({ events, mode }: { events: SimEvent[]; mode: Mode }) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [events.length]);

  return (
    <div className="space-y-4">
      {events.map((event) => {
        if (event.type === "inizio") {
          return (
            <article key={event.id} className="rounded-xl border border-border bg-card p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Stethoscope className="h-4 w-4 text-primary" aria-hidden />
                Presentazione del caso
              </div>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                {event.narrative}
              </p>
            </article>
          );
        }
        if (event.type === "suggerimento") {
          return (
            <article key={event.id} className="rounded-xl border border-border bg-accent p-4">
              <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Lightbulb className="h-4 w-4 text-primary" aria-hidden />
                Suggerimento del docente
              </div>
              <p className="text-sm leading-relaxed text-foreground">{event.narrative}</p>
            </article>
          );
        }
        return (
          <article key={event.id} className="rounded-xl border border-border bg-card p-4">
            <div className="mb-3 rounded-lg bg-secondary p-3">
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <ClipboardList className="h-3.5 w-3.5" aria-hidden />
                {mode === "gruppo" ? "Decisione del team" : "La tua azione"}
              </div>
              <p className="whitespace-pre-line text-sm text-foreground">{event.action}</p>
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
              {event.narrative}
            </p>
            {event.findings.length > 0 ? (
              <ul className="mt-3 space-y-1.5 rounded-lg border border-border bg-background p-3 text-sm">
                {event.findings.map((finding, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden />
                    <span className="text-foreground">{finding}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${CONDITION_STYLE[event.condition]}`}
              >
                {CONDITION_LABEL[event.condition]}
              </span>
              <span className="text-xs text-muted-foreground">+{event.minutesElapsed} min</span>
            </div>
            {mode === "gruppo" && event.instructorNote ? (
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
