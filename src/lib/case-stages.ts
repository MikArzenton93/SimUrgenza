import {
  PHYSICAL_EXAM_STEPS,
  type CaseStage,
  type ClinicalCase,
  type StageDraft,
  type TurnHistory,
  type Vitals,
} from "./simulation";

/** Stati del caso preparati dal docente: si applicano senza chiamare l'IA. */

export function newStageId(existing: readonly { id: string }[]): string {
  for (let index = existing.length + 1; ; index++) {
    const id = `stato-${index}`;
    if (!existing.some((stage) => stage.id === id)) return id;
  }
}

/** Minuti di timer validi (1-180, interi) oppure null quando lo stato lo applica solo il docente. */
export function stageMinutes(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  const minutes = Math.round(value);
  return minutes >= 1 && minutes <= 180 ? minutes : null;
}

/** Trasforma lo stato scritto dall'IA in uno stato del caso, entro i limiti accettati al salvataggio. */
export function stageFromDraft(draft: StageDraft, id: string): CaseStage {
  return {
    id,
    name: draft.name.trim().slice(0, 120),
    description: draft.description.trim().slice(0, 3000),
    afterMinutes: stageMinutes(draft.afterMinutes),
    vitals: draft.vitals,
    physicalExam: draft.physicalExam,
    bloodGasResults: draft.bloodGasResults
      .map((value) => value.trim().slice(0, 300))
      .filter(Boolean)
      .slice(0, 12),
  };
}

export interface AppliedStage {
  caseData: ClinicalCase;
  vitals: Vitals;
  /** Chiavi rivelate che restano valide: un emogas nuovo torna nascosto finché il docente non lo mostra. */
  revealed: string[];
  bloodGasChanged: boolean;
}

/**
 * Porta il paziente nello stato scelto: parametri dello stato, voci dell'esame obiettivo compilate
 * (quelle vuote restano com'erano) ed emogas dello stato, se presente.
 */
export function applyStage(
  state: { caseData: ClinicalCase; revealed: string[] },
  stage: CaseStage,
): AppliedStage {
  const physicalExam = { ...state.caseData.physicalExam };
  for (const step of PHYSICAL_EXAM_STEPS) {
    const text = stage.physicalExam[step].trim();
    if (text) physicalExam[step] = text;
  }
  const bloodGas = stage.bloodGasResults.map((value) => value.trim()).filter(Boolean);
  const bloodGasChanged = bloodGas.length > 0;
  return {
    caseData: {
      ...state.caseData,
      physicalExam,
      ...(bloodGasChanged ? { bloodGasResults: bloodGas } : {}),
    },
    vitals: stage.vitals,
    revealed: bloodGasChanged ? state.revealed.filter((key) => !key.startsWith("gas:")) : state.revealed,
    bloodGasChanged,
  };
}

/** Voce di cronologia per il motore e per il debriefing: dice che lo stato è stato deciso dal docente. */
export function stageHistory(stage: CaseStage): TurnHistory {
  return {
    action: `Il docente porta il paziente allo stato previsto «${stage.name || "senza nome"}».`,
    narrative: stage.description,
    findings: [],
    minutesElapsed: 0,
    condition: "stabile",
  };
}
