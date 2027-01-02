import { useId } from "react";
import { Switch } from "@/components/ui/switch";
import { useCreditSaver } from "@/hooks/use-credit-saver";

/** Interruttore del solo docente: fa rispondere Gemini gratuito al posto dei crediti Lovable. */
export function CreditSaverToggle({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const [on, setOn] = useCreditSaver();
  const id = useId();
  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-muted px-3 py-2 ${className}`}
    >
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-foreground">
          Risparmio crediti: usa Gemini gratuito
        </label>
        {compact ? null : (
          <p className="text-xs text-muted-foreground">
            Le generazioni passano dal modello gratuito di Google e non consumano crediti Lovable. Se Gemini non
            risponde si usano i crediti, con un avviso. Vale su questo dispositivo.
          </p>
        )}
      </div>
      <Switch id={id} checked={on} onCheckedChange={setOn} />
    </div>
  );
}
