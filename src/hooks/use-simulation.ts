import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  startSimulation,
  advanceSimulation,
  debriefSimulation,
  hintSimulation,
} from "@/lib/simulation.functions";
import type {
  ClinicalCase,
  Vitals,
  TurnHistory,
  Debrief,
  StartInput,
  Condition,
} from "@/lib/simulation";

export type Phase = "setup" | "running" | "debrief";

export type SimEvent =
  | { id: number; type: "inizio"; narrative: string }
  | {
      id: number;
      type: "azione";
      action: string;
      narrative: string;
      findings: string[];
      condition: Condition;
      minutesElapsed: number;
      instructorNote: string;
    }
  | { id: number; type: "suggerimento"; narrative: string };

export function useSimulation() {
  const start = useServerFn(startSimulation);
  const advance = useServerFn(advanceSimulation);
  const debriefFn = useServerFn(debriefSimulation);
  const hintFn = useServerFn(hintSimulation);

  const [phase, setPhase] = useState<Phase>("setup");
  const [config, setConfig] = useState<StartInput | null>(null);
  const [caseData, setCaseData] = useState<ClinicalCase | null>(null);
  const [vitals, setVitals] = useState<Vitals | null>(null);
  const [previousVitals, setPreviousVitals] = useState<Vitals | null>(null);
  const [history, setHistory] = useState<TurnHistory[]>([]);
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [debrief, setDebrief] = useState<Debrief | null>(null);
  const [conclusion, setConclusion] = useState<{ reason: string; deceased: boolean } | null>(null);
  const nextId = useRef(1);

  const startMutation = useMutation({
    mutationFn: (input: StartInput) => start({ data: input }),
    onSuccess: (result, input) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setConfig(input);
      setCaseData(result.data);
      setVitals(result.data.vitals);
      setPreviousVitals(null);
      setHistory([]);
      setEvents([{ id: nextId.current++, type: "inizio", narrative: result.data.presentation }]);
      setTotalMinutes(0);
      setDebrief(null);
      setConclusion(null);
      setPhase("running");
    },
    onError: () => toast.error("Non riesco a generare il caso. Controlla la connessione e riprova."),
  });

  const advanceMutation = useMutation({
    mutationFn: (action: string) => {
      if (!caseData || !vitals) throw new Error("Nessun caso attivo");
      return advance({
        data: { clinicalCase: caseData, vitals, history, action, totalMinutes },
      });
    },
    onSuccess: (result, action) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const turn = result.data;
      setPreviousVitals(vitals);
      setVitals(turn.vitals);
      setTotalMinutes((m) => m + Math.round(turn.minutesElapsed));
      setHistory((h) => [
        ...h,
        {
          action,
          narrative: turn.narrative,
          findings: turn.findings,
          minutesElapsed: turn.minutesElapsed,
          condition: turn.condition,
        },
      ]);
      setEvents((e) => [
        ...e,
        {
          id: nextId.current++,
          type: "azione",
          action,
          narrative: turn.narrative,
          findings: turn.findings,
          condition: turn.condition,
          minutesElapsed: turn.minutesElapsed,
          instructorNote: turn.instructorNote,
        },
      ]);
      if (turn.caseConcluded) {
        setConclusion({ reason: turn.conclusionReason, deceased: turn.patientDeceased });
      }
    },
    onError: () => toast.error("Non riesco a elaborare l'azione. Riprova."),
  });

  const debriefMutation = useMutation({
    mutationFn: () => {
      if (!caseData) throw new Error("Nessun caso attivo");
      return debriefFn({ data: { clinicalCase: caseData, history, totalMinutes } });
    },
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setDebrief(result.data);
      setPhase("debrief");
    },
    onError: () => toast.error("Non riesco a generare il debriefing. Riprova."),
  });

  const hintMutation = useMutation({
    mutationFn: () => {
      if (!caseData || !vitals) throw new Error("Nessun caso attivo");
      return hintFn({ data: { clinicalCase: caseData, vitals, history } });
    },
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setEvents((e) => [
        ...e,
        { id: nextId.current++, type: "suggerimento", narrative: result.data },
      ]);
    },
    onError: () => toast.error("Non riesco a ottenere un suggerimento. Riprova."),
  });

  function reset() {
    setPhase("setup");
    setConfig(null);
    setCaseData(null);
    setVitals(null);
    setPreviousVitals(null);
    setHistory([]);
    setEvents([]);
    setTotalMinutes(0);
    setDebrief(null);
    setConclusion(null);
  }

  return {
    phase,
    config,
    caseData,
    vitals,
    previousVitals,
    events,
    totalMinutes,
    debrief,
    conclusion,
    starting: startMutation.isPending,
    advancing: advanceMutation.isPending,
    debriefing: debriefMutation.isPending,
    hinting: hintMutation.isPending,
    start: startMutation.mutate,
    submitAction: advanceMutation.mutate,
    finish: debriefMutation.mutate,
    requestHint: hintMutation.mutate,
    reset,
  };
}
