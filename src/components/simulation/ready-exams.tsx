import { ClipboardCheck, Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Simulation } from "@/hooks/use-simulation";
import { EXAM_LABEL, type ReadyExam } from "@/lib/exam-ready";
import { canPrepareNormalExam, NORMAL_EXAM_LABELS, NORMAL_RESULTS_SOURCE, type NormalExamKind } from "@/lib/normal-exams";

function ReadyItem({ sim, exam }: { sim: Simulation; exam: ReadyExam }) {
  const images = sim.media.filter((item) => exam.keys.includes(`media:${item.id}`));
  const lab = sim.caseData?.laboratoryResults ?? [];
  const gas = sim.caseData?.bloodGasResults ?? [];
  const values = exam.keys.flatMap((key) => {
    const [type, index] = key.split(":");
    const text = type === "lab" ? lab[Number(index)] : type === "gas" ? gas[Number(index)] : undefined;
    return text ? [text] : [];
  });
  const label = EXAM_LABEL[exam.kind];

  return (
    <li className="rounded-lg border border-primary/30 bg-accent p-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <p className="text-sm font-semibold text-foreground">
          {label} <span className="font-normal text-muted-foreground">· richiesto a T+{exam.minute} min</span>
        </p>
        <Button
          size="sm"
          variant="ghost"
          className="h-7 px-2"
          aria-label={`Togli ${label} dagli esami pronti`}
          onClick={() => sim.dismissReadyExam(exam.id)}
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </Button>
      </div>
      {images.map((item) => (
        <div key={item.id} className="mt-2 grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
          <img
            src={item.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-16 w-full rounded bg-monitor object-cover"
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">{item.title}</span>
            {item.note ? ` — ${item.note}` : ""}
          </p>
        </div>
      ))}
      {values.length > 0 ? (
        <ul className="mt-2 space-y-0.5 text-xs text-foreground">
          {values.map((value, index) => (
            <li key={index}>{value}</li>
          ))}
        </ul>
      ) : null}
      {exam.keys.length > 0 ? (
        <Button size="sm" className="mt-3" onClick={() => sim.showReadyExam(exam.id)}>
          <Eye className="mr-2 h-4 w-4" aria-hidden />
          Mostra {label} ai simulanti
        </Button>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          Nessun nuovo materiale pronto: puoi aggiungerlo dai riquadri a destra.
        </p>
      )}
    </li>
  );
}

/** Materiale degli esami richiesti dai simulanti: compare qui, pronto da mostrare con un clic. */
export function ReadyExams({ sim }: { sim: Simulation }) {
  return (
    <section aria-label="Esami richiesti" className="rounded-xl border border-border bg-card p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <ClipboardCheck className="h-4 w-4 text-primary" aria-hidden />
          Esami richiesti
        </h2>
        <div className="flex items-center gap-2">
          <Label htmlFor="auto-show-exams" className="text-xs font-normal text-muted-foreground">
            Mostra subito ai simulanti
          </Label>
          <Switch id="auto-show-exams" checked={sim.autoShowExams} onCheckedChange={sim.setAutoShowExams} />
        </div>
      </div>
      {sim.readyExams.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {sim.readyExams.map((exam) => (
            <ReadyItem key={exam.id} sim={sim} exam={exam} />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          Quando i simulanti richiedono ECG, emogas, laboratorio, RX, ecografia o TC, il materiale compare qui.
        </p>
      )}
      <details className="mt-4 border-t border-border pt-3">
        <summary className="cursor-pointer text-sm font-semibold text-foreground">Modelli nella norma</summary>
        <p className="mt-2 text-xs text-muted-foreground">
          Solo se coerenti con il caso. Non sostituiscono esami già presenti e restano nascosti finché li mostri.
          Laboratorio ed emogas: esempi per adulti; emogas arterioso in aria ambiente, al livello del mare.
          Controlla età, ossigenoterapia e valori prima di mostrarli. L’eco è solo polmonare in M-mode, non una FAST completa.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(NORMAL_EXAM_LABELS) as NormalExamKind[]).map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant="outline"
              disabled={!sim.caseData || !canPrepareNormalExam(sim.caseData, sim.media, kind)}
              onClick={() => sim.addNormalExam(kind)}
            >
              {NORMAL_EXAM_LABELS[kind]}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Ritrovi i modelli nei riquadri «Laboratorio ed emogas» e «Immagini cliniche», con i comandi per mostrarli.
          I pulsanti sono disattivati se l’esame è già presente; i modelli numerici non si applicano ai minori.
        </p>
        <a href={NORMAL_RESULTS_SOURCE} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-muted-foreground underline">
          Valori di riferimento: ABIM 2026
        </a>
      </details>
    </section>
  );
}
