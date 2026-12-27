import { useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Play, Repeat, Square, Trash2, Upload, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { requestSoundUpload, requestSoundUrl } from "@/lib/session.functions";
import type { Simulation } from "@/hooks/use-simulation";

const MAX_BYTES = 15 * 1024 * 1024;

/** Suoni e rumori del paziente: il docente li carica e li fa partire sui dispositivi dei simulanti. */
export function SoundControl({ sim }: { sim: Simulation }) {
  const requestUpload = useServerFn(requestSoundUpload);
  const requestUrl = useServerFn(requestSoundUrl);
  const inputRef = useRef<HTMLInputElement>(null);
  const credentials = sim.session.credentials;

  const upload = useMutation({
    mutationFn: async (file: File) => {
      if (!credentials) throw new Error("Sessione non disponibile.");
      if (!file.type.startsWith("audio/")) throw new Error("Scegli un file audio (mp3, wav, m4a…).");
      if (file.size > MAX_BYTES) throw new Error("Il file supera i 15 MB.");
      const extension = (file.name.split(".").pop() ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const slot = await requestUpload({
        data: { ...credentials, extension: extension.length >= 2 && extension.length <= 5 ? extension : "mp3" },
      });
      if (!slot.ok) throw new Error("Caricamento non autorizzato.");
      const { error } = await supabase.storage
        .from("sim-audio")
        .uploadToSignedUrl(slot.path, slot.token, file, { contentType: file.type });
      if (error) throw new Error("Caricamento non riuscito. Riprova.");
      const link = await requestUrl({ data: { ...credentials, path: slot.path } });
      if (!link.ok) throw new Error("Caricamento non riuscito. Riprova.");
      return { title: file.name.replace(/\.[^.]+$/, ""), url: link.url };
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
      {sim.sounds.length === 0 ? (
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          Carica registrazioni (respiro, tosse, lamenti, auscultazione…): le fai partire tu e si
          sentono sui dispositivi dei simulanti.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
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
                    onClick={() => sim.removeSound(sound.id)}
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
