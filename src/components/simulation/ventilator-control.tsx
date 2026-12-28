import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Power, Wind } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Simulation } from "@/hooks/use-simulation";
import { getTraineeVentilator } from "@/lib/session.functions";
import { VENT_SUPPORTS, VENT_SUPPORT_LABEL } from "@/lib/ventilator";
import { RevealToggle } from "./reveal-toggle";
import { VentilatorEditor } from "./ventilator-editor";

/** Il docente accende il ventilatore, decide se mostrarlo e quando il paziente ne risente. */
export function VentilatorControl({ sim }: { sim: Simulation }) {
  const fetchInput = useServerFn(getTraineeVentilator);
  const ventilator = sim.ventilator;
  const credentials = sim.session.credentials;
  const lastNonce = useRef<string | null>(null);

  // Le impostazioni dei simulanti arrivano solo mentre il ventilatore è mostrato.
  const incoming = useQuery({
    queryKey: ["ventilatore-simulanti", credentials?.code ?? null],
    queryFn: () => (credentials ? fetchInput({ data: credentials }) : null),
    enabled: Boolean(ventilator?.shown && credentials),
    refetchInterval: 2500,
    retry: 1,
  });
  const received = incoming.data ?? null;
  useEffect(() => {
    if (!received || received.nonce === lastNonce.current) return;
    lastNonce.current = received.nonce;
    sim.changeVentilator(received.settings, true);
    toast.info("I simulanti hanno cambiato le impostazioni del ventilatore.");
    // `sim.changeVentilator` aggiorna lo stato in modo funzionale: basta la nuova ricevuta.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [received?.nonce]);

  const blocked = sim.advancing || sim.debriefing || sim.conclusion !== null;

  return (
    <section aria-label="Ventilatore" className="rounded-xl border border-border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
          <Wind className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span className="truncate">
            Ventilatore{ventilator ? ` · ${VENT_SUPPORT_LABEL[ventilator.support]}` : ""}
          </span>
        </h2>
        {ventilator ? (
          <RevealToggle shown={ventilator.shown} label="ventilatore" onChange={sim.setVentilatorShown} />
        ) : null}
      </div>

      {ventilator ? (
        <div className="mt-3 space-y-3">
          <VentilatorEditor
            support={ventilator.support}
            settings={ventilator.settings}
            onChange={(settings) => sim.changeVentilator(settings, false)}
          />
          {ventilator.pending ? (
            <p className="rounded-lg border border-primary/40 bg-accent p-2 text-xs text-foreground">
              {ventilator.fromTrainees
                ? "Impostazioni cambiate dai simulanti: il paziente non ne ha ancora risentito."
                : "Il paziente non ha ancora risentito di queste impostazioni."}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">Il paziente sta evolvendo con queste impostazioni.</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={blocked} onClick={sim.applyVentilator}>
              {sim.advancing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden /> : null}
              Fai evolvere il paziente
            </Button>
            <Button size="sm" variant="ghost" onClick={sim.stopVentilator}>
              <Power className="mr-2 h-4 w-4" aria-hidden />
              Spegni
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {ventilator.shown
              ? "I simulanti vedono il ventilatore e possono cambiarne le impostazioni."
              : "Nascosto ai simulanti: mostralo per lasciarli impostare il ventilatore."}
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-muted-foreground">
            Spento. Accendilo quando il team inizia la ventilazione.
          </p>
          <div className="flex flex-wrap gap-2">
            {VENT_SUPPORTS.map((support) => (
              <Button key={support} size="sm" variant="outline" onClick={() => sim.startVentilator(support)}>
                {support === "niv" ? "Avvia NIV" : "Paziente intubato"}
              </Button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
