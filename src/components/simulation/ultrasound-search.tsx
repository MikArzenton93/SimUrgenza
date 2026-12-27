import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchUltrasoundImages } from "@/lib/session.functions";
import type { LiveImageResult } from "@/lib/media-sources";
import type { Simulation } from "@/hooks/use-simulation";

/** Ricerca live di ecografie: il docente sceglie la fonte e decide quando mostrarla. */
export function UltrasoundSearch({ sim }: { sim: Simulation }) {
  const findImages = useServerFn(searchUltrasoundImages);
  const suggestion = sim.caseData?.imagingSuggestions?.find((item) => item.kind === "ecografia");
  const [query, setQuery] = useState(suggestion?.searchTerm ?? "");
  const [results, setResults] = useState<LiveImageResult[]>([]);

  const search = useMutation({
    mutationFn: () => findImages({ data: { query: query.trim() } }),
    onSuccess: (result) => {
      if (!result.ok) {
        setResults([]);
        toast.error(result.error);
        return;
      }
      setResults(result.results);
      if (result.results.length === 0) toast.info("Nessuna ecografia trovata. Prova un termine diverso.");
    },
    onError: () => toast.error("Ricerca non riuscita. Controlla la connessione e riprova."),
  });

  function show(result: LiveImageResult) {
    const id = sim.addMedia({
      kind: "ecografia",
      title: "Immagine ecografica",
      imageUrl: result.imageUrl,
      sourceUrl: result.sourceUrl,
      ...(result.credit ? { credit: result.credit } : {}),
      note: result.title,
    });
    sim.setMediaVisible(id, true);
    toast.success("Ecografia aggiunta e mostrata ai simulanti");
  }

  return (
    <section aria-label="Ricerca ecografie" className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Search className="h-4 w-4 text-primary" aria-hidden />
        Cerca ecografie live
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Cerca su The POCUS Atlas (anche clip animate). Scegli un risultato per aggiungerlo e mostrarlo subito; il titolo per i simulanti resta neutro.
      </p>
      <form
        className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (query.trim().length >= 2 && !search.isPending) search.mutate();
        }}
      >
        <Input
          aria-label="Cerca ecografie online"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Es. versamento pericardico / pericardial effusion"
          maxLength={120}
          className="h-9"
        />
        <Button type="submit" size="sm" className="h-9" disabled={query.trim().length < 2 || search.isPending}>
          {search.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden /> : <Search className="mr-1.5 h-4 w-4" aria-hidden />}
          Cerca
        </Button>
      </form>
      {suggestion ? (
        <p className="mt-2 text-xs text-muted-foreground">Dal caso: {suggestion.description}</p>
      ) : null}
      {results.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {results.map((result) => (
            <li key={result.sourceUrl} className="rounded-lg border border-border bg-background p-2">
              <img
                src={result.imageUrl}
                alt=""
                referrerPolicy="no-referrer"
                loading="lazy"
                className="h-32 w-full rounded bg-monitor object-contain"
              />
              <p className="mt-2 line-clamp-2 text-xs leading-snug text-foreground">{result.title}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <a
                  href={result.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground underline"
                >
                  Fonte
                  <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
                <Button size="sm" className="h-7 px-2 text-xs" onClick={() => show(result)}>
                  Aggiungi e mostra
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
