import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Activity, AlertTriangle, CheckCircle2, Flag, Loader2, LogOut, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SaveCaseButton } from "@/components/simulation/save-case-button";
import { MediaControl } from "@/components/simulation/media-control";
import { ClinicalImageSearch } from "@/components/simulation/clinical-image-search";
import { LabControl } from "@/components/simulation/lab-control";
import { MonitorControl } from "@/components/simulation/monitor-control";
import { RevealToggle } from "@/components/simulation/reveal-toggle";
import { SessionCard } from "@/components/simulation/session-card";
import { SoundControl } from "@/components/simulation/sound-control";
import { revealKey } from "@/lib/trainee-view";
import { SetupForm } from "@/components/simulation/setup-form";
import { Timeline } from "@/components/simulation/timeline";
import { ActionPanel, CaseChecklist } from "@/components/simulation/action-panel";
import { CaseTimer } from "@/components/simulation/case-timer";
import { StageControl } from "@/components/simulation/stage-control";
import { VentilatorControl } from "@/components/simulation/ventilator-control";
import { ExamControl } from "@/components/simulation/exam-control";
import { ReadyExams } from "@/components/simulation/ready-exams";
import { InstructorPanel } from "@/components/simulation/instructor-panel";
import { DebriefView } from "@/components/simulation/debrief";
import { FallbackNotice } from "@/components/simulation/fallback-notice";
import { CreditSaverToggle } from "@/components/simulation/credit-saver-toggle";
import { useSimulation, type Simulation } from "@/hooks/use-simulation";
import { formatPatientSex } from "@/lib/simulation";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { imageQuery?: string; imageKind?: string } => ({
    ...(typeof search["imageQuery"] === "string" ? { imageQuery: search["imageQuery"] } : {}),
    ...(typeof search["imageKind"] === "string" ? { imageKind: search["imageKind"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "SimUrgenza — Simulatore di casi clinici di emergenza-urgenza" },
      {
        name: "description",
        content:
          "Casi clinici realistici e interattivi per la formazione in medicina d'emergenza-urgenza: il docente conduce dal suo pannello, i simulanti seguono dai loro dispositivi, con debriefing basato sulle linee guida.",
      },
      { property: "og:title", content: "SimUrgenza — Simulatore di casi clinici" },
      {
        property: "og:description",
        content:
          "Casi clinici di emergenza-urgenza che evolvono in base alle decisioni dei simulanti. Pannello docente e schermo dedicato ai simulanti.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const sim = useSimulation();

  if (sim.phase === "setup") {
    return (
      <SetupForm
        pending={sim.starting}
        generating={sim.generating}
        onStart={sim.start}
        onStartCase={sim.startCase}
      />
    );
  }
  if (sim.phase === "debrief" && sim.debrief && sim.caseData) {
    return (
      <>
        <FallbackNotice used={sim.fallbackUsed} missed={sim.saverMissed} className="mx-auto mt-4 max-w-3xl px-4" />
        <DebriefView
          debrief={sim.debrief}
          title={sim.caseData.title}
          idealCourse={sim.caseData.idealCourse}
          totalMinutes={sim.totalMinutes}
          instructor={{
            shared: sim.debriefShared,
            onShare: sim.setDebriefShared,
            onRestart: sim.reset,
          }}
        />
      </>
    );
  }
  return <RunningSimulation sim={sim} />;
}

function MessageBox({ onSend }: { onSend: (text: string) => void }) {
  const [value, setValue] = useState("");
  const text = value.trim();
  return (
    <form
      className="rounded-xl border border-border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text) return;
        onSend(text);
        setValue("");
      }}
    >
      <label htmlFor="trainee-message" className="mb-2 block text-sm font-semibold text-foreground">
        Messaggio diretto ai simulanti
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <Input
          id="trainee-message"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={1000}
          placeholder="Es. «Il paziente dice: mi manca il respiro»"
        />
        <Button type="submit" variant="outline" disabled={!text}>
          <Send className="mr-2 h-4 w-4" aria-hidden />
          Invia
        </Button>
      </div>
    </form>
  );
}

function RunningSimulation({ sim }: { sim: Simulation }) {
  const { caseData, vitals, config } = sim;
  if (!caseData || !vitals || !config) return null;

  const settingLabel = config.setting === "pronto-soccorso" ? "Pronto Soccorso" : "Preospedaliero";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <Activity className="h-5 w-5 text-primary" aria-hidden />
            SimUrgenza
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold text-foreground">{caseData.title}</h1>
            <p className="text-xs text-muted-foreground">
              Pannello docente · {sim.origin === "generato" ? config.difficulty : "caso preparato"} ·{" "}
              {settingLabel}
              {sim.session.credentials ? ` · codice ${sim.session.credentials.code}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SaveCaseButton
              savedId={sim.savedId}
              onSaved={sim.setSavedId}
              setting={config.setting}
              getCase={() => ({
                ...caseData,
                // Prima del primo turno si salvano anche i parametri corretti a mano.
                vitals: sim.history.length === 0 ? vitals : caseData.vitals,
              })}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={sim.debriefing || sim.advancing}
              onClick={() => sim.finish()}
            >
              <Flag className="mr-2 h-4 w-4" aria-hidden />
              Termina e debriefing
            </Button>
            <Button variant="ghost" size="sm" onClick={sim.reset} aria-label="Esci dalla simulazione">
              <LogOut className="h-4 w-4" aria-hidden />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] px-4 py-6">
        <CreditSaverToggle compact className="mb-4" />
        <FallbackNotice used={sim.fallbackUsed} missed={sim.saverMissed} className="mb-4" />
        {sim.conclusion ? (
          <div
            className={`mb-6 flex flex-wrap items-center gap-3 rounded-xl border p-4 ${
              sim.conclusion.deceased
                ? "border-destructive/40 bg-vital-soft-critical"
                : "border-primary/30 bg-accent"
            }`}
          >
            {sim.conclusion.deceased ? (
              <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" aria-hidden />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden />
            )}
            <p className="min-w-0 flex-1 text-sm text-foreground">{sim.conclusion.reason}</p>
            <Button size="sm" disabled={sim.debriefing} onClick={() => sim.finish()}>
              Vai al debriefing
            </Button>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[300px_minmax(0,1fr)_380px]">
          <div className="space-y-4 lg:col-span-2 xl:col-span-1">
            <InstructorPanel caseData={caseData} />
          </div>
          <div className="min-w-0 space-y-4">
            <CaseTimer sim={sim} />
            <StageControl sim={sim} />
            <section className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  {caseData.patientName}, {caseData.patientAge} anni, {formatPatientSex(caseData.patientSex)}
                </h2>
                <RevealToggle
                  shown={sim.revealed.includes(revealKey.history)}
                  label="anamnesi"
                  onChange={(show) => sim.setRevealedKeys([revealKey.history], show)}
                />
              </div>
              <Textarea
                aria-label="Anamnesi"
                value={caseData.patientHistory}
                onChange={(e) => sim.updateCaseText("patientHistory", e.target.value)}
                rows={2}
                maxLength={3000}
                placeholder="Anamnesi non inserita"
                className="mt-2 min-h-0 resize-none overflow-hidden [field-sizing:content] px-2 py-1.5 text-sm leading-relaxed"
              />
            </section>
            <ExamControl sim={sim} />
            <Timeline
              events={sim.events}
              revealed={sim.revealed}
              onReveal={sim.setRevealedKeys}
              onEditPresentation={(value) => sim.updateCaseText("presentation", value)}
            />
            <ReadyExams sim={sim} />
            <CaseChecklist sim={sim} />
            <ActionPanel sim={sim} />
            <MessageBox onSend={sim.sendMessage} />
          </div>
          <div className="space-y-4">
            <SessionCard session={sim.session} />
            <MonitorControl sim={sim} vitals={vitals} />
            <VentilatorControl sim={sim} />
            <LabControl sim={sim} />
            <MediaControl sim={sim} />
            <ClinicalImageSearch sim={sim} />
            <SoundControl sim={sim} />
          </div>
        </div>
      </main>

      {sim.debriefing ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-background/80">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-6 shadow-sm">
            <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden />
            <p className="text-sm font-medium text-foreground">
              Preparazione del debriefing in corso…
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
