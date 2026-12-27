import { BookOpen, Loader2, Pencil, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useExampleCases } from "@/hooks/use-example-cases";
import type { ExampleCase } from "@/lib/example-cases";
import type { ClinicalCase, Setting } from "@/lib/simulation";

/** Libreria condivisa: gli originali restano immutabili; chi vuole può adattarne una copia. */
export function ExampleCases({
  pending,
  onStartCase,
  onAdapt,
}: {
  pending: boolean;
  onStartCase: (caseData: ClinicalCase, setting: Setting) => void;
  onAdapt: (item: ExampleCase) => void;
}) {
  const examples = useExampleCases();

  return (
    <section aria-label="Casi di esempio" className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex items-start gap-3">
        <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">Casi di esempio</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Scenari condivisi per provare l’app o collaborare. Puoi avviarli o adattarne una copia.
          </p>
        </div>
      </div>

      {examples.loading ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          Caricamento dei casi di esempio…
        </p>
      ) : examples.error ? (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-destructive">Non riesco a leggere i casi di esempio.</p>
          <Button variant="outline" size="sm" onClick={() => void examples.reload()}>
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
            Riprova
          </Button>
        </div>
      ) : examples.cases.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">Nessun caso di esempio disponibile.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {examples.cases.map((item) => (
            <li key={item.id} className="rounded-xl border border-border bg-background p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {item.setting === "territorio" ? "Preospedaliero" : "Pronto Soccorso"} ·{" "}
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
                    onClick={() => onAdapt(item)}
                  >
                    <Pencil className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </div>
              <details className="mt-3 text-xs text-muted-foreground">
                <summary className="cursor-pointer font-medium text-foreground">Fonte e licenza</summary>
                <p className="mt-2 leading-relaxed">{item.attribution}</p>
                <p className="mt-1">Documento originale: {item.sourceFile}</p>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
