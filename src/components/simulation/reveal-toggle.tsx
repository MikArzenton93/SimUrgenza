import { Eye, EyeOff } from "lucide-react";

/** Interruttore con cui il docente mostra o nasconde un elemento ai simulanti. */
export function RevealToggle({
  shown,
  label,
  onChange,
  compact = false,
}: {
  shown: boolean;
  /** Nome dell'elemento, per chi usa lettori di schermo. */
  label: string;
  onChange: (show: boolean) => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={shown}
      aria-label={`${shown ? "Nascondi ai simulanti" : "Mostra ai simulanti"}: ${label}`}
      onClick={() => onChange(!shown)}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
        shown
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
      }`}
    >
      {shown ? <Eye className="h-3.5 w-3.5" aria-hidden /> : <EyeOff className="h-3.5 w-3.5" aria-hidden />}
      {compact ? null : shown ? "Visibile" : "Nascosto"}
    </button>
  );
}
