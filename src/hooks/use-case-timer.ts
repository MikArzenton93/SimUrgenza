import { useEffect, useRef, useState } from "react";
import type { Simulation } from "@/hooks/use-simulation";
import {
  composeTimedTurn,
  nextDueEvolution,
  timedStages,
  type TimedCourse,
  type TimedEvolution,
  type TimedStatus,
} from "@/lib/timed-evolutions";

/** Timer del caso in tempo reale ed evoluzioni programmate: tutto resta sul dispositivo del docente. */
export function useCaseTimer(sim: Simulation) {
  const [accumulated, setAccumulated] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  // Gli stati del caso con un tempo sono già in elenco all'apertura: scattano solo a timer avviato.
  const [items, setItems] = useState<TimedEvolution[]>(() => timedStages(sim.caseData?.stages ?? []));
  const [askFirst, setAskFirst] = useState(false);
  const nextId = useRef(items.length + 1);

  useEffect(() => {
    if (startedAt === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [startedAt]);

  const running = startedAt !== null;
  const elapsed = Math.floor((accumulated + (running ? Math.max(0, now - startedAt) : 0)) / 1000);
  const blocked = sim.advancing || sim.debriefing || sim.conclusion !== null;

  function setStatus(id: number, status: TimedStatus) {
    setItems((list) => list.map((item) => (item.id === id ? { ...item, status } : item)));
  }

  function apply(item: TimedEvolution) {
    if (blocked) return;
    if (item.stage) {
      // Uno stato preparato si applica subito, senza chiamare l'IA.
      setStatus(item.id, sim.applyStage(item.stage.id) ? "applicata" : "in-attesa");
      return;
    }
    setStatus(item.id, "in-corso");
    sim.submitAction(composeTimedTurn(item), {
      // Se l'evoluzione non riesce resta in attesa: il docente decide se riprovare.
      onSettled: (result) => setStatus(item.id, result?.ok ? "applicata" : "in-attesa"),
    });
  }

  const due = nextDueEvolution(items, elapsed);
  useEffect(() => {
    if (!due) return;
    if (askFirst) setStatus(due.id, "in-attesa");
    else apply(due);
    // `apply` legge lo stato corrente: basta rieseguire quando cambia ciò che elenchiamo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [due?.id, askFirst, blocked]);

  return {
    elapsed,
    running,
    items,
    askFirst,
    blocked,
    setAskFirst,
    start() {
      const time = Date.now();
      setNow(time);
      setStartedAt(time);
    },
    pause() {
      if (startedAt === null) return;
      setAccumulated((value) => value + Math.max(0, Date.now() - startedAt));
      setStartedAt(null);
    },
    reset() {
      setAccumulated(0);
      setStartedAt(null);
      setItems((list) =>
        list.map((item) => (item.status === "in-attesa" ? { ...item, status: "programmata" } : item)),
      );
    },
    add(minutes: number, course: TimedCourse, note: string, stage?: { id: string; name: string }) {
      const id = nextId.current++;
      setItems((list) =>
        [
          ...list,
          { id, atSeconds: minutes * 60, course, note: note.trim(), status: "programmata" as const, ...(stage ? { stage } : {}) },
        ].sort(
          (a, b) => a.atSeconds - b.atSeconds || a.id - b.id,
        ),
      );
    },
    remove(id: number) {
      setItems((list) => list.filter((item) => item.id !== id || item.status === "in-corso"));
    },
    applyNow(id: number) {
      const item = items.find((entry) => entry.id === id);
      if (item && (item.status === "programmata" || item.status === "in-attesa")) apply(item);
    },
  };
}
