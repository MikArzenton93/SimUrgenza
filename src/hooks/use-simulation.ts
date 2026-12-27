import { useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  startSimulation,
  advanceSimulation,
  debriefSimulation,
} from "@/lib/simulation.functions";
import type { ClinicalCase, Vitals, TurnHistory, Debrief, StartInput } from "@/lib/simulation";
import {
  buildTraineeView,
  revealKey,
  VITAL_FIELDS,
  type MediaItem,
  type PlayingSound,
  type SimEvent,
  type SoundItem,
  type VitalField,
} from "@/lib/trainee-view";
import { LIBRARY_SOUND_ITEMS } from "@/lib/sound-library";
import { useSessionPublisher } from "@/hooks/use-session";

export type Phase = "setup" | "running" | "debrief";

export function useSimulation() {
  const start = useServerFn(startSimulation);
  const advance = useServerFn(advanceSimulation);
  const debriefFn = useServerFn(debriefSimulation);

  const [phase, setPhase] = useState<Phase>("setup");
  const [config, setConfig] = useState<StartInput | null>(null);
  const [caseData, setCaseData] = useState<ClinicalCase | null>(null);
  const [vitals, setVitals] = useState<Vitals | null>(null);
  const [history, setHistory] = useState<TurnHistory[]>([]);
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [debrief, setDebrief] = useState<Debrief | null>(null);
  const [conclusion, setConclusion] = useState<{ reason: string; deceased: boolean } | null>(null);

  // Ciò che i simulanti vedono: nulla finché il docente non lo rivela.
  const [revealed, setRevealed] = useState<string[]>([]);
  const [visibleVitals, setVisibleVitals] = useState<VitalField[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [sounds, setSounds] = useState<SoundItem[]>([]);
  const [playing, setPlaying] = useState<PlayingSound | null>(null);
  const [monitorBeep, setMonitorBeep] = useState(false);
  const [debriefShared, setDebriefShared] = useState(false);
  const nextId = useRef(1);

  const view = useMemo(() => {
    if (phase === "setup" || !caseData || !vitals) return null;
    return buildTraineeView({
      caseData,
      vitals,
      totalMinutes,
      events,
      revealed,
      visibleVitals,
      media,
      spotlightId,
      sounds: [...LIBRARY_SOUND_ITEMS, ...sounds],
      playing,
      monitorBeep,
      debrief,
      debriefShared,
    });
  }, [
    phase,
    caseData,
    vitals,
    totalMinutes,
    events,
    revealed,
    visibleVitals,
    media,
    spotlightId,
    sounds,
    playing,
    monitorBeep,
    debrief,
    debriefShared,
  ]);

  const session = useSessionPublisher(view);

  function clearCaseState() {
    setHistory([]);
    setTotalMinutes(0);
    setDebrief(null);
    setConclusion(null);
    setRevealed([]);
    setVisibleVitals([]);
    setMedia([]);
    setSpotlightId(null);
    setPlaying(null);
    setMonitorBeep(false);
    setDebriefShared(false);
  }

  const startMutation = useMutation({
    mutationFn: async (input: StartInput) => {
      const [result] = await Promise.all([start({ data: input }), session.ensure()]);
      return result;
    },
    onSuccess: (result, input) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      clearCaseState();
      setConfig(input);
      setCaseData(result.data);
      setMedia(
        (result.data.preparedMedia ?? []).map((item) => ({
          ...item,
          id: `m${nextId.current++}`,
        })),
      );
      setVitals(result.data.vitals);
      setEvents([{ id: nextId.current++, type: "inizio", narrative: result.data.presentation }]);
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
      setPlaying(null);
      setMonitorBeep(false);
      setPhase("debrief");
    },
    onError: () => toast.error("Non riesco a generare il debriefing. Riprova."),
  });

  function reset() {
    setPhase("setup");
    setConfig(null);
    setCaseData(null);
    setVitals(null);
    setEvents([]);
    clearCaseState();
  }

  function setRevealedKeys(keys: string[], show: boolean) {
    setRevealed((current) =>
      show
        ? [...current, ...keys.filter((k) => !current.includes(k))]
        : current.filter((k) => !keys.includes(k)),
    );
  }

  function sendMessage(text: string) {
    const id = nextId.current++;
    setEvents((e) => [...e, { id, type: "messaggio", text }]);
    setRevealed((r) => [...r, revealKey.message(id)]);
  }

  function setVitalVisible(field: VitalField, show: boolean) {
    setVisibleVitals((current) =>
      show ? (current.includes(field) ? current : [...current, field]) : current.filter((f) => f !== field),
    );
  }

  function setAllVitalsVisible(show: boolean) {
    setVisibleVitals(show ? [...VITAL_FIELDS] : []);
    if (!show) setMonitorBeep(false);
  }

  function updateVitals(patch: Partial<Vitals>) {
    setVitals((current) => (current ? { ...current, ...patch } : current));
  }

  function updateResults(
    field: "laboratoryResults" | "bloodGasResults",
    index: number,
    value: string,
  ) {
    setCaseData((current) => {
      if (!current) return current;
      const results = [...(current[field] ?? [])];
      if (index < 0 || index >= results.length) return current;
      results[index] = value;
      return field === "laboratoryResults"
        ? { ...current, laboratoryResults: results }
        : { ...current, bloodGasResults: results };
    });
  }

  function addResult(field: "laboratoryResults" | "bloodGasResults", value: string) {
    const text = value.trim();
    if (!text) return;
    setCaseData((current) => {
      if (!current) return current;
      const results = [...(current[field] ?? []), text];
      return field === "laboratoryResults"
        ? { ...current, laboratoryResults: results }
        : { ...current, bloodGasResults: results };
    });
  }

  function addMedia(item: Omit<MediaItem, "id">) {
    setMedia((m) => [...m, { ...item, id: `m${nextId.current++}` }]);
  }

  function removeMedia(id: string) {
    setMedia((m) => m.filter((x) => x.id !== id));
    setRevealed((r) => r.filter((k) => k !== revealKey.media(id)));
    setSpotlightId((s) => (s === id ? null : s));
  }

  function setMediaVisible(id: string, show: boolean) {
    setRevealedKeys([revealKey.media(id)], show);
    setSpotlightId((s) => (show ? id : s === id ? null : s));
  }

  function addSound(title: string, url: string) {
    setSounds((s) => [...s, { id: `s${nextId.current++}`, title, url }]);
  }

  function removeSound(id: string) {
    setSounds((s) => s.filter((x) => x.id !== id));
    setPlaying((p) => (p?.soundId === id ? null : p));
  }

  function playSound(soundId: string, loop: boolean) {
    setPlaying({ soundId, loop, nonce: Date.now() });
  }

  return {
    phase,
    config,
    caseData,
    vitals,
    events,
    totalMinutes,
    debrief,
    conclusion,
    revealed,
    visibleVitals,
    media,
    spotlightId,
    sounds,
    playing,
    monitorBeep,
    debriefShared,
    session,
    starting: startMutation.isPending,
    advancing: advanceMutation.isPending,
    debriefing: debriefMutation.isPending,
    start: startMutation.mutate,
    submitAction: advanceMutation.mutate,
    finish: debriefMutation.mutate,
    reset,
    setRevealedKeys,
    sendMessage,
    setVitalVisible,
    setAllVitalsVisible,
    updateVitals,
    updateResults,
    addResult,
    addMedia,
    removeMedia,
    setMediaVisible,
    setSpotlightId,
    addSound,
    removeSound,
    playSound,
    stopSound: () => setPlaying(null),
    setMonitorBeep,
    setDebriefShared,
  };
}

export type Simulation = ReturnType<typeof useSimulation>;
