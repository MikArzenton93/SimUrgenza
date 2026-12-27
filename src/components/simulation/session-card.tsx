import { Copy, ExternalLink, RefreshCw, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Simulation } from "@/hooks/use-simulation";

/** Codice e link che i simulanti aprono sui propri dispositivi. */
export function SessionCard({ session }: { session: Simulation["session"] }) {
  const code = session.credentials?.code ?? null;
  const link =
    code && typeof window !== "undefined"
      ? `${window.location.origin}/simulanti?codice=${code}`
      : "";

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copiato");
    } catch {
      toast.error("Non riesco a copiare: seleziona il link e copialo a mano.");
    }
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Smartphone className="h-4 w-4 text-primary" aria-hidden />
        Schermo dei simulanti
      </h2>
      {code ? (
        <>
          <p className="mt-3 text-xs text-muted-foreground">Codice sessione</p>
          <p className="font-mono text-3xl font-semibold tracking-[0.2em] text-foreground">{code}</p>
          <p className="mt-2 break-all rounded-md bg-secondary px-2 py-1.5 font-mono text-xs text-foreground">
            {link}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={copy}>
              <Copy className="mr-2 h-4 w-4" aria-hidden />
              Copia il link
            </Button>
            <Button size="sm" variant="outline" asChild>
              <a href={link} target="_blank" rel="noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" aria-hidden />
                Anteprima
              </a>
            </Button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            I simulanti aprono il link, oppure la pagina «simulanti» del sito inserendo il codice.
            Vedono solo ciò che rendi visibile.
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Sessione non disponibile.</p>
      )}
      {session.error ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-md bg-vital-soft-critical p-2 text-xs text-vital-text-critical">
          <span>Aggiornamento ai simulanti non riuscito.</span>
          <Button size="sm" variant="outline" onClick={session.retry}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Riprova
          </Button>
        </div>
      ) : null}
    </section>
  );
}
