import { useState } from "react";
import { Loader2, Pause, Play, RotateCcw, Timer, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { Simulation } from "@/hooks/use-simulation";
import { useCaseTimer } from "@/hooks/use-case-timer";
import { COURSES, COURSE_LABEL } from "@/lib/quick-actions";
import {
  TIMED_NOTE_MAX,
  formatClock,
  parseTimedMinutes,
  type TimedCourse,
  type TimedStatus,
} from "@/lib/timed-evolutions";

const TIMED_COURSES = COURSES.filter((course): course is TimedCourse => course !== "auto");

const STATUS_LABEL: Record<TimedStatus, string> = {
  programmata: "programmata",
  "in-attesa": "da confermare",
  "in-corso": "in corso…",
  applicata: "applicata",
};

/** Timer del caso con evoluzioni a tempo: visibile e comandato solo dal docente. */
export function CaseTimer({ sim }: { sim: Simulation }) {
  const timer = useCaseTimer(sim);
  const [minutes, setMinutes] = useState("5");
  const [course, setCourse] = useState<TimedCourse>("peggioramento");
  const [note, setNote] = useState("");
  const parsedMinutes = parseTimedMinutes(minutes);

  return (
    <section aria-label="Timer del caso" className="rounded-xl border border-border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <Timer className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          <h2 className="truncate text-sm font-semibold text-foreground">Timer</h2>
          <span
            role="timer"
            aria-label="Tempo trascorso"
            className="font-mono text-2xl font-semibold tabular-nums text-foreground"
          >
            {formatClock(timer.elapsed)}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {timer.running ? (
            <Button size="sm" variant="outline" onClick={timer.pause}>
              <Pause className="mr-1.5 h-4 w-4" aria-hidden />
              Pausa
            </Button>
          ) : (
            <Button size="sm" onClick={timer.start}>
              <Play className="mr-1.5 h-4 w-4" aria-hidden />
              {timer.elapsed > 0 ? "Riprendi" : "Avvia"}
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={timer.reset} aria-label="Azzera il timer">
            <RotateCcw className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>

      {timer.items.length > 0 ? (
        <ul aria-label="Evoluzioni a tempo" className="mt-3 space-y-1.5">
          {timer.items.map((item) => {
            const waiting = item.status === "in-attesa";
            const open = item.status === "programmata" || waiting;
            const label = item.stage ? `Stato «${item.stage.name}»` : COURSE_LABEL[item.course];
            return (
              <li
                key={item.id}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                  waiting ? "border-primary bg-accent" : "border-border bg-background"
                }`}
              >
                <div className="min-w-0">
                  <p className={item.status === "applicata" ? "text-muted-foreground" : "text-foreground"}>
                    <span className="font-mono tabular-nums">{formatClock(item.atSeconds)}</span>
                    {" · "}
                    <span className="font-medium">{label}</span>
                    <span className="text-xs text-muted-foreground"> · {STATUS_LABEL[item.status]}</span>
                  </p>
                  {item.note ? <p className="truncate text-xs text-muted-foreground">{item.note}</p> : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {item.status === "in-corso" ? (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
                  ) : null}
                  {open ? (
                    <Button
                      size="sm"
                      variant={waiting ? "default" : "outline"}
                      disabled={timer.blocked}
                      onClick={() => timer.applyNow(item.id)}
                      aria-label={`Applica ora: ${label} a ${formatClock(item.atSeconds)}`}
                    >
                      Applica ora
                    </Button>
                  ) : null}
                  {item.status !== "in-corso" ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => timer.remove(item.id)}
                      aria-label={`Togli: ${label} a ${formatClock(item.atSeconds)}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </Button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-semibold text-primary">
          Programma un'evoluzione a tempo
        </summary>
        <form
          className="mt-2 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (parsedMinutes === null) return;
            timer.add(parsedMinutes, course, note);
            setNote("");
          }}
        >
          <div className="flex flex-wrap items-center gap-2 text-sm text-foreground">
            <label htmlFor="timed-minutes">Dopo</label>
            <Input
              id="timed-minutes"
              type="number"
              inputMode="numeric"
              min={1}
              max={180}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="h-8 w-20"
            />
            <span>minuti di timer il paziente:</span>
          </div>
          <div role="group" aria-label="Andamento programmato" className="flex flex-wrap gap-1.5">
            {TIMED_COURSES.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={course === value}
                onClick={() => setCourse(value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  course === value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:border-primary/50"
                }`}
              >
                {COURSE_LABEL[value]}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input
              aria-label="Dettagli dell'evoluzione (facoltativo)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={TIMED_NOTE_MAX}
              placeholder="Dettagli, se servono: es. compare FV"
              className="h-9"
            />
            <Button type="submit" size="sm" variant="outline" disabled={parsedMinutes === null}>
              Programma
            </Button>
          </div>
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2">
            <Checkbox
              id="timed-ask-first"
              checked={timer.askFirst}
              onCheckedChange={(value) => timer.setAskFirst(value === true)}
              className="mt-0.5"
            />
            <label htmlFor="timed-ask-first" className="cursor-pointer text-xs text-muted-foreground">
              Chiedimi conferma prima di applicarla (altrimenti parte da sola allo scadere del tempo)
            </label>
          </div>
        </form>
      </details>
    </section>
  );
}
