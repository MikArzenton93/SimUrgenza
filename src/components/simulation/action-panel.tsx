import { useState } from "react";
import { Loader2, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ActionPanel({
  pending,
  disabled,
  onSubmit,
}: {
  pending: boolean;
  disabled: boolean;
  onSubmit: (action: string) => void;
}) {
  const [value, setValue] = useState("");
  const canSubmit = value.trim().length > 0 && !pending && !disabled;

  function submit() {
    if (!canSubmit) return;
    onSubmit(value.trim());
    setValue("");
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <label htmlFor="clinical-action" className="mb-2 block text-sm font-semibold text-foreground">
        Cosa fanno i simulanti? Riporta le loro decisioni in testo libero
      </label>
      <Textarea
        id="clinical-action"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            submit();
          }
        }}
        disabled={pending || disabled}
        rows={3}
        maxLength={2000}
        placeholder="Es. «Posizioniamo due accessi venosi, preleviamo emocolture e lattato, avviamo ceftriaxone 2 g ev e bolo di cristalloidi 30 ml/kg»"
        className="resize-none"
      />
      <div className="mt-3 flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          Ctrl + Invio per confermare
        </span>
        <Button onClick={submit} disabled={!canSubmit}>
          {pending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              Il paziente evolve…
            </>
          ) : (
            <>
              <SendHorizontal className="mr-2 h-4 w-4" aria-hidden />
              Esegui
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
