import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, ImagePlus, Loader2, Maximize2, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { describeSource, isHttpsUrl, isLitflUrl } from "@/lib/media-sources";
import { searchLitflPage } from "@/lib/session.functions";
import { MEDIA_KINDS, MEDIA_KIND_LABEL, revealKey, type MediaKind } from "@/lib/trainee-view";
import type { Simulation } from "@/hooks/use-simulation";
import { RevealToggle } from "./reveal-toggle";

/** Immagini cliniche: ognuna ha una pagina di origine, mostrata come fonte anche ai simulanti. */
export function MediaControl({ sim }: { sim: Simulation }) {
  const findImages = useServerFn(searchLitflPage);
  const [kind, setKind] = useState<MediaKind>("ecg");
  const [title, setTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [candidates, setCandidates] = useState<string[]>([]);

  const search = useMutation({
    mutationFn: () => findImages({ data: { url: sourceUrl.trim() } }),
    onSuccess: (result) => {
      if (!result.ok || result.images.length === 0) {
        setCandidates([]);
        toast.error(
          "Non trovo immagini in questa pagina: copia l'indirizzo dell'immagine e incollalo qui sotto.",
        );
        return;
      }
      setCandidates(result.images);
      if (!title.trim() && result.title) setTitle(result.title);
    },
    onError: () => toast.error("Non riesco a leggere la pagina. Incolla l'indirizzo dell'immagine."),
  });

  const source = describeSource(sourceUrl);
  const canAdd = source !== null && isHttpsUrl(imageUrl) && title.trim().length > 0;

  function add() {
    if (!canAdd) return;
    sim.addMedia({
      kind,
      title: title.trim(),
      imageUrl: imageUrl.trim(),
      sourceUrl: sourceUrl.trim(),
    });
    setTitle("");
    setSourceUrl("");
    setImageUrl("");
    setCandidates([]);
  }

  return (
    <section aria-label="Immagini cliniche" className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <ImagePlus className="h-4 w-4 text-primary" aria-hidden />
        Immagini cliniche
      </h2>

      {sim.media.length > 0 ? (
        <ul className="mt-3 space-y-3">
          {sim.media.map((item) => {
            const shown = sim.revealed.includes(revealKey.media(item.id));
            const itemSource = describeSource(item.sourceUrl);
            return (
              <li key={item.id} className="rounded-lg border border-border bg-background p-2">
                <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3">
                  <img
                    src={item.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="h-14 w-full rounded object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">
                      {MEDIA_KIND_LABEL[item.kind]} · {item.title}
                    </p>
                    {item.note ? (
                      <p className="text-xs leading-snug text-foreground">Reperto: {item.note}</p>
                    ) : null}
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex max-w-full items-center gap-1 truncate text-xs text-muted-foreground underline"
                    >
                      Fonte: {itemSource?.name ?? "sconosciuta"}
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
                    </a>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <RevealToggle
                    shown={shown}
                    label={`immagine ${item.title}`}
                    onChange={(show) => sim.setMediaVisible(item.id, show)}
                  />
                  <Button
                    size="sm"
                    variant={sim.spotlightId === item.id ? "default" : "outline"}
                    disabled={!shown}
                    aria-pressed={sim.spotlightId === item.id}
                    onClick={() => sim.setSpotlightId(sim.spotlightId === item.id ? null : item.id)}
                    className="h-7 px-2 text-xs"
                  >
                    <Maximize2 className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                    In primo piano
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="ml-auto h-7 px-2"
                    aria-label={`Elimina immagine ${item.title}`}
                    onClick={() => sim.removeMedia(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      <div className="mt-4 space-y-2 border-t border-border pt-3">
        <p className="text-xs font-semibold text-foreground">Aggiungi un'immagine</p>
        <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
          <Select value={kind} onValueChange={(v) => setKind(v as MediaKind)}>
            <SelectTrigger aria-label="Tipo di immagine" className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MEDIA_KINDS.map((k) => (
                <SelectItem key={k} value={k}>
                  {MEDIA_KIND_LABEL[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Titolo per i simulanti"
            aria-label="Titolo dell'immagine"
            maxLength={120}
            className="h-9"
          />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <Input
            value={sourceUrl}
            onChange={(e) => {
              setSourceUrl(e.target.value);
              setCandidates([]);
            }}
            placeholder="Link della pagina di origine (LITFL, Radiopaedia…)"
            aria-label="Link della pagina di origine"
            maxLength={500}
            className="h-9"
          />
          {isLitflUrl(sourceUrl) ? (
            <Button
              size="sm"
              variant="outline"
              className="h-9"
              disabled={search.isPending}
              onClick={() => search.mutate()}
            >
              {search.isPending ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden />
              ) : (
                <Search className="mr-1.5 h-4 w-4" aria-hidden />
              )}
              Trova immagini
            </Button>
          ) : null}
        </div>
        {candidates.length > 0 ? (
          <div className="grid max-h-56 grid-cols-3 gap-2 overflow-y-auto rounded-md border border-border p-2">
            {candidates.map((url, i) => (
              <button
                key={url}
                type="button"
                aria-pressed={imageUrl === url}
                aria-label={`Scegli immagine ${i + 1}`}
                onClick={() => setImageUrl(url)}
                className={`overflow-hidden rounded border-2 ${
                  imageUrl === url ? "border-primary" : "border-transparent hover:border-primary/40"
                }`}
              >
                <img
                  src={url}
                  alt=""
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => {
                    setCandidates((list) => list.filter((u) => u !== url));
                    setImageUrl((current) => (current === url ? "" : current));
                  }}
                  className="h-16 w-full object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}
        <Input
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="Indirizzo dell'immagine (tasto destro → copia indirizzo immagine)"
          aria-label="Indirizzo dell'immagine"
          maxLength={900}
          className="h-9"
        />
        {source ? (
          <p className="text-xs text-muted-foreground">
            Fonte: {source.name}
            {source.licence ? ` · licenza ${source.licence}` : " · verifica tu la licenza d'uso"}
          </p>
        ) : null}
        <Button size="sm" className="w-full" disabled={!canAdd} onClick={add}>
          Aggiungi immagine
        </Button>
      </div>
    </section>
  );
}
