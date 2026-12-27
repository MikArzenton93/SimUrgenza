import { Copy, ExternalLink, RefreshCw, Smartphone } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Simulation } from "@/hooks/use-simulation";

/** QR della sessione che i simulanti inquadrano sui propri dispositivi. */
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
          <div className="mt-4 flex justify-center">
            {link ? (
              <QRCodeSVG
                value={link}
                size={224}
                level="M"
                marginSize={4}
                bgColor="#ffffff"
                fgColor="#000000"
                title="QR code per collegarsi alla sessione simulanti"
                role="img"
                aria-label="QR code per collegarsi alla sessione simulanti"
                className="h-auto max-w-full rounded-md"
              />
            ) : null}
          </div>
          <p className="mt-3 text-center text-sm text-foreground">
            Inquadra il QR code con la fotocamera del cellulare.
          </p>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Codice sessione: <span className="font-mono font-semibold tracking-widest">{code}</span>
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
            Il QR code apre direttamente la sessione. I simulanti vedono solo ciò che rendi visibile.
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
