import { useState } from "react";
import { ChevronDown, Layers, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { newStageId, stageMinutes } from "@/lib/case-stages";
import {
  ASSIST_REQUEST_MAX,
  PHYSICAL_EXAM_LABEL,
  PHYSICAL_EXAM_STEPS,
  STAGES_MAX,
  EMPTY_PHYSICAL_EXAM,
  type CaseStage,
  type PhysicalExam,
  type Vitals,
} from "@/lib/simulation";

export type NumericVital = Exclude<keyof Vitals, "rhythm">;

export const VITAL_INPUTS: { key: NumericVital; label: string; unit: string }[] = [
  { key: "heartRate", label: "FC", unit: "bpm" },
  { key: "systolic", label: "PA sistolica", unit: "mmHg" },
  { key: "diastolic", label: "PA diastolica", unit: "mmHg" },
  { key: "spo2", label: "SpO₂", unit: "%" },
  { key: "respiratoryRate", label: "FR", unit: "atti/min" },
  { key: "etco2", label: "etCO₂", unit: "mmHg" },
  { key: "temperature", label: "Temperatura", unit: "°C" },
  { key: "gcs", label: "GCS", unit: "/15" },
];

export const AUTO_TEXTAREA = "min-h-0 resize-none overflow-hidden [field-sizing:content] px-2 py-1.5 text-sm";

export function vitalsToText(vitals: Vitals): Record<NumericVital, string> {
  return {
    heartRate: String(vitals.heartRate),
    systolic: String(vitals.systolic),
    diastolic: String(vitals.diastolic),
    spo2: String(vitals.spo2),
    respiratoryRate: String(vitals.respiratoryRate),
    etco2: String(vitals.etco2),
    temperature: String(vitals.temperature),
    gcs: String(vitals.gcs),
  };
}

/** Numero scritto dal docente, oppure il valore di riserva se il campo è vuoto o non valido. */
export function parseNumber(text: string, fallback: number): number {
  const value = Number(text.replace(",", "."));
  return text.trim() !== "" && Number.isFinite(value) ? value : fallback;
}

export function vitalsFromText(text: Record<NumericVital, string>, rhythm: string, fallback: Vitals): Vitals {
  return {
    rhythm: rhythm.trim() || fallback.rhythm || "Ritmo sinusale",
    heartRate: parseNumber(text.heartRate, fallback.heartRate),
    systolic: parseNumber(text.systolic, fallback.systolic),
    diastolic: parseNumber(text.diastolic, fallback.diastolic),
    spo2: parseNumber(text.spo2, fallback.spo2),
    respiratoryRate: parseNumber(text.respiratoryRate, fallback.respiratoryRate),
    etco2: parseNumber(text.etco2, fallback.etco2),
    temperature: parseNumber(text.temperature, fallback.temperature),
    gcs: parseNumber(text.gcs, fallback.gcs),
  };
}

/** Uno stato mentre il docente lo scrive: i numeri restano testo finché non si salva. */
export interface StageForm {
  id: string;
  name: string;
  minutes: string;
  description: string;
  vitals: Record<NumericVital, string>;
  rhythm: string;
  physicalExam: PhysicalExam;
  bloodGas: string;
}

export function stageToForm(stage: CaseStage): StageForm {
  return {
    id: stage.id,
    name: stage.name,
    minutes: stage.afterMinutes === null ? "" : String(stage.afterMinutes),
    description: stage.description,
    vitals: vitalsToText(stage.vitals),
    rhythm: stage.vitals.rhythm,
    physicalExam: { ...stage.physicalExam },
    bloodGas: stage.bloodGasResults.join("\n"),
  };
}

export function formToStage(form: StageForm, fallback: Vitals): CaseStage {
  return {
    id: form.id,
    name: form.name.trim(),
    description: form.description.trim(),
    afterMinutes: form.minutes.trim() === "" ? null : stageMinutes(parseNumber(form.minutes, Number.NaN)),
    vitals: vitalsFromText(form.vitals, form.rhythm, fallback),
    physicalExam: form.physicalExam,
    bloodGasResults: form.bloodGas
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 12),
  };
}

function Label({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-semibold text-muted-foreground">{text}</span>
      {children}
    </label>
  );
}

/** Stati successivi a quello iniziale: il docente li scrive a mano o li fa scrivere all'IA. */
export function StageEditor({
  stages,
  onChange,
  baseline,
  drafting,
  onDraft,
}: {
  stages: StageForm[];
  onChange: (stages: StageForm[]) => void;
  /** Parametri da cui parte un nuovo stato: l'ultimo stato, oppure quello iniziale. */
  baseline: () => Vitals;
  drafting: boolean;
  onDraft: (request: string, done: () => void) => void;
}) {
  const [request, setRequest] = useState("");
  const full = stages.length >= STAGES_MAX;
  const text = request.trim();

  function update(id: string, patch: Partial<StageForm>) {
    onChange(stages.map((stage) => (stage.id === id ? { ...stage, ...patch } : stage)));
  }

  function add() {
    const vitals = baseline();
    onChange([
      ...stages,
      {
        id: newStageId(stages),
        name: "",
        minutes: "",
        description: "",
        vitals: vitalsToText(vitals),
        rhythm: vitals.rhythm,
        physicalExam: { ...EMPTY_PHYSICAL_EXAM },
        bloodGas: "",
      },
    ]);
  }

  return (
    <section aria-label="Stati del caso">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Layers className="h-4 w-4 text-primary" aria-hidden />
        Stati del caso
      </h3>
      <p className="mb-3 mt-1 text-xs text-muted-foreground">
        Facoltativi. Il caso qui sopra è lo stato iniziale: aggiungi gli stati successivi (es. intermedio,
        avanzato). Durante la simulazione porti il paziente in uno stato con un tocco, oppure lo fai scattare da
        solo dopo i minuti di timer che indichi.
      </p>

      <div className="space-y-2">
        {stages.map((stage, index) => {
          const title = stage.name.trim() || `Stato ${index + 1}`;
          return (
            <details key={stage.id} open={stage.name.trim() === ""} className="rounded-lg border border-border bg-background">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                <span className="grid h-6 w-6 shrink-0 place-content-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
                  {index + 1}
                </span>
                <span className="min-w-0 truncate">{title}</span>
                {stage.minutes.trim() ? (
                  <span className="shrink-0 text-xs font-normal text-muted-foreground">a {stage.minutes} min</span>
                ) : null}
                <ChevronDown className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              </summary>
              <div className="space-y-3 border-t border-border p-3">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
                  <Label text="Nome dello stato (solo docente)">
                    <Input
                      value={stage.name}
                      maxLength={120}
                      onChange={(e) => update(stage.id, { name: e.target.value })}
                      placeholder="Es. Shock scompensato"
                    />
                  </Label>
                  <Label text="Scatta dopo (minuti di timer)">
                    <Input
                      inputMode="numeric"
                      maxLength={3}
                      value={stage.minutes}
                      onChange={(e) => update(stage.id, { minutes: e.target.value })}
                      placeholder="Solo a mano"
                    />
                  </Label>
                </div>
                <Label text="Cosa osservano i simulanti in questo stato">
                  <Textarea
                    rows={2}
                    maxLength={3000}
                    value={stage.description}
                    onChange={(e) => update(stage.id, { description: e.target.value })}
                    placeholder="Es. Il paziente diventa soporoso, sudato, con respiro superficiale"
                    className={AUTO_TEXTAREA}
                  />
                </Label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {VITAL_INPUTS.map((vital) => (
                    <Label key={vital.key} text={`${vital.label} (${vital.unit})`}>
                      <Input
                        inputMode="decimal"
                        maxLength={6}
                        value={stage.vitals[vital.key]}
                        onChange={(e) =>
                          update(stage.id, { vitals: { ...stage.vitals, [vital.key]: e.target.value } })
                        }
                      />
                    </Label>
                  ))}
                </div>
                <Label text="Ritmo al monitor (solo docente)">
                  <Input
                    value={stage.rhythm}
                    maxLength={200}
                    onChange={(e) => update(stage.id, { rhythm: e.target.value })}
                  />
                </Label>
                <div>
                  <p className="mb-1 text-xs font-semibold text-muted-foreground">
                    Esame obiettivo XABCDE in questo stato (le voci vuote restano come prima)
                  </p>
                  <div className="space-y-2">
                    {PHYSICAL_EXAM_STEPS.map((step) => (
                      <div key={step} className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-start gap-2">
                        <span className="grid h-7 w-7 place-content-center rounded-md bg-secondary text-xs font-bold text-foreground">
                          {step.toUpperCase()}
                        </span>
                        <Textarea
                          rows={1}
                          maxLength={600}
                          aria-label={`${PHYSICAL_EXAM_LABEL[step]} nello stato ${title}`}
                          value={stage.physicalExam[step]}
                          onChange={(e) =>
                            update(stage.id, { physicalExam: { ...stage.physicalExam, [step]: e.target.value } })
                          }
                          placeholder={PHYSICAL_EXAM_LABEL[step]}
                          className={AUTO_TEXTAREA}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <Label text="Emogas in questo stato (facoltativo, una voce per riga)">
                  <Textarea
                    rows={2}
                    maxLength={1500}
                    value={stage.bloodGas}
                    onChange={(e) => update(stage.id, { bloodGas: e.target.value })}
                    placeholder={"pH 7,21\npO₂ 55 mmHg\npCO₂ 62 mmHg"}
                    className={AUTO_TEXTAREA}
                  />
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => onChange(stages.filter((item) => item.id !== stage.id))}
                >
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden />
                  Togli lo stato {title}
                </Button>
              </div>
            </details>
          );
        })}
      </div>

      <div className="mt-3 space-y-2 rounded-lg border border-dashed border-border p-3">
        <Label text="Descrivi lo stato e fallo scrivere all'IA">
          <Textarea
            rows={2}
            maxLength={ASSIST_REQUEST_MAX}
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            placeholder="Es. Dopo 10 minuti senza ossigeno: ipossia grave, sopore e bradicardia"
            className={AUTO_TEXTAREA}
          />
        </Label>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={full || drafting || text.length < 2}
            onClick={() => onDraft(text, () => setRequest(""))}
          >
            {drafting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Sparkles className="mr-2 h-4 w-4" aria-hidden />
            )}
            Scrivi lo stato con l'IA
          </Button>
          <Button type="button" size="sm" variant="outline" disabled={full} onClick={add}>
            <Plus className="mr-2 h-4 w-4" aria-hidden />
            Aggiungi uno stato a mano
          </Button>
          {full ? <span className="text-xs text-muted-foreground">Massimo {STAGES_MAX} stati.</span> : null}
        </div>
      </div>
    </section>
  );
}
