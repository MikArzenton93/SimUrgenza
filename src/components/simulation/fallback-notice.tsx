import { Info } from "lucide-react";
import { FALLBACK_NOTICE, SAVER_MISSED_NOTICE, SAVER_NOTICE } from "@/lib/simulation";
import { useCreditSaver } from "@/hooks/use-credit-saver";

/**
 * Avvisi per il solo docente: `used` quando ha risposto il modello gratuito, `missed` quando
 * il risparmio crediti era acceso ma l'ultima richiesta è passata dai crediti Lovable.
 */
export function FallbackNotice({
  used = true,
  missed = false,
  className = "",
}: {
  used?: boolean;
  missed?: boolean;
  className?: string;
}) {
  const [saver] = useCreditSaver();
  const lines = [
    ...(used ? [saver ? SAVER_NOTICE : FALLBACK_NOTICE] : []),
    ...(missed ? [SAVER_MISSED_NOTICE] : []),
  ];
  if (lines.length === 0) return null;
  return (
    <div className={`space-y-2 ${className}`}>
      {lines.map((line) => (
        <p
          key={line}
          role="status"
          className="flex items-start gap-2 rounded-lg border border-border bg-muted px-3 py-2 text-xs text-muted-foreground"
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="min-w-0">{line}</span>
        </p>
      ))}
    </div>
  );
}
