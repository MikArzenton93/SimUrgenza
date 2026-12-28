import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitVentilatorSettings } from "@/lib/session.functions";
import {
  VENT_SUPPORT_LABEL,
  sameVentilatorSettings,
  type VentilatorSettings,
  type VentilatorState,
} from "@/lib/ventilator";
import { VentilatorEditor } from "./ventilator-editor";

/** Ventilatore sul dispositivo dei simulanti: scelgono le impostazioni e le confermano al docente. */
export function VentilatorPanel({ ventilator, code }: { ventilator: VentilatorState; code: string }) {
  // Quando il docente pubblica impostazioni nuove, lo schermo riparte da quelle.
  return <Panel key={JSON.stringify(ventilator)} ventilator={ventilator} code={code} />;
}

function Panel({ ventilator, code }: { ventilator: VentilatorState; code: string }) {
  const submit = useServerFn(submitVentilatorSettings);
  const [draft, setDraft] = useState<VentilatorSettings>(ventilator.settings);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);
  const mutation = useMutation({
    mutationFn: (settings: VentilatorSettings) => submit({ data: { code, settings } }),
    onSuccess: (result) => {
      setSent(result.ok);
      setFailed(!result.ok);
    },
    onError: () => setFailed(true),
  });
  const changed = !sameVentilatorSettings(draft, ventilator.settings);

  return (
    <section aria-label="Ventilatore" className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
          <Wind className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span className="truncate">Ventilatore · {VENT_SUPPORT_LABEL[ventilator.support]}</span>
        </h2>
        <Button
          size="sm"
          disabled={!changed || mutation.isPending || sent}
          onClick={() => {
            setFailed(false);
            mutation.mutate(draft);
          }}
        >
          {mutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Check className="mr-2 h-4 w-4" aria-hidden />
          )}
          Conferma impostazioni
        </Button>
      </div>
      <VentilatorEditor
        support={ventilator.support}
        settings={draft}
        disabled={mutation.isPending}
        onChange={(settings) => {
          setDraft(settings);
          setSent(false);
        }}
      />
      <p role="status" className="mt-2 text-xs text-muted-foreground">
        {failed
          ? "Non riesco a inviare le impostazioni. Riprova."
          : sent
            ? "Impostazioni inviate al docente."
            : changed
              ? "Impostazioni modificate: premi «Conferma impostazioni» per applicarle."
              : "Cambia le impostazioni con + e −, poi confermale."}
      </p>
    </section>
  );
}
