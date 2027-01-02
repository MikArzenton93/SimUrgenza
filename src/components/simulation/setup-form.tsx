import { useState } from "react";
import { Ambulance, FilePlus2, FolderOpen, Hospital, Loader2, LogOut, Pencil, Play, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSavedCases } from "@/hooks/use-saved-cases";
import { useCommunityCases } from "@/hooks/use-community-cases";
import { emptyCase, type ClinicalCase, type StartInput, type Difficulty, type Setting } from "@/lib/simulation";
import { ManualCaseForm } from "./manual-case-form";
import { CommunityLibrary } from "./community-library";
import { PublishCaseDialog } from "./publish-case-dialog";
import { SignInButtons } from "./sign-in-buttons";
import { CreditSaverToggle } from "./credit-saver-toggle";

interface Editing {
  initial: ClinicalCase;
  setting: Setting;
  savedId: string | null;
  /** Caso della raccolta pubblica che l'amministratore sta correggendo. */
  communityId: string | null;
  editorKey: string;
  heading: string;
}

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
  generating,
  onStart,
  onStartCase,
}: {
  pending: boolean;
  generating: boolean;
  onStart: (input: StartInput) => void;
  onStartCase: (caseData: ClinicalCase, setting: Setting, savedId?: string | null) => void;
}) {
  const saved = useSavedCases();
  const library = useCommunityCases(saved.user?.id ?? null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [publishTarget, setPublishTarget] = useState<{ caseData: ClinicalCase; setting: Setting } | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("intermedio");
  const [setting, setSetting] = useState<Setting>("pronto-soccorso");
  const [focus, setFocus] = useState("");

  function submit() {
    const trimmed = focus.trim();
    onStart({
      difficulty,
      setting,
      ...(trimmed ? { focus: trimmed } : {}),
    });
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:py-16">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            SimUrgenza
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Casi clinici realistici che evolvono in base alle decisioni dei simulanti. Tu conduci dal
            pannello docente; i simulanti seguono dai loro dispositivi solo ciò che decidi di rivelare.
          </p>
        </div>

        {editing ? (
          <ManualCaseForm
            key={editing.editorKey}
            initial={editing.initial}
            initialSetting={editing.setting}
            editingSaved={editing.savedId !== null}
            heading={editing.heading}
            pending={pending}
            saving={saved.saving}
            onCancel={() => setEditing(null)}
            onStart={(caseData, caseSetting) => onStartCase(caseData, caseSetting, editing.savedId)}
            onPublish={(caseData, caseSetting) => setPublishTarget({ caseData, setting: caseSetting })}
            updatingShared={library.updating}
            onUpdateShared={
              editing.communityId && library.isAdmin
                ? (caseData, caseSetting) => {
                    const id = editing.communityId;
                    if (!id) return;
                    void library
                      .update({ id, setting: caseSetting, caseData })
                      .then(() => setEditing(null))
                      .catch(() => undefined);
                  }
                : null
            }
            onSave={(caseData, caseSetting) => {
              if (!saved.user) {
                toast.info("Accedi dalla pagina iniziale per salvare: intanto puoi avviare il caso e salvarlo dal pannello docente.");
                return;
              }
              void saved
                .save({ id: editing.savedId, setting: caseSetting, caseData })
                .then((id) =>
                  setEditing({
                    initial: caseData,
                    setting: caseSetting,
                    savedId: id,
                    communityId: null,
                    editorKey: id,
                    heading: "Modifica il caso salvato",
                  }),
                )
                .catch(() => undefined);
            }}
          />
        ) : (
        <>
        <div className="space-y-8 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              1. Livello di difficoltà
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
              2. Scenario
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
                  <div className="font-semibold text-foreground">Pronto Soccorso</div>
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
                  <div className="font-semibold text-foreground">Preospedaliero</div>
                  <p className="text-sm text-muted-foreground">Ambulanza medicalizzata, risorse limitate</p>
                </div>
              </button>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              3. Focus clinico <span className="font-normal normal-case">(facoltativo)</span>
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

          <CreditSaverToggle />

          <Button
            size="lg"
            className="w-full text-base"
            disabled={pending}
            onClick={submit}
          >
            {generating ? (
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
          {generating ? (
            <p className="text-center text-sm text-muted-foreground">
              La generazione può richiedere fino a un minuto: il caso viene costruito su misura.
            </p>
          ) : null}
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-foreground">Caso manuale</h2>
              <p className="text-sm text-muted-foreground">Scrivi tu paziente, presentazione, esame obiettivo e parametri.</p>
            </div>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => setEditing({
                initial: emptyCase(),
                setting: "pronto-soccorso",
                savedId: null,
                communityId: null,
                editorKey: "nuovo",
                heading: "Nuovo caso manuale",
              })}
            >
              <FilePlus2 className="mr-2 h-4 w-4" aria-hidden />
              Crea un caso
            </Button>
          </div>
        </div>

        <CommunityLibrary
          library={library}
          pending={pending}
          onStartCase={(caseData, caseSetting) => onStartCase(caseData, caseSetting, null)}
          onAdapt={(caseData, caseSetting, id) =>
            setEditing({
              initial: caseData,
              setting: caseSetting,
              savedId: null,
              communityId: null,
              editorKey: `raccolta-${id}`,
              heading: "Adatta una copia del caso",
            })
          }
          onEdit={(caseData, caseSetting, id) =>
            setEditing({
              initial: caseData,
              setting: caseSetting,
              savedId: null,
              communityId: id,
              editorKey: `raccolta-modifica-${id}`,
              heading: "Modifica il caso della raccolta pubblica",
            })
          }
        />

        <section aria-label="I miei casi" className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <FolderOpen className="h-4 w-4 text-primary" aria-hidden />
              I miei casi
            </h2>
            {saved.user ? (
              <Button variant="ghost" size="sm" onClick={() => void saved.signOut()}>
                <LogOut className="mr-2 h-4 w-4" aria-hidden />
                Esci
              </Button>
            ) : null}
          </div>
          {!saved.ready ? null : !saved.user ? (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-muted-foreground">
                Accedi per salvare i casi e ritrovarli da qualsiasi dispositivo.
              </p>
              <SignInButtons onSignIn={(provider) => void saved.signIn(provider)} />
            </div>
          ) : (
            <div className="mt-3">
              <p className="truncate text-xs text-muted-foreground">{saved.user.email}</p>
              {saved.loadingCases ? (
                <p className="mt-3 text-sm text-muted-foreground">Caricamento dei casi…</p>
              ) : saved.casesError ? (
                <p className="mt-3 text-sm text-destructive">Non riesco a leggere i casi salvati. Ricarica la pagina.</p>
              ) : saved.cases.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Nessun caso salvato. Salva un caso manuale o uno generato con «Salva caso».
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {saved.cases.map((item) => (
                    <li
                      key={item.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border bg-background p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.setting === "territorio" ? "Preospedaliero" : "Pronto Soccorso"} ·{" "}
                          {new Date(item.updatedAt).toLocaleDateString("it-IT")}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          size="sm"
                          disabled={pending}
                          aria-label={`Avvia: ${item.title}`}
                          onClick={() => onStartCase(item.caseData, item.setting, item.id)}
                        >
                          <Play className="h-4 w-4 sm:mr-2" aria-hidden />
                          <span className="hidden sm:inline">Avvia</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Modifica: ${item.title}`}
                          onClick={() =>
                          setEditing({
                            initial: item.caseData,
                            setting: item.setting,
                            savedId: item.id,
                            communityId: null,
                            editorKey: item.id,
                            heading: "Modifica il caso salvato",
                          })
                        }
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={`Elimina: ${item.title}`}
                          onClick={() => {
                            if (window.confirm(`Eliminare «${item.title}»?`)) saved.remove(item.id);
                          }}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
        </>
        )}

        <PublishCaseDialog
          library={library}
          signedIn={saved.user !== null}
          target={publishTarget}
          onSignIn={(provider) => void saved.signIn(provider)}
          onClose={() => setPublishTarget(null)}
        />

        <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">
          I casi sono generati con intelligenza artificiale a scopo esclusivamente didattico e
          seguono le linee guida AHA, ESC e ACEP e, nel preospedaliero, PHTLS, ITLS e AMLS. Non utilizzare per decisioni cliniche su pazienti
          reali.
        </p>
      </div>
    </div>
  );
}
