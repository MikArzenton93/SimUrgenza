import { useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  startSimulation,
  advanceSimulation,
  debriefSimulation,
} from "@/lib/simulation.functions";
import type {
  ClinicalCase,
  Vitals,
  TurnHistory,
  Debrief,
  StartInput,
  PhysicalExamStep,
  Setting,
} from "@/lib/simulation";
import { catalogMediaItem, planExamMaterial, type ReadyExam } from "@/lib/exam-ready";
import type { ComposedTurn } from "@/lib/quick-actions";
import { saverRequest } from "@/lib/credit-saver";
import { readRecentCases, rememberGeneratedCase } from "@/lib/case-variety";
import { prepareNormalExam, type NormalExamKind } from "@/lib/normal-exams";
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
import { applyStage as applyStageToCase, stageHistory } from "@/lib/case-stages";
import {
  clampVentilatorSettings,
  defaultVentilatorSettings,
  sameVentilatorSettings,
  ventilatorTurn,
  type VentSupport,
  type VentilatorSettings,
  type VentilatorState,
} from "@/lib/ventilator";

/** Ventilatore sul pannello docente: `pending` segnala impostazioni non ancora applicate al paziente. */
export type InstructorVentilator = VentilatorState & { shown: boolean; pending: boolean; fromTrainees: boolean };

export type Phase = "setup" | "running" | "debrief";

export function useSimulation() {
  const start = useServerFn(startSimulation);
  const advance = useServerFn(advanceSimulation);
  const debriefFn = useServerFn(debriefSimulation);

  const [phase, setPhase] = useState<Phase>("setup");
  const [config, setConfig] = useState<StartInput | null>(null);
  // "preparato": caso scritto a mano o ripreso dai casi salvati, senza generazione.
  const [origin, setOrigin] = useState<"generato" | "preparato">("generato");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [caseData, setCaseData] = useState<ClinicalCase | null>(null);
  const [vitals, setVitals] = useState<Vitals | null>(null);
  const [history, setHistory] = useState<TurnHistory[]>([]);
  const [events, setEvents] = useState<SimEvent[]>([]);
  const [totalMinutes, setTotalMinutes] = useState(0);
  const [debrief, setDebrief] = useState<Debrief | null>(null);
  const [conclusion, setConclusion] = useState<{ reason: string; deceased: boolean } | null>(null);
  // Vero se in questo caso ha risposto almeno una volta il modello di riserva: resta sul dispositivo del docente.
  const [fallbackUsed, setFallbackUsed] = useState(false);
  // Vero se il risparmio crediti era acceso ma l'ultima richiesta ha usato i crediti Lovable.
  const [saverMissed, setSaverMissed] = useState(false);
  function noteEngine(result: { fallback?: true; saverMissed?: true }) {
    if (result.fallback) setFallbackUsed(true);
    setSaverMissed(result.saverMissed === true);
  }

  // Ciò che i simulanti vedono: nulla finché il docente non lo rivela.
  const [revealed, setRevealed] = useState<string[]>([]);
  const [visibleVitals, setVisibleVitals] = useState<VitalField[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [spotlightId, setSpotlightId] = useState<string | null>(null);
  const [sounds, setSounds] = useState<SoundItem[]>([]);
  const [playing, setPlaying] = useState<PlayingSound | null>(null);
  const [monitorBeep, setMonitorBeep] = useState(false);
  const [debriefShared, setDebriefShared] = useState(false);
  // Checklist del caso, opzioni rapide ed esami pronti da mostrare: tutto riservato al docente.
  const [checklistDone, setChecklistDone] = useState<number[]>([]);
  const [checklistSent, setChecklistSent] = useState<number[]>([]);
  const [caseOptions, setCaseOptions] = useState<string[]>([]);
  const [readyExams, setReadyExams] = useState<ReadyExam[]>([]);
  const [autoShowExams, setAutoShowExams] = useState(false);
  const [ventilator, setVentilator] = useState<InstructorVentilator | null>(null);
  const [currentStageId, setCurrentStageId] = useState<string | null>(null);
  const nextId = useRef(1);
  // Stato più recente per i risultati che arrivano mentre il docente continua a lavorare.
  const latest = useRef({ caseData, media, revealed, autoShowExams, checklistDone });
  latest.current = { caseData, media, revealed, autoShowExams, checklistDone };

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
      ventilator,
    });
  }, [
    ventilator,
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
    setFallbackUsed(false);
    setSaverMissed(false);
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
    setChecklistDone([]);
    setChecklistSent([]);
    setCaseOptions([]);
    setReadyExams([]);
    setVentilator(null);
    setCurrentStageId(null);
  }

  function beginCase(data: ClinicalCase, input: StartInput) {
    clearCaseState();
    setConfig(input);
    setCaseData(data);
    // Le immagini scelte dalla raccolta verificata sono già pronte, ma nascoste.
    setMedia(
      (data.examMedia ?? [])
        .map(catalogMediaItem)
        .filter((item): item is MediaItem => item !== null),
    );
    setCaseOptions(data.quickOptions ?? []);
    setVitals(data.vitals);
    setEvents([{ id: nextId.current++, type: "inizio", narrative: data.presentation }]);
    setPhase("running");
  }

  /** Avvia un caso scritto a mano o ripreso dai casi salvati, senza generazione. */
  async function startCase(data: ClinicalCase, setting: Setting, fromSavedId: string | null = null) {
    setPreparing(true);
    const credentials = await session.ensure();
    setPreparing(false);
    if (!credentials) return;
    setOrigin("preparato");
    setSavedId(fromSavedId);
    beginCase(data, { difficulty: "intermedio", setting });
  }

  /** Il docente corregge anamnesi o presentazione; i simulanti vedono il testo aggiornato se è rivelato. */
  function updateCaseText(field: "patientHistory" | "presentation", value: string) {
    setCaseData((current) =>
      current
        ? field === "patientHistory"
          ? { ...current, patientHistory: value }
          : { ...current, presentation: value }
        : current,
    );
    if (field === "presentation") {
      setEvents((list) =>
        list.map((event) => (event.type === "inizio" ? { ...event, narrative: value } : event)),
      );
    }
  }

  const startMutation = useMutation({
    mutationFn: async (input: StartInput) => {
      const recent = readRecentCases();
      const [result] = await Promise.all([
        start({ data: { ...input, ...saverRequest(), ...(recent.length > 0 ? { recent } : {}) } }),
        session.ensure(),
      ]);
      return result;
    },
    onSuccess: (result, input) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setOrigin("generato");
      setSavedId(null);
      rememberGeneratedCase(result.data);
      beginCase(result.data, input);
      noteEngine(result);
    },
    onError: () => toast.error("Non riesco a generare il caso. Controlla la connessione e riprova."),
  });

  const advanceMutation = useMutation({
    mutationFn: (turn: ComposedTurn) => {
      if (!caseData || !vitals) throw new Error("Nessun caso attivo");
      return advance({
        data: {
          ...saverRequest(),
          ...(config ? { setting: config.setting } : {}),
          clinicalCase: caseData,
          vitals,
          history,
          action: turn.action,
          ...(turn.directive ? { directive: turn.directive } : {}),
          checklistDone,
          totalMinutes,
          ...(ventilator ? { ventilator: { support: ventilator.support, settings: ventilator.settings } } : {}),
        },
      });
    },
    onSuccess: (result, composed) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      noteEngine(result);
      const turn = result.data;
      const action = composed.action;
      const minute = totalMinutes + Math.round(turn.minutesElapsed);
      const current = latest.current;
      setVitals(turn.vitals);
      setTotalMinutes(minute);
      if (current.caseData) {
        const plan = planExamMaterial(
          { caseData: current.caseData, media: current.media, revealed: current.revealed, minute },
          turn,
        );
        setMedia(plan.media);
        setCaseData((data) =>
          data ? { ...data, physicalExam: turn.physicalExam, bloodGasResults: plan.bloodGasResults } : data,
        );
        if (current.autoShowExams) {
          const keys = plan.ready.flatMap((exam) => exam.keys);
          setRevealed((r) => [...r, ...keys.filter((key) => !r.includes(key))]);
          setReadyExams((list) => [...list, ...plan.ready.filter((exam) => exam.keys.length === 0)]);
        } else {
          setReadyExams((list) => [...list, ...plan.ready]);
        }
        const total = current.caseData.checklist?.length ?? 0;
        const completed = turn.completedChecklist.filter((i) => Number.isInteger(i) && i >= 0 && i < total);
        setChecklistDone((done) => [...done, ...completed.filter((i) => !done.includes(i))]);
        // Solo le voci partite con questo turno (e ancora spuntate) risultano comunicate.
        const transmitted = (composed.checklist ?? []).filter((i) => current.checklistDone.includes(i));
        setChecklistSent((sent) => Array.from(new Set([...sent, ...transmitted, ...completed])));
      }
      if (turn.nextOptions.length > 0) setCaseOptions(turn.nextOptions);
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
          ...(composed.directive ? { directive: composed.directive } : {}),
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
      return debriefFn({
        data: {
          ...saverRequest(),
          ...(config ? { setting: config.setting } : {}),
          clinicalCase: caseData,
          history,
          totalMinutes,
        },
      });
    },
    onSuccess: (result) => {
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      noteEngine(result);
      setDebrief(result.data);
      setPlaying(null);
      setMonitorBeep(false);
      setPhase("debrief");
    },
    onError: () => toast.error("Non riesco a generare il debriefing. Riprova."),
  });

  /** Porta il paziente in uno stato preparato dal docente, senza chiamare l'IA. */
  function applyStage(stageId: string): boolean {
    const stage = caseData?.stages?.find((item) => item.id === stageId);
    if (!caseData || !stage) return false;
    const applied = applyStageToCase({ caseData, revealed }, stage);
    setCaseData(applied.caseData);
    setVitals(applied.vitals);
    setRevealed(applied.revealed);
    if (applied.bloodGasChanged) setReadyExams((list) => list.filter((exam) => exam.kind !== "emogas"));
    setCurrentStageId(stage.id);
    setHistory((h) => [...h, stageHistory(stage)]);
    setEvents((e) => [
      ...e,
      { id: nextId.current++, type: "stato", name: stage.name, narrative: stage.description },
    ]);
    return true;
  }

  function startVentilator(support: VentSupport) {
    setVentilator({
      support,
      settings: defaultVentilatorSettings(support),
      shown: false,
      pending: true,
      fromTrainees: false,
    });
  }

  function changeVentilator(settings: VentilatorSettings, fromTrainees: boolean) {
    setVentilator((current) => {
      if (!current) return current;
      const next = clampVentilatorSettings(current.support, settings);
      if (sameVentilatorSettings(current.settings, next)) return current;
      return { ...current, settings: next, pending: true, fromTrainees };
    });
  }

  /** Fa evolvere il paziente secondo le impostazioni correnti del ventilatore. */
  function applyVentilator() {
    if (!ventilator) return;
    advanceMutation.mutate(ventilatorTurn(ventilator), {
      onSuccess: (result) => {
        if (result.ok) setVentilator((current) => (current ? { ...current, pending: false, fromTrainees: false } : current));
      },
    });
  }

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

  function toggleChecklist(index: number) {
    const done = checklistDone.includes(index);
    setChecklistDone((list) => (done ? list.filter((i) => i !== index) : [...list, index]));
    if (done) setChecklistSent((list) => list.filter((i) => i !== index));
  }

  function addNormalExam(kind: NormalExamKind) {
    if (!caseData) return;
    const prepared = prepareNormalExam(caseData, media, kind);
    setCaseData(prepared.caseData);
    setMedia(prepared.media);
    // Non cambia la visibilità: il docente controlla prima i valori e poi li rivela.
  }

  function updateExam(step: PhysicalExamStep, value: string) {
    setCaseData((current) =>
      current ? { ...current, physicalExam: { ...current.physicalExam, [step]: value } } : current,
    );
  }

  /** Mostra ai simulanti il materiale di un esame richiesto e lo toglie da quelli in attesa. */
  function showReadyExam(id: string) {
    const exam = readyExams.find((item) => item.id === id);
    if (!exam) return;
    setRevealedKeys(exam.keys, true);
    const lastMedia = [...exam.keys].reverse().find((key) => key.startsWith("media:"));
    if (lastMedia) setSpotlightId(lastMedia.slice("media:".length));
    setReadyExams((list) => list.filter((item) => item.id !== id));
  }

  function dismissReadyExam(id: string) {
    setReadyExams((list) => list.filter((item) => item.id !== id));
  }

  function addMedia(item: Omit<MediaItem, "id">) {
    const id = `m${nextId.current++}`;
    setMedia((m) => [...m, { ...item, id }]);
    return id;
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
    fallbackUsed,
    saverMissed,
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
    origin,
    savedId,
    setSavedId,
    history,
    starting: startMutation.isPending || preparing,
    generating: startMutation.isPending,
    startCase,
    updateCaseText,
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
    addNormalExam,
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
    checklistDone,
    checklistSent,
    caseOptions,
    readyExams,
    autoShowExams,
    setAutoShowExams,
    toggleChecklist,
    updateExam,
    showReadyExam,
    dismissReadyExam,
    currentStageId,
    applyStage,
    ventilator,
    startVentilator,
    changeVentilator,
    applyVentilator,
    setVentilatorShown: (shown: boolean) =>
      setVentilator((current) => (current ? { ...current, shown } : current)),
    stopVentilator: () => setVentilator(null),
  };
}

export type Simulation = ReturnType<typeof useSimulation>;
