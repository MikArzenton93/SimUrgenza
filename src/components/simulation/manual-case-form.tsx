import { useState } from "react";
import { ArrowLeft, Loader2, Play, Save, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  PHYSICAL_EXAM_LABEL,
  PHYSICAL_EXAM_STEPS,
  type ClinicalCase,
  type PatientSex,
  type Setting,
  type Vitals,
} from "@/lib/simulation";

type NumericVital = Exclude<keyof Vitals, "rhythm">;

const VITAL_INPUTS: { key: NumericVital; label: string; unit: string }[] = [
  { key: "heartRate", label: "FC", unit: "bpm" },
  { key: "systolic", label: "PA sistolica", unit: "mmHg" },
  { key: "diastolic", label: "PA diastolica", unit: "mmHg" },
  { key: "spo2", label: "SpO₂", unit: "%" },
  { key: "respiratoryRate", label: "FR", unit: "atti/min" },
  { key: "etco2", label: "etCO₂", unit: "mmHg" },
  { key: "temperature", label: "Temperatura", unit: "°C" },
  { key: "gcs", label: "GCS", unit: "/15" },
];

type ListField =
  | "laboratoryResults"
  | "bloodGasResults"
  | "checklist"
  | "quickOptions"
  | "objectives"
  | "criticalActions"
  | "idealCourse";

const LIST_INPUTS: { key: ListField; label: string; placeholder: string }[] = [
  { key: "laboratoryResults", label: "Esami di laboratorio", placeholder: "Hb 13,2 g/dL\nCreatinina 1,1 mg/dL" },
  { key: "bloodGasResults", label: "Emogas", placeholder: "pH 7,31\npO₂ 62 mmHg\npCO₂ 48 mmHg" },
  { key: "checklist", label: "Checklist delle azioni attese", placeholder: "ECG a 12 derivazioni entro 10 minuti" },
  { key: "quickOptions", label: "Opzioni rapide per i simulanti", placeholder: "Somministra ASA 300 mg" },
  { key: "objectives", label: "Obiettivi didattici", placeholder: "Riconoscere lo shock" },
  { key: "criticalActions", label: "Azioni critiche", placeholder: "Controllo dell'emorragia" },
  { key: "idealCourse", label: "Condotta ideale", placeholder: "Valutazione XABCDE" },
];

const AUTO_TEXTAREA = "min-h-0 resize-none overflow-hidden [field-sizing:content] px-2 py-1.5 text-sm";

function toLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-semibold text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

/** Il docente scrive o corregge un caso a mano: nessuna generazione automatica. */
export function ManualCaseForm({
  initial,
  initialSetting,
  editingSaved,
  heading,
  pending,
  saving,
  onCancel,
  onStart,
  onSave,
  onPublish,
  onUpdateShared,
  updatingShared,
}: {
  initial: ClinicalCase;
  initialSetting: Setting;
  editingSaved: boolean;
  heading: string;
  pending: boolean;
  saving: boolean;
  onCancel: () => void;
  onStart: (caseData: ClinicalCase, setting: Setting) => void;
  onSave: (caseData: ClinicalCase, setting: Setting) => void;
  onPublish: (caseData: ClinicalCase, setting: Setting) => void;
  /** Presente solo quando l'amministratore corregge un caso della raccolta pubblica. */
  onUpdateShared: ((caseData: ClinicalCase, setting: Setting) => void) | null;
  updatingShared: boolean;
}) {
  const [draft, setDraft] = useState(initial);
  const [setting, setSetting] = useState(initialSetting);
  const [age, setAge] = useState(String(initial.patientAge));
  const [vitals, setVitals] = useState<Record<NumericVital, string>>(() => ({
    heartRate: String(initial.vitals.heartRate),
    systolic: String(initial.vitals.systolic),
    diastolic: String(initial.vitals.diastolic),
    spo2: String(initial.vitals.spo2),
    respiratoryRate: String(initial.vitals.respiratoryRate),
    etco2: String(initial.vitals.etco2),
    temperature: String(initial.vitals.temperature),
    gcs: String(initial.vitals.gcs),
  }));
  const [lists, setLists] = useState<Record<ListField, string>>(() => ({
    laboratoryResults: initial.laboratoryResults.join("\n"),
    bloodGasResults: initial.bloodGasResults.join("\n"),
    checklist: initial.checklist.join("\n"),
    quickOptions: initial.quickOptions.join("\n"),
    objectives: initial.objectives.join("\n"),
    criticalActions: initial.criticalActions.join("\n"),
    idealCourse: initial.idealCourse.join("\n"),
  }));

  const complete = draft.title.trim().length > 0 && draft.presentation.trim().length > 0;

  function build(): ClinicalCase {
    const number = (text: string, fallback: number) => {
      const value = Number(text.replace(",", "."));
      return text.trim() !== "" && Number.isFinite(value) ? value : fallback;
    };
    return {
      ...draft,
      title: draft.title.trim(),
      patientName: draft.patientName.trim() || "Paziente",
      patientAge: number(age, initial.patientAge),
      vitals: {
        rhythm: draft.vitals.rhythm.trim() || "Ritmo sinusale",
        heartRate: number(vitals.heartRate, initial.vitals.heartRate),
        systolic: number(vitals.systolic, initial.vitals.systolic),
        diastolic: number(vitals.diastolic, initial.vitals.diastolic),
        spo2: number(vitals.spo2, initial.vitals.spo2),
        respiratoryRate: number(vitals.respiratoryRate, initial.vitals.respiratoryRate),
        etco2: number(vitals.etco2, initial.vitals.etco2),
        temperature: number(vitals.temperature, initial.vitals.temperature),
        gcs: number(vitals.gcs, initial.vitals.gcs),
      },
      laboratoryResults: toLines(lists.laboratoryResults),
      bloodGasResults: toLines(lists.bloodGasResults),
      checklist: toLines(lists.checklist),
      quickOptions: toLines(lists.quickOptions),
      objectives: toLines(lists.objectives),
      criticalActions: toLines(lists.criticalActions),
      idealCourse: toLines(lists.idealCourse),
    };
  }

  const choice = (active: boolean) =>
    `rounded-lg border-2 px-3 py-2 text-sm font-medium transition-colors ${
      active ? "border-primary bg-accent text-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/40"
    }`;

  return (
    <div className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-foreground">{heading}</h2>
        <Button variant="ghost" size="sm" onClick={onCancel}>
          <ArrowLeft className="mr-2 h-4 w-4" aria-hidden />
          Indietro
        </Button>
      </div>

      <section className="space-y-3">
        <Field label="Titolo del caso (solo docente) *">
          <Input
            value={draft.title}
            maxLength={200}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="Es. Politrauma da incidente stradale"
          />
        </Field>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Scenario">
          <button type="button" aria-pressed={setting === "pronto-soccorso"} className={choice(setting === "pronto-soccorso")} onClick={() => setSetting("pronto-soccorso")}>
            Pronto Soccorso
          </button>
          <button type="button" aria-pressed={setting === "territorio"} className={choice(setting === "territorio")} onClick={() => setSetting("territorio")}>
            Preospedaliero
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_6rem_auto]">
          <Field label="Nome del paziente">
            <Input
              value={draft.patientName}
              maxLength={100}
              onChange={(e) => setDraft({ ...draft, patientName: e.target.value })}
              placeholder="Es. Mario Rossi"
            />
          </Field>
          <Field label="Età">
            <Input inputMode="numeric" value={age} maxLength={3} onChange={(e) => setAge(e.target.value)} />
          </Field>
          <div>
            <span className="mb-1 block text-xs font-semibold text-muted-foreground">Sesso</span>
            <div className="flex gap-2" role="group" aria-label="Sesso">
              {(["Maschio", "Femmina"] satisfies PatientSex[]).map((sex) => (
                <button key={sex} type="button" aria-pressed={draft.patientSex === sex} className={choice(draft.patientSex === sex)} onClick={() => setDraft({ ...draft, patientSex: sex })}>
                  {sex}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <Field label="Presentazione del caso *">
          <Textarea
            rows={3}
            maxLength={3000}
            value={draft.presentation}
            onChange={(e) => setDraft({ ...draft, presentation: e.target.value })}
            placeholder="Ciò che i simulanti osservano all'arrivo del paziente, senza la diagnosi"
            className={AUTO_TEXTAREA}
          />
        </Field>
        <Field label="Anamnesi">
          <Textarea
            rows={3}
            maxLength={3000}
            value={draft.patientHistory}
            onChange={(e) => setDraft({ ...draft, patientHistory: e.target.value })}
            placeholder="Patologie, terapia domiciliare, allergie, evento"
            className={AUTO_TEXTAREA}
          />
        </Field>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Esame obiettivo XABCDE</h3>
        <div className="space-y-2">
          {PHYSICAL_EXAM_STEPS.map((step) => (
            <Field key={step} label={`${step.toUpperCase()} · ${PHYSICAL_EXAM_LABEL[step]}`}>
              <Textarea
                rows={1}
                maxLength={600}
                value={draft.physicalExam[step]}
                onChange={(e) =>
                  setDraft({ ...draft, physicalExam: { ...draft.physicalExam, [step]: e.target.value } })
                }
                className={AUTO_TEXTAREA}
              />
            </Field>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-foreground">Parametri iniziali</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {VITAL_INPUTS.map((vital) => (
            <Field key={vital.key} label={`${vital.label} (${vital.unit})`}>
              <Input
                inputMode="decimal"
                maxLength={6}
                value={vitals[vital.key]}
                onChange={(e) => setVitals({ ...vitals, [vital.key]: e.target.value })}
              />
            </Field>
          ))}
        </div>
        <div className="mt-3">
          <Field label="Ritmo al monitor (solo docente, guida le curve)">
            <Input
              value={draft.vitals.rhythm}
              maxLength={200}
              onChange={(e) => setDraft({ ...draft, vitals: { ...draft.vitals, rhythm: e.target.value } })}
              placeholder="Es. Fibrillazione atriale, QRS stretti"
            />
          </Field>
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-foreground">Risultati e materiale del docente</h3>
        <p className="mb-2 text-xs text-muted-foreground">Facoltativi: una voce per riga.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {LIST_INPUTS.map((list) => (
            <Field key={list.key} label={list.label}>
              <Textarea
                rows={2}
                maxLength={3000}
                value={lists[list.key]}
                onChange={(e) => setLists({ ...lists, [list.key]: e.target.value })}
                placeholder={list.placeholder}
                className={AUTO_TEXTAREA}
              />
            </Field>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" disabled={!complete || pending} onClick={() => onStart(build(), setting)}>
          {pending ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden />
          ) : (
            <Play className="mr-2 h-5 w-5" aria-hidden />
          )}
          Avvia il caso
        </Button>
        <Button size="lg" variant="outline" disabled={!complete || saving} onClick={() => onSave(build(), setting)}>
          {saving ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden />
          ) : (
            <Save className="mr-2 h-5 w-5" aria-hidden />
          )}
          {editingSaved ? "Salva modifiche" : "Salva caso"}
        </Button>
        {onUpdateShared ? (
          <Button
            size="lg"
            variant="outline"
            disabled={!complete || updatingShared}
            onClick={() => onUpdateShared(build(), setting)}
          >
            {updatingShared ? (
              <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden />
            ) : (
              <Save className="mr-2 h-5 w-5" aria-hidden />
            )}
            Salva le modifiche nella raccolta
          </Button>
        ) : null}
        <Button size="lg" variant="outline" disabled={!complete} onClick={() => onPublish(build(), setting)}>
          <Share2 className="mr-2 h-5 w-5" aria-hidden />
          Aggiungi alla raccolta pubblica
        </Button>
        {!complete ? (
          <p className="text-xs text-muted-foreground">Servono almeno titolo e presentazione.</p>
        ) : null}
      </div>
    </div>
  );
}
