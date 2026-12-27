import { useState } from "react";
import { FilePen, FolderPlus, Library, Loader2, Pencil, Play, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CommunityCases } from "@/hooks/use-community-cases";
import { useExampleCases } from "@/hooks/use-example-cases";
import type { ExampleCase } from "@/lib/example-cases";
import {
  COMMUNITY_FOLDER_MAX,
  casesInFolder,
  fetchCommunityCase,
  type CommunityCaseSummary,
} from "@/lib/community-cases";
import type { ClinicalCase, Setting } from "@/lib/simulation";

function ExampleItem({
  item,
  pending,
  onStartCase,
  onAdapt,
}: {
  item: ExampleCase;
  pending: boolean;
  onStartCase: (caseData: ClinicalCase, setting: Setting) => void;
  onAdapt: (caseData: ClinicalCase, setting: Setting, id: string) => void;
}) {
  return (
    <li className="rounded-lg border border-border bg-card p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            Esempio · {item.setting === "territorio" ? "Preospedaliero" : "Pronto Soccorso"} ·{" "}
            {item.caseData.patientName}, {item.caseData.patientAge.toLocaleString("it-IT")} anni
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            size="sm"
            disabled={pending}
            aria-label={`Avvia esempio: ${item.title}`}
            onClick={() => onStartCase(item.caseData, item.setting)}
          >
            <Play className="h-4 w-4 sm:mr-2" aria-hidden />
            <span className="hidden sm:inline">Avvia</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={pending}
            aria-label={`Adatta esempio: ${item.title}`}
            onClick={() => onAdapt(item.caseData, item.setting, item.id)}
          >
            <Pencil className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      </div>
      <details className="mt-2 text-xs text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">Fonte e licenza</summary>
        <p className="mt-2 leading-relaxed">{item.attribution}</p>
        <p className="mt-1">Documento originale: {item.sourceFile}</p>
      </details>
    </li>
  );
}

/** Raccolta pubblica a cartelle: chiunque avvia o adatta una copia; solo l'amministratore modifica o elimina. */
export function CommunityLibrary({
  library,
  pending,
  onStartCase,
  onAdapt,
  onEdit,
}: {
  library: CommunityCases;
  pending: boolean;
  onStartCase: (caseData: ClinicalCase, setting: Setting) => void;
  onAdapt: (caseData: ClinicalCase, setting: Setting, id: string) => void;
  /** Solo per l'amministratore: apre il caso originale della raccolta per correggerlo. */
  onEdit: (caseData: ClinicalCase, setting: Setting, id: string) => void;
}) {
  const examples = useExampleCases();
  const folderIds = new Set(library.folders.map((folder) => folder.id));
  const looseExamples = examples.cases.filter((item) => !item.folderId || !folderIds.has(item.folderId));
  const [opening, setOpening] = useState<string | null>(null);
  const [folderName, setFolderName] = useState("");

  async function open(item: CommunityCaseSummary, then: (caseData: ClinicalCase) => void) {
    setOpening(item.id);
    try {
      then(await fetchCommunityCase(item.id));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Non riesco ad aprire questo caso.");
    } finally {
      setOpening(null);
    }
  }

  const count = library.cases.length.toLocaleString("it-IT");
  const limit = library.limit.toLocaleString("it-IT");

  return (
    <section aria-label="Raccolta pubblica" className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-start gap-3">
        <Library className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">Raccolta pubblica</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Casi di esempio e casi condivisi dai docenti, divisi per cartella. Per aggiungerne uno, scrivilo in «Caso
            manuale» e scegli «Aggiungi alla raccolta pubblica».
          </p>
          {library.loading || library.error ? null : (
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {count} di {limit} casi aggiunti dai docenti{library.full ? " · raccolta piena" : ""}
            </p>
          )}
        </div>
      </div>

      {library.loading ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Caricamento della raccolta…
        </p>
      ) : library.error ? (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-destructive">Non riesco a leggere la raccolta pubblica.</p>
          <Button variant="outline" size="sm" onClick={() => void library.reload()}>
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
            Riprova
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          {library.isAdmin ? (
            <form
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 pb-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (!folderName.trim()) return;
                void library
                  .addFolder(folderName)
                  .then(() => setFolderName(""))
                  .catch(() => undefined);
              }}
            >
              <Input
                value={folderName}
                maxLength={COMMUNITY_FOLDER_MAX}
                onChange={(e) => setFolderName(e.target.value)}
                placeholder="Nome di una nuova cartella"
                aria-label="Nome della nuova cartella"
              />
              <Button type="submit" variant="outline" disabled={!folderName.trim() || library.addingFolder}>
                <FolderPlus className="mr-2 h-4 w-4" aria-hidden />
                Aggiungi cartella
              </Button>
            </form>
          ) : null}
          {library.creatorsError ? (
            <div className="flex flex-wrap items-center gap-2 text-sm text-destructive">
              <p>Non riesco a leggere gli account dei creatori.</p>
              <Button size="sm" variant="outline" onClick={() => void library.reloadCreators()}>Riprova account</Button>
            </div>
          ) : null}
          {library.folders.map((folder) => {
            const items = casesInFolder(library.cases, folder.id);
            const folderExamples = examples.cases.filter((item) => item.folderId === folder.id);
            const total = items.length + folderExamples.length;
            return (
              <details key={folder.id} className="rounded-xl border border-border bg-background">
                <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-foreground">
                  {folder.name}{" "}
                  <span className="font-normal text-muted-foreground">({total.toLocaleString("it-IT")})</span>
                </summary>
                {library.isAdmin ? (
                  <div className="flex flex-wrap gap-2 px-3 pb-3">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-label={`Rinomina cartella: ${folder.name}`}
                      onClick={() => {
                        const name = window.prompt("Nuovo nome della cartella", folder.name)?.trim();
                        if (name && name !== folder.name) {
                          library.renameFolder({ id: folder.id, name: name.slice(0, COMMUNITY_FOLDER_MAX) });
                        }
                      }}
                    >
                      <Pencil className="mr-2 h-4 w-4" aria-hidden />
                      Rinomina cartella
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={total > 0}
                      aria-label={`Elimina cartella: ${folder.name}`}
                      onClick={() => {
                        if (window.confirm(`Eliminare la cartella «${folder.name}»?`)) library.removeFolder(folder.id);
                      }}
                    >
                      <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                      Elimina cartella
                    </Button>
                    {total > 0 ? (
                      <p className="self-center text-xs text-muted-foreground">Si elimina solo una cartella vuota.</p>
                    ) : null}
                  </div>
                ) : null}
                {total === 0 ? (
                  <p className="px-4 pb-3 text-sm text-muted-foreground">Nessun caso in questa cartella.</p>
                ) : (
                  <ul className="space-y-2 px-3 pb-3">
                    {folderExamples.map((item) => (
                      <ExampleItem key={item.id} item={item} pending={pending} onStartCase={onStartCase} onAdapt={onAdapt} />
                    ))}
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border bg-card p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.setting === "territorio" ? "Preospedaliero" : "Pronto Soccorso"} ·{" "}
                            {item.authorName || "Autore non indicato"} ·{" "}
                            {new Date(item.createdAt).toLocaleDateString("it-IT")}
                          </p>
                          {library.isAdmin ? (
                            <p className="mt-1 break-all text-xs text-muted-foreground">
                              Account creatore: {library.creatorsLoading
                                ? "Caricamento…"
                                : library.creatorsError
                                  ? "Non disponibile"
                                  : (() => {
                                      const creator = library.creators.find((entry) => entry.caseId === item.id);
                                      return creator?.email || creator?.accountId || "Account non più disponibile";
                                    })()}
                              <span className="ml-1">· Visibile solo a te</span>
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            size="sm"
                            disabled={pending || opening !== null}
                            aria-label={`Avvia dalla raccolta: ${item.title}`}
                            onClick={() => void open(item, (caseData) => onStartCase(caseData, item.setting))}
                          >
                            {opening === item.id ? (
                              <Loader2 className="h-4 w-4 animate-spin sm:mr-2" aria-hidden />
                            ) : (
                              <Play className="h-4 w-4 sm:mr-2" aria-hidden />
                            )}
                            <span className="hidden sm:inline">Avvia</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={pending || opening !== null}
                            aria-label={`Adatta dalla raccolta: ${item.title}`}
                            onClick={() => void open(item, (caseData) => onAdapt(caseData, item.setting, item.id))}
                          >
                            <Pencil className="h-4 w-4" aria-hidden />
                          </Button>
                          {library.isAdmin ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={pending || opening !== null}
                              aria-label={`Modifica nella raccolta: ${item.title}`}
                              onClick={() => void open(item, (caseData) => onEdit(caseData, item.setting, item.id))}
                            >
                              <FilePen className="h-4 w-4" aria-hidden />
                            </Button>
                          ) : null}
                          {library.isAdmin ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Elimina dalla raccolta: ${item.title}`}
                              onClick={() => {
                                if (window.confirm(`Eliminare «${item.title}» dalla raccolta pubblica?`)) {
                                  library.remove(item.id);
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden />
                            </Button>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            );
          })}
          {looseExamples.length > 0 ? (
            <details className="rounded-xl border border-border bg-background">
              <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-foreground">
                Esempi senza cartella{" "}
                <span className="font-normal text-muted-foreground">({looseExamples.length.toLocaleString("it-IT")})</span>
              </summary>
              <ul className="space-y-2 px-3 pb-3">
                {looseExamples.map((item) => (
                  <ExampleItem key={item.id} item={item} pending={pending} onStartCase={onStartCase} onAdapt={onAdapt} />
                ))}
              </ul>
            </details>
          ) : null}
          {examples.error ? (
            <p className="text-sm text-destructive">Non riesco a leggere i casi di esempio.</p>
          ) : null}
        </div>
      )}
    </section>
  );
}
