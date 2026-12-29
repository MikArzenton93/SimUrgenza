import { Info } from "lucide-react";
import { FALLBACK_NOTICE } from "@/lib/simulation";

/** Avviso per il solo docente: l'ultima generazione è arrivata dal modello gratuito di riserva. */
export function FallbackNotice({ className = "" }: { className?: string }) {
  return (
    <p
      role="status"
      className={`flex items-start gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs text-muted-foreground ${className}`}
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="min-w-0">{FALLBACK_NOTICE}</span>
    </p>
  );
}
