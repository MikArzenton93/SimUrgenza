import { useEffect, useRef, useState } from "react";
import {
  Activity,
  ClipboardList,
  ExternalLink,
  FileText,
  MessageSquare,
  Stethoscope,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { describeSource } from "@/lib/media-sources";
import { PHYSICAL_EXAM_LABEL, PHYSICAL_EXAM_STEPS } from "@/lib/simulation";
import { MEDIA_KIND_LABEL, orderResults, type FeedItem, type TraineeView } from "@/lib/trainee-view";
import { DebriefView } from "./debrief";
import { VentilatorPanel } from "./ventilator-panel";
import { VitalsMonitor } from "./vitals-monitor";

const FEED_LABEL: Record<FeedItem["kind"], string> = {
  presentazione: "Presentazione del caso",
  anamnesi: "Anamnesi",
  evoluzione: "Evoluzione",
  reperto: "Reperto",
  laboratorio: "Laboratorio",
  emogas: "Emogas",
  messaggio: "Dal docente",
};

function FeedIcon({ kind }: { kind: FeedItem["kind"] }) {
  const className = "h-4 w-4 text-primary";
  if (kind === "presentazione") return <Stethoscope className={className} aria-hidden />;
  if (kind === "messaggio") return <MessageSquare className={className} aria-hidden />;
  if (kind === "reperto" || kind === "laboratorio" || kind === "emogas") {
    return <FileText className={className} aria-hidden />;
  }
  return <ClipboardList className={className} aria-hidden />;
}

/** Suoni sul dispositivo del simulante: partono solo dopo che ha attivato l'audio. */
function useTraineeAudio(view: TraineeView, enabled: boolean) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sound = view.sound;
  const soundNonce = sound?.nonce ?? null;
  const soundUrl = sound?.url ?? null;
  const soundLoop = sound?.loop ?? false;

  useEffect(() => {
    if (!enabled || soundNonce === null || soundUrl === null) return;
    const audio = new Audio(soundUrl);
    audio.loop = soundLoop;
    audioRef.current = audio;
    void audio.play().catch(() => undefined);
    return () => {
      audio.pause();
      audioRef.current = null;
    };
  }, [enabled, soundNonce, soundUrl, soundLoop]);

  const heartRate = view.vitals.heartRate;
  const beep = enabled && view.monitorBeep && heartRate !== undefined && heartRate > 0;
  useEffect(() => {
    if (!beep || heartRate === undefined) return;
    const context = contextRef.current ?? new AudioContext();
    contextRef.current = context;
    void context.resume();
    const interval = 60_000 / Math.min(Math.max(heartRate, 20), 250);
    const tick = () => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.12, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.09);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.1);
    };
    tick();
    const timer = setInterval(tick, interval);
    return () => clearInterval(timer);
  }, [beep, heartRate]);
}

export function TraineeScreen({ view, code }: { view: TraineeView; code: string }) {
  const [audioEnabled, setAudioEnabled] = useState(false);
  useTraineeAudio(view, audioEnabled);

  if (view.debrief) {
    return (
      <DebriefView
        debrief={view.debrief.debrief}
        title={view.debrief.title}
        idealCourse={view.debrief.idealCourse}
        totalMinutes={view.debrief.totalMinutes}
      />
    );
  }

  const spotlight = view.media.find((m) => m.id === view.spotlightId) ?? null;
  const others = view.media.filter((m) => m.id !== view.spotlightId);
  const hasVitals = Object.keys(view.vitals).length > 0;
  const feed = [...view.feed].reverse();
  const laboratory = orderResults(view.feed.filter((item) => item.kind === "laboratorio"), "laboratorio");
  const bloodGas = orderResults(view.feed.filter((item) => item.kind === "emogas"), "emogas");
  const otherFeed = feed.filter((item) => item.kind !== "laboratorio" && item.kind !== "emogas");
  const examSteps = PHYSICAL_EXAM_STEPS.filter((step) => view.exam[step] !== undefined);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Activity className="h-4 w-4 text-primary" aria-hidden />
              SimUrgenza · sessione {code}
            </div>
            <h1 className="truncate text-lg font-semibold text-foreground">
              {view.patient.name}, {view.patient.age} anni, {view.patient.sex}
            </h1>
          </div>
          <Button
            size="sm"
            variant={audioEnabled ? "outline" : "default"}
            aria-pressed={audioEnabled}
            onClick={() => setAudioEnabled((v) => !v)}
          >
            {audioEnabled ? (
              <Volume2 className="mr-2 h-4 w-4" aria-hidden />
            ) : (
              <VolumeX className="mr-2 h-4 w-4" aria-hidden />
            )}
            {audioEnabled ? "Audio attivo" : "Attiva l'audio"}
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        {hasVitals ? (
          <VitalsMonitor vitals={view.vitals} waves={view.waves} minutes={view.minutes} />
        ) : (
          <section className="rounded-2xl border border-dashed border-border p-5 text-sm text-muted-foreground">
            Monitor non collegato: T+{view.minutes} min.
          </section>
        )}
        {view.ventilator ? <VentilatorPanel ventilator={view.ventilator} code={code} /> : null}
        <div className={examSteps.length > 0 || view.sound ? "grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]" : ""}>
        <div className="space-y-4">
          {examSteps.length > 0 ? (
            <section aria-label="Esame obiettivo" className="rounded-xl border border-border bg-card p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Stethoscope className="h-4 w-4 text-primary" aria-hidden />
                Esame obiettivo
              </h2>
              <dl className="mt-3 space-y-3">
                {examSteps.map((step) => (
                  <div key={step} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3">
                    <dt
                      className="grid h-8 w-8 place-content-center rounded-md bg-primary text-sm font-bold text-primary-foreground"
                      aria-label={PHYSICAL_EXAM_LABEL[step]}
                    >
                      {step.toUpperCase()}
                    </dt>
                    <dd className="min-w-0">
                      <p className="text-xs font-semibold text-muted-foreground">{PHYSICAL_EXAM_LABEL[step]}</p>
                      <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                        {view.exam[step]}
                      </p>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          {view.sound && audioEnabled ? (
            <div className="rounded-xl border border-primary/30 bg-accent p-3 text-sm text-foreground">
              <p className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                In ascolto: {view.sound.title}
              </p>
              {view.sound.credit ? (
                <p className="mt-1 text-xs text-muted-foreground">Audio: {view.sound.credit}</p>
              ) : null}
            </div>
          ) : null}
          {view.sound && !audioEnabled ? (
            <p className="rounded-xl border border-border bg-vital-soft-warning p-3 text-sm text-vital-text-warning">
              Il docente sta riproducendo un suono: attiva l&apos;audio per ascoltarlo.
            </p>
          ) : null}
        </div>

        <div className="min-w-0 space-y-4">
          {spotlight ? <MediaFigure item={spotlight} large /> : null}
          {others.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {others.map((item) => (
                <MediaFigure key={item.id} item={item} />
              ))}
            </div>
          ) : null}

          {feed.length === 0 && view.media.length === 0 && examSteps.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
              Il caso è iniziato. Le informazioni compariranno qui man mano che il docente le rende
              disponibili.
            </p>
          ) : null}

          {laboratory.length > 0 || bloodGas.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {laboratory.length > 0 ? (
                <ResultCard title="Esami di laboratorio" kind="laboratorio" items={laboratory} />
              ) : null}
              {bloodGas.length > 0 ? (
                <ResultCard title="Emogas" kind="emogas" items={bloodGas} />
              ) : null}
            </div>
          ) : null}

          {otherFeed.map((item, index) => (
            <article
              key={item.key}
              className={`rounded-xl border bg-card p-4 ${
                index === 0 ? "border-primary/40" : "border-border"
              }`}
            >
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
                <FeedIcon kind={item.kind} />
                {FEED_LABEL[item.kind]}
              </div>
              {item.action ? (
                <p className="mb-2 rounded-lg bg-secondary p-2 text-sm text-muted-foreground">
                  <span className="font-semibold">Decisione del team: </span>
                  {item.action}
                </p>
              ) : null}
              <p className="whitespace-pre-line text-base leading-relaxed text-foreground">
                {item.text}
              </p>
            </article>
          ))}
        </div>
        </div>
      </main>
    </div>
  );
}

function ResultCard({
  title,
  kind,
  items,
}: {
  title: string;
  kind: "laboratorio" | "emogas";
  items: FeedItem[];
}) {
  return (
    <section aria-label={title} className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
        <FeedIcon kind={kind} />
        <h2>{title}</h2>
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.key}
            className="whitespace-pre-line rounded-lg bg-secondary/60 px-3 py-2 text-sm leading-relaxed text-foreground"
          >
            {item.text}
          </li>
        ))}
      </ul>
    </section>
  );
}

function MediaFigure({ item, large = false }: { item: TraineeView["media"][number]; large?: boolean }) {
  const source = describeSource(item.sourceUrl);
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-card">
      <img
        src={item.imageUrl}
        alt={`${MEDIA_KIND_LABEL[item.kind]}: ${item.title}`}
        referrerPolicy="no-referrer"
        className={`w-full bg-monitor object-contain ${large ? "max-h-[70vh]" : "max-h-72"}`}
      />
      <figcaption className="p-3">
        <p className="text-sm font-semibold text-foreground">
          {MEDIA_KIND_LABEL[item.kind]} · {item.title}
        </p>
        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground underline"
        >
          Fonte: {source?.name ?? "pagina di origine"}
          {source?.licence ? ` (${source.licence})` : ""}
          <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
        {item.credit ? <p className="mt-0.5 text-xs text-muted-foreground">{item.credit}</p> : null}
      </figcaption>
    </figure>
  );
}
