import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Flag,
  Lightbulb,
  Loader2,
  LogOut,
  PanelRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SetupForm } from "@/components/simulation/setup-form";
import { VitalsMonitor } from "@/components/simulation/vitals-monitor";
import { Timeline } from "@/components/simulation/timeline";
import { ActionPanel } from "@/components/simulation/action-panel";
import { InstructorPanel } from "@/components/simulation/instructor-panel";
import { DebriefView } from "@/components/simulation/debrief";
import { useSimulation } from "@/hooks/use-simulation";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SimUrgenza — Simulatore di casi clinici di emergenza-urgenza" },
      {
        name: "description",
        content:
          "Casi clinici realistici e interattivi per la formazione in medicina d'emergenza-urgenza: simulazioni di gruppo con docente o individuali, con debriefing basato sulle linee guida.",
      },
      { property: "og:title", content: "SimUrgenza — Simulatore di casi clinici" },
      {
        property: "og:description",
        content:
          "Casi clinici di emergenza-urgenza che evolvono in base alle decisioni dei simulanti. Per docenti e specializzandi.",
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
    return <SetupForm pending={sim.starting} onStart={sim.start} />;
  }
  if (sim.phase === "debrief" && sim.debrief && sim.caseData) {
    return (
      <DebriefView
        debrief={sim.debrief}
        caseData={sim.caseData}
        totalMinutes={sim.totalMinutes}
        onRestart={sim.reset}
      />
    );
  }
  return <RunningSimulation sim={sim} />;
}

function RunningSimulation({ sim }: { sim: ReturnType<typeof useSimulation> }) {
  const [showInstructor, setShowInstructor] = useState(false);
  const { caseData, vitals, config } = sim;
  if (!caseData || !vitals || !config) return null;

  const modeLabel = config.mode === "gruppo" ? "Gruppo con docente" : "Individuale";
  const settingLabel = config.setting === "pronto-soccorso" ? "Pronto Soccorso" : "Territorio";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-2 font-bold text-foreground">
            <Activity className="h-5 w-5 text-primary" aria-hidden />
            SimUrgenza
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold text-foreground">{caseData.title}</h1>
            <p className="text-xs text-muted-foreground">
              {modeLabel} · {config.difficulty} · {settingLabel}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {config.mode === "gruppo" ? (
              <Button
                variant={showInstructor ? "default" : "outline"}
                size="sm"
                onClick={() => setShowInstructor((v) => !v)}
              >
                <PanelRight className="mr-2 h-4 w-4" aria-hidden />
                Pannello docente
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                disabled={sim.hinting || sim.advancing || sim.conclusion !== null}
                onClick={() => sim.requestHint()}
              >
                {sim.hinting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Lightbulb className="mr-2 h-4 w-4" aria-hidden />
                )}
                Suggerimento
              </Button>
            )}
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

      <main className="mx-auto max-w-7xl px-4 py-6">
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

        <div
          className={`grid gap-6 ${
            showInstructor && config.mode === "gruppo"
              ? "lg:grid-cols-[300px_360px_minmax(0,1fr)]"
              : "lg:grid-cols-[360px_minmax(0,1fr)]"
          }`}
        >
          {showInstructor && config.mode === "gruppo" ? (
            <InstructorPanel caseData={caseData} />
          ) : null}
          <div className="space-y-4">
            <VitalsMonitor
              vitals={vitals}
              previous={sim.previousVitals}
              minutes={sim.totalMinutes}
            />
            <section className="rounded-xl border border-border bg-card p-4">
              <h2 className="text-sm font-semibold text-foreground">
                {caseData.patientName}, {caseData.patientAge} anni, {caseData.patientSex}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {caseData.patientHistory}
              </p>
            </section>
          </div>
          <div className="min-w-0 space-y-4">
            <Timeline events={sim.events} mode={config.mode} />
            <ActionPanel
              pending={sim.advancing}
              disabled={sim.conclusion !== null}
              onSubmit={sim.submitAction}
            />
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
