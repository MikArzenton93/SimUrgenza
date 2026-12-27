import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ChevronDown,
  ExternalLink,
  Headphones,
  Loader2,
  Play,
  Repeat,
  Square,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { removeSoundUpload, requestSoundUpload } from "@/lib/session.functions";
import { audioExtension, sessionSoundPath, sessionSoundUrl } from "@/lib/session-rules";
import {
  SOUND_GROUP_LABEL,
  SOUND_LIBRARY,
  SOUND_NATURE_LABEL,
  type SoundGroup,
} from "@/lib/sound-library";
import type { Simulation } from "@/hooks/use-simulation";

const MAX_BYTES = 15 * 1024 * 1024;
const GROUPS: SoundGroup[] = ["letto", "auscultazione"];

/** Anteprima sul dispositivo del docente: i simulanti non sentono nulla. */
function usePreview() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  function stop() {
    audioRef.current?.pause();
    audioRef.current = null;
    setPreviewId(null);
  }

  function toggle(id: string, url: string) {
    const wasPlaying = previewId === id;
    stop();
    if (wasPlaying) return;
    const audio = new Audio(url);
    audio.onended = () => setPreviewId((current) => (current === id ? null : current));
    audioRef.current = audio;
    setPreviewId(id);
    void audio.play().catch(() => {
      setPreviewId(null);
      toast.error("Non riesco a riprodurre l'anteprima.");
    });
  }

  useEffect(() => () => audioRef.current?.pause(), []);

  return { previewId, toggle };
}

/** Suoni e rumori del paziente: il docente li carica e li fa partire sui dispositivi dei simulanti. */
export function SoundControl({ sim }: { sim: Simulation }) {
  const requestUpload = useServerFn(requestSoundUpload);
  const removeUpload = useServerFn(removeSoundUpload);
  const inputRef = useRef<HTMLInputElement>(null);
  const credentials = sim.session.credentials;
  const preview = usePreview();
  const [openGroup, setOpenGroup] = useState<SoundGroup | null>("letto");

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!credentials) throw new Error("Sessione non disponibile.");
      if (!file.type.startsWith("audio/")) throw new Error("Scegli un file audio (mp3, wav, m4a…).");
      if (file.size > MAX_BYTES) throw new Error("Il file supera i 15 MB.");
      const slot = await requestUpload({
        data: { ...credentials, extension: audioExtension(file.name) },
      });
      if (!slot.ok) throw new Error("Caricamento non autorizzato.");
      const { error } = await supabase.storage
        .from("sim-audio")
        .uploadToSignedUrl(slot.path, slot.token, file, { contentType: file.type });
      if (error) throw new Error("Caricamento non riuscito. Riprova.");
      const url = sessionSoundUrl(slot.path);
      if (!url) throw new Error("Caricamento non riuscito. Riprova.");
      return { title: file.name.replace(/\.[^.]+$/, ""), url };
    },
    onSuccess: ({ title, url }) => sim.addSound(title, url),
    onError: (err) => toast.error(err instanceof Error ? err.message : "Caricamento non riuscito."),
  });

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Volume2 className="h-4 w-4 text-primary" aria-hidden />
        Suoni del paziente
      </h2>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        Li fai partire tu e si sentono sui dispositivi dei simulanti, che non leggono il nome dei
        suoni della raccolta. Con le cuffie li ascolti prima, solo tu.
      </p>

      <div className="mt-3 space-y-2">
        {GROUPS.map((group) => {
          const open = openGroup === group;
          const items = SOUND_LIBRARY.filter((sound) => sound.group === group);
          return (
            <div key={group} className="rounded-lg border border-border">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenGroup(open ? null : group)}
                className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 text-left text-sm font-medium text-foreground"
              >
                <span className="truncate">
                  {SOUND_GROUP_LABEL[group]}{" "}
                  <span className="font-normal text-muted-foreground">({items.length})</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
              {open ? (
                <ul className="max-h-96 space-y-2 overflow-y-auto border-t border-border p-2">
                  {items.map((sound) => {
                    const active = sim.playing?.soundId === sound.id;
                    const previewing = preview.previewId === sound.id;
                    return (
                      <li
                        key={sound.id}
                        className={`rounded-lg border p-2 ${
                          active ? "border-primary bg-accent" : "border-border bg-background"
                        }`}
                      >
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                          <span className="min-w-0 text-sm font-medium leading-snug text-foreground">
                            {sound.title}
                          </span>
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant={previewing ? "default" : "ghost"}
                              className="h-7 px-2"
                              aria-pressed={previewing}
                              aria-label={`Ascolta in anteprima: ${sound.title}`}
                              onClick={() => preview.toggle(sound.id, sound.url)}
                            >
                              <Headphones className="h-3.5 w-3.5" aria-hidden />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2"
                              aria-label={`Riproduci una volta: ${sound.title}`}
                              onClick={() => sim.playSound(sound.id, false)}
                            >
                              <Play className="h-3.5 w-3.5" aria-hidden />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 px-2"
                              aria-label={`Riproduci in continuo: ${sound.title}`}
                              onClick={() => sim.playSound(sound.id, true)}
                            >
                              <Repeat className="h-3.5 w-3.5" aria-hidden />
                            </Button>
                          </div>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          <span
                            className={
                              sound.nature === "clinica"
                                ? "font-medium text-primary"
                                : "font-medium text-foreground"
                            }
                          >
                            {SOUND_NATURE_LABEL[sound.nature]}.
                          </span>{" "}
                          {sound.note}
                        </p>
                        <a
                          href={sound.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex max-w-full items-center gap-1 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
                        >
                          <span className="truncate">
                            {sound.author} · {sound.sourceName} · {sound.licence}
                          </span>
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
      </div>

      <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        I tuoi suoni
      </h3>
      {sim.sounds.length === 0 ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Carica le tue registrazioni per aggiungerle a questa simulazione.
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {sim.sounds.map((sound) => {
            const active = sim.playing?.soundId === sound.id;
            return (
              <li
                key={sound.id}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-2 ${
                  active ? "border-primary bg-accent" : "border-border bg-background"
                }`}
              >
                <span className="truncate text-sm text-foreground">{sound.title}</span>
                <div className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2"
                    aria-label={`Riproduci una volta: ${sound.title}`}
                    onClick={() => sim.playSound(sound.id, false)}
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2"
                    aria-label={`Riproduci in continuo: ${sound.title}`}
                    onClick={() => sim.playSound(sound.id, true)}
                  >
                    <Repeat className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2"
                    aria-label={`Elimina suono: ${sound.title}`}
                    onClick={() => {
                      sim.removeSound(sound.id);
                      if (credentials && sessionSoundPath(sound.url)) {
                        void removeUpload({ data: { ...credentials, url: sound.url } }).catch(
                          () => undefined,
                        );
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          className="sr-only"
          aria-label="Carica un file audio"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload.mutate(file);
            e.target.value = "";
          }}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={upload.isPending || !credentials}
          onClick={() => inputRef.current?.click()}
        >
          {upload.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Upload className="mr-2 h-4 w-4" aria-hidden />
          )}
          Carica un suono
        </Button>
        {sim.playing ? (
          <Button size="sm" onClick={sim.stopSound}>
            <Square className="mr-2 h-4 w-4" aria-hidden />
            Ferma il suono
          </Button>
        ) : null}
      </div>
    </section>
  );
}
