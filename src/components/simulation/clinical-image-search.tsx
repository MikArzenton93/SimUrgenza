import { useState } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { findClinicalImages } from "@/lib/clinical-image-search.functions";
import { IMAGE_SEARCH_KINDS, NEUTRAL_IMAGE_TITLE, LITFL_DIAGNOSIS_URL, radiopaediaImageSearchUrl,
  isRadiopaediaCaseUrl, isRadiopaediaImageUrl, type ImageSearchKind, type ClinicalImageResult } from "@/lib/clinical-image-search";
import { MEDIA_KIND_LABEL } from "@/lib/trainee-view";
import type { Simulation } from "@/hooks/use-simulation";

const route = getRouteApi("/");
/** One instructor search; source findings never become trainee titles. */
export function ClinicalImageSearch({ sim }: { sim: Simulation }) {
  const params = route.useSearch();
  const navigate = route.useNavigate();
  const kind: ImageSearchKind = IMAGE_SEARCH_KINDS.find((item) => item === params.imageKind) ?? "ecg";
  const suggestion = sim.caseData?.imagingSuggestions?.find((item) => item.kind === kind);
  const query = (params.imageQuery ?? suggestion?.searchTerm ?? "").slice(0, 120);
  const findImages = useServerFn(findClinicalImages);
  const [sourceUrl, setSourceUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [credit, setCredit] = useState("");
  const external = kind === "rx" || kind === "tc";
  const search = useMutation({
    mutationFn: (input: { query: string; kind: "ecg" | "ecografia" }) => findImages({ data: input }),
    onError: () => toast.error("Ricerca non riuscita. Controlla la connessione e riprova."),
  });
  const currentResults = search.variables?.kind === kind && search.variables.query === query.trim() ? search.data : undefined;
  function show(result: ClinicalImageResult) {
    const id = sim.addMedia({ kind: result.kind, title: NEUTRAL_IMAGE_TITLE[result.kind], imageUrl: result.imageUrl,
      sourceUrl: result.sourceUrl, note: result.title, ...(result.credit ? { credit: result.credit } : {}) });
    sim.setMediaVisible(id, true);
    toast.success(`${MEDIA_KIND_LABEL[result.kind]} aggiunta e mostrata ai simulanti`);
  }
  const canAdd = external && isRadiopaediaCaseUrl(sourceUrl) && isRadiopaediaImageUrl(imageUrl) && credit.trim().length > 0;
  return (
    <section aria-label="Ricerca esami e immagini" className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold"><Search className="h-4 w-4 text-primary" aria-hidden />Cerca esami e immagini</h2>
      <div role="group" aria-label="Tipo di esame da cercare" className="mt-3 flex flex-wrap gap-2">
        {IMAGE_SEARCH_KINDS.map((item) => <Button key={item} type="button" size="sm" variant={kind === item ? "default" : "outline"}
          aria-pressed={kind === item} onClick={() => { search.reset(); void navigate({ search: (prev) => ({ ...prev, imageKind: item }), replace: true, resetScroll: false }); }}>
          {MEDIA_KIND_LABEL[item]}</Button>)}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {kind === "ecg" ? "Ricerca nell’indice diagnosi LITFL. Scegli il tracciato e controlla la fonte prima di mostrarlo."
          : kind === "ecografia" ? "Ricerca live su The POCUS Atlas, anche clip animate."
          : "Cerca i casi sul sito Radiopaedia in una nuova scheda, poi inserisci qui l’immagine scelta. Anteprime automatiche non disponibili senza accesso autorizzato."}
      </p>
      <form className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(event) => {
        event.preventDefault();
        if (!external && query.trim().length >= 2 && !search.isPending) search.mutate({ query: query.trim(), kind });
      }}>
        <Input aria-label="Cerca esami online" value={query} maxLength={120} placeholder="Es. pericardite, pneumotorace, edema polmonare"
          onChange={(event) => { void navigate({ search: (prev) => ({ ...prev, imageQuery: event.target.value }), replace: true, resetScroll: false }); }} />
        {external ? <a href={radiopaediaImageSearchUrl(query, kind)} target="_blank" rel="noreferrer" aria-disabled={query.trim().length < 2}
          onClick={(event) => { if (query.trim().length < 2) event.preventDefault(); }}
          className={`inline-flex items-center gap-1 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground ${query.trim().length < 2 ? "opacity-50" : ""}`}>
          Cerca<ExternalLink className="h-3 w-3" aria-hidden /></a>
          : <Button type="submit" disabled={query.trim().length < 2 || search.isPending}>
            {search.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden /> : null}Cerca</Button>}
      </form>
      {suggestion ? <p className="mt-2 text-xs text-muted-foreground">Dal caso: {suggestion.description}</p> : null}
      {kind === "ecg" ? <a href={LITFL_DIAGNOSIS_URL} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs underline">Apri indice diagnosi LITFL</a> : null}
      {currentResults?.error ? <p role="status" className="mt-3 text-xs text-muted-foreground">{currentResults.error}</p> : null}
      {currentResults && !currentResults.error && currentResults.results.length === 0 ? <p role="status" className="mt-3 text-xs text-muted-foreground">Nessun risultato. Prova una diagnosi diversa o un termine inglese.</p> : null}
      {currentResults?.results.length ? <ul className="mt-3 space-y-3">{currentResults.results.map((result) => (
        <li key={`${result.sourceUrl}:${result.imageUrl}`} className="rounded-lg border border-border bg-background p-2">
          <img src={result.imageUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-40 w-full rounded bg-monitor object-contain"
            onError={(event) => { event.currentTarget.alt = "Anteprima non disponibile: apri la fonte"; }} />
          <p className="mt-2 text-xs leading-relaxed">{result.title}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{result.credit}</p>
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <a href={result.sourceUrl} target="_blank" rel="noreferrer" className="text-xs underline">Fonte</a>
            <Button size="sm" onClick={() => show(result)}>Aggiungi e mostra</Button>
          </div>
        </li>
      ))}</ul> : null}
      {external ? <form className="mt-4 space-y-2 border-t border-border pt-3" onSubmit={(event) => {
        event.preventDefault(); if (!canAdd) return;
        show({ kind, title: "Immagine scelta dal docente su Radiopaedia", sourceUrl: sourceUrl.trim(), imageUrl: imageUrl.trim(), credit: `${credit.trim()} · Radiopaedia · CC BY-NC-SA 3.0` });
        setSourceUrl(""); setImageUrl(""); setCredit("");
      }}>
        <p className="text-xs font-semibold">Inserisci l’immagine scelta</p>
        <Input aria-label="Pagina del caso Radiopaedia" placeholder="Link alla pagina del caso Radiopaedia" value={sourceUrl} maxLength={1000} onChange={(e) => setSourceUrl(e.target.value)} />
        <Input aria-label="Indirizzo immagine Radiopaedia" placeholder="Indirizzo diretto dell’immagine (JPG, PNG…)" value={imageUrl} maxLength={1000} onChange={(e) => setImageUrl(e.target.value)} />
        <Input aria-label="Autore immagine Radiopaedia" placeholder="Autore, come indicato nella fonte" value={credit} maxLength={180} onChange={(e) => setCredit(e.target.value)} />
        <p className="text-[11px] leading-relaxed text-muted-foreground">Usa solo immagini consentite per il tuo corso, con autore e fonte. Ai simulanti arriva un titolo neutro, non la diagnosi.</p>
        <Button type="submit" size="sm" disabled={!canAdd}>Aggiungi e mostra</Button>
      </form> : null}
    </section>
  );
}
