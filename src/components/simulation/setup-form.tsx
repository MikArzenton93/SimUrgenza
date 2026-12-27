import { useState } from "react";
import { Activity, Ambulance, Hospital, Loader2, Play, User, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StartInput, Mode, Difficulty, Setting } from "@/lib/simulation";

const FOCUS_SUGGESTIONS = [
  "STEMI",
  "Sepsi",
  "Trauma maggiore",
  "Stroke",
  "Anafilassi",
  "Insufficienza respiratoria",
  "Emorragia massiva",
  "Intossicazione",
];

const DIFFICULTIES: { value: Difficulty; label: string; description: string }[] = [
  { value: "base", label: "Base", description: "Quadro tipico, per i primi anni" },
  { value: "intermedio", label: "Intermedio", description: "Presentazione sfumata, comorbidità" },
  { value: "avanzato", label: "Avanzato", description: "Quadro complesso, evoluzione rapida" },
];

export function SetupForm({
  pending,
  onStart,
}: {
  pending: boolean;
  onStart: (input: StartInput) => void;
}) {
  const [mode, setMode] = useState<Mode>("gruppo");
  const [difficulty, setDifficulty] = useState<Difficulty>("intermedio");
  const [setting, setSetting] = useState<Setting>("pronto-soccorso");
  const [focus, setFocus] = useState("");

  function submit() {
    const trimmed = focus.trim();
    onStart({
      mode,
      difficulty,
      setting,
      ...(trimmed ? { focus: trimmed } : {}),
    });
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:py-16">
        <div className="mb-10 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm text-muted-foreground">
            <Activity className="h-4 w-4 text-primary" aria-hidden />
            Simulazione clinica per la medicina d&apos;emergenza-urgenza
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            SimUrgenza
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Casi clinici realistici che evolvono in base alle decisioni dei simulanti. Per sessioni
            di gruppo con docente o per l&apos;esercizio individuale dello specializzando.
          </p>
        </div>

        <div className="space-y-8 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              1. Modalità di simulazione
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={mode === "gruppo"}
                onClick={() => setMode("gruppo")}
                className={`rounded-xl border-2 p-4 text-left transition-colors ${
                  mode === "gruppo"
                    ? "border-primary bg-accent"
                    : "border-border bg-background hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <Users className="h-5 w-5 text-primary" aria-hidden />
                  Gruppo con docente
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Proietti il caso in aula: il team decide, tu guidi e usi il pannello docente.
                </p>
              </button>
              <button
                type="button"
                aria-pressed={mode === "individuale"}
                onClick={() => setMode("individuale")}
                className={`rounded-xl border-2 p-4 text-left transition-colors ${
                  mode === "individuale"
                    ? "border-primary bg-accent"
                    : "border-border bg-background hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <User className="h-5 w-5 text-primary" aria-hidden />
                  Individuale
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  Lo specializzando decide da solo, con suggerimenti su richiesta e debriefing finale.
                </p>
              </button>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              2. Livello di difficoltà
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {DIFFICULTIES.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  aria-pressed={difficulty === d.value}
                  onClick={() => setDifficulty(d.value)}
                  className={`rounded-xl border-2 p-3 text-left transition-colors ${
                    difficulty === d.value
                      ? "border-primary bg-accent"
                      : "border-border bg-background hover:border-primary/40"
                  }`}
                >
                  <div className="font-semibold text-foreground">{d.label}</div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{d.description}</p>
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              3. Scenario
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                aria-pressed={setting === "pronto-soccorso"}
                onClick={() => setSetting("pronto-soccorso")}
                className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
                  setting === "pronto-soccorso"
                    ? "border-primary bg-accent"
                    : "border-border bg-background hover:border-primary/40"
                }`}
              >
                <Hospital className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <div className="font-semibold text-foreground">Pronto Soccorso / DEA</div>
                  <p className="text-sm text-muted-foreground">Risorse ospedaliere complete</p>
                </div>
              </button>
              <button
                type="button"
                aria-pressed={setting === "territorio"}
                onClick={() => setSetting("territorio")}
                className={`flex items-center gap-3 rounded-xl border-2 p-4 text-left transition-colors ${
                  setting === "territorio"
                    ? "border-primary bg-accent"
                    : "border-border bg-background hover:border-primary/40"
                }`}
              >
                <Ambulance className="h-5 w-5 shrink-0 text-primary" aria-hidden />
                <div>
                  <div className="font-semibold text-foreground">Territorio</div>
                  <p className="text-sm text-muted-foreground">Ambulanza medicalizzata, risorse limitate</p>
                </div>
              </button>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              4. Focus clinico <span className="font-normal normal-case">(facoltativo)</span>
            </h2>
            <Input
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              placeholder="Lascia vuoto per un caso a sorpresa, oppure indica un argomento"
              maxLength={200}
              aria-label="Focus clinico facoltativo"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {FOCUS_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setFocus(s)}
                  className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </section>

          <Button
            size="lg"
            className="w-full text-base"
            disabled={pending}
            onClick={submit}
          >
            {pending ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden />
                Generazione del caso in corso…
              </>
            ) : (
              <>
                <Play className="mr-2 h-5 w-5" aria-hidden />
                Genera il caso clinico
              </>
            )}
          </Button>
          {pending ? (
            <p className="text-center text-sm text-muted-foreground">
              La generazione può richiedere fino a un minuto: il caso viene costruito su misura.
            </p>
          ) : null}
        </div>

        <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">
          I casi sono generati con intelligenza artificiale a scopo esclusivamente didattico e
          seguono le linee guida AHA, ESC e ACEP. Non utilizzare per decisioni cliniche su pazienti
          reali.
        </p>
      </div>
    </div>
  );
}
