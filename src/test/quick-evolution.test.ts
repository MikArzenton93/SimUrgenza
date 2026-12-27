import { describe, expect, it } from "vitest";
import { EXAM_CATALOG } from "../lib/exam-catalog";
import { catalogMediaId, planExamMaterial } from "../lib/exam-ready";
import { describeSource } from "../lib/media-sources";
import { composeTurn } from "../lib/quick-actions";
import type { ClinicalCase } from "../lib/simulation";
import { buildTraineeView, revealKey, traineeViewSchema, type MediaItem } from "../lib/trainee-view";

const caseData: ClinicalCase = {
  title: "STEMI inferiore",
  patientName: "Luca Bianchi",
  patientAge: 58,
  patientSex: "Maschio",
  patientHistory: "Fumatore.",
  presentation: "Dolore toracico da 40 minuti.",
  physicalExam: { x: "Nessuna emorragia", a: "Pervie", b: "MV presente", c: "Sudato, polso ritmico", d: "Vigile", e: "Nulla" },
  checklist: ["ECG entro 10 minuti", "ASA 300 mg", "Attivare emodinamica", "Accesso venoso", "Monitoraggio"],
  quickOptions: ["ASA 300 mg", "Nitrati sublinguali", "Morfina ev", "Eparina", "Attivare emodinamica", "Furosemide"],
  examMedia: ["ecg-stemi-inferiore"],
  laboratoryResults: ["Troponina I 0,9 ng/mL", "Emoglobina 14 g/dL", "Creatinina 1,0 mg/dL", "Potassio 4,1 mmol/L"],
  bloodGasResults: ["pH 7,38", "Lattati 1,9 mmol/L"],
  vitals: {
    heartRate: 62,
    systolic: 105,
    diastolic: 65,
    spo2: 96,
    respiratoryRate: 18,
    etco2: 36,
    temperature: 36.6,
    gcs: 15,
    rhythm: "Ritmo sinusale, sopraslivellamento ST",
  },
  resources: ["ECG"],
  imagingSuggestions: [],
  objectives: ["Riconoscere lo STEMI"],
  idealCourse: ["Riperfusione"],
  criticalActions: ["ECG"],
};

describe("Opzioni rapide", () => {
  it("unisce le voci spuntate senza richiedere testo", () => {
    expect(composeTurn({ selected: ["ECG a 12 derivazioni", "Ossigeno"], note: "", course: "auto" })).toEqual({
      action: "ECG a 12 derivazioni; Ossigeno",
    });
  });

  it("aggiunge il testo libero facoltativo e toglie i doppioni", () => {
    expect(
      composeTurn({ selected: ["Ossigeno", "Ossigeno"], note: " ASA 300 mg ", course: "auto" })?.action,
    ).toBe("Ossigeno. ASA 300 mg");
  });

  it("non invia nulla se non c'è alcuna scelta", () => {
    expect(composeTurn({ selected: [], note: "  ", course: "auto" })).toBeNull();
  });

  it("l'andamento scelto dal docente resta separato dall'azione dei simulanti", () => {
    const turn = composeTurn({ selected: [], note: "", course: "peggioramento" });
    expect(turn?.action).not.toMatch(/peggior/i);
    expect(turn?.directive).toMatch(/peggiorare/);
  });
});

describe("Esami richiesti dai simulanti", () => {
  const media: MediaItem[] = [];
  const base = { caseData, media, revealed: [] as string[], minute: 7 };

  it("un ECG richiesto fa comparire l'immagine della raccolta, ancora nascosta", () => {
    const plan = planExamMaterial(base, { performedExams: ["ecg"], examMedia: ["ecg-stemi-inferiore"], bloodGas: [] });
    const id = catalogMediaId("ecg-stemi-inferiore");
    expect(plan.media.map((m) => m.id)).toEqual([id]);
    expect(plan.ready).toEqual([expect.objectContaining({ kind: "ecg", keys: [revealKey.media(id)] })]);
  });

  it("senza un'immagine nuova propone quella già preparata per il caso", () => {
    const prepared: MediaItem = {
      id: "m1",
      kind: "rx",
      title: "RX torace",
      imageUrl: "https://example.org/rx.jpg",
      sourceUrl: "https://radiopaedia.org/cases/1",
    };
    const plan = planExamMaterial({ ...base, media: [prepared] }, { performedExams: ["rx"], examMedia: [], bloodGas: [] });
    expect(plan.ready[0]?.keys).toEqual([revealKey.media("m1")]);
  });

  it("un identificativo sconosciuto non aggiunge immagini", () => {
    const plan = planExamMaterial(base, { performedExams: ["tc"], examMedia: ["inventato"], bloodGas: [] });
    expect(plan.media).toEqual([]);
    expect(plan.ready[0]?.keys).toEqual([]);
  });

  it("l'emogas richiesto propone i valori aggiornati se nessuno è già stato mostrato", () => {
    const plan = planExamMaterial(base, { performedExams: ["emogas"], examMedia: [], bloodGas: ["pH 7,21", "Lattati 5,2 mmol/L"] });
    expect(plan.bloodGasResults).toEqual(["pH 7,21", "Lattati 5,2 mmol/L"]);
    expect(plan.ready[0]?.keys).toEqual([revealKey.bloodGas(0), revealKey.bloodGas(1)]);
  });

  it("un emogas già mostrato non viene riscritto: il controllo si aggiunge", () => {
    const plan = planExamMaterial(
      { ...base, revealed: [revealKey.bloodGas(0)] },
      { performedExams: ["emogas"], examMedia: [], bloodGas: ["pH 7,21"] },
    );
    expect(plan.bloodGasResults).toEqual(["pH 7,38", "Lattati 1,9 mmol/L", "T+7 min · pH 7,21"]);
    expect(plan.ready[0]?.keys).toEqual([revealKey.bloodGas(2)]);
  });

  it("il laboratorio richiesto propone solo i risultati non ancora mostrati", () => {
    const plan = planExamMaterial(
      { ...base, revealed: [revealKey.lab(0)] },
      { performedExams: ["laboratorio"], examMedia: [], bloodGas: [] },
    );
    expect(plan.ready[0]?.keys).toEqual([revealKey.lab(1), revealKey.lab(2), revealKey.lab(3)]);
  });
});

describe("Ciò che resta riservato al docente", () => {
  const plan = planExamMaterial(
    { caseData, media: [], revealed: [], minute: 3 },
    { performedExams: ["ecg"], examMedia: ["ecg-stemi-inferiore"], bloodGas: [] },
  );
  const state = {
    caseData,
    vitals: caseData.vitals,
    totalMinutes: 3,
    events: [
      { id: 1, type: "inizio" as const, narrative: caseData.presentation },
      {
        id: 2,
        type: "azione" as const,
        action: "ECG a 12 derivazioni",
        directive: "Il paziente deve peggiorare in questo turno.",
        narrative: "Il dolore aumenta.",
        findings: [],
        condition: "peggioramento" as const,
        minutesElapsed: 3,
        instructorNote: "Bene l'ECG precoce.",
      },
    ],
    visibleVitals: [],
    media: plan.media,
    spotlightId: null,
    sounds: [],
    playing: null,
    monitorBeep: false,
    debrief: null,
    debriefShared: false,
  };

  it("esame obiettivo, checklist e immagini non arrivano finché non sono rivelati", () => {
    const view = buildTraineeView({ ...state, revealed: [] });
    expect(view.exam).toEqual({});
    expect(view.media).toEqual([]);
    expect(JSON.stringify(view)).not.toContain("Attivare emodinamica");
  });

  it("l'esame obiettivo arriva voce per voce", () => {
    const view = buildTraineeView({ ...state, revealed: [revealKey.exam("b")] });
    expect(view.exam).toEqual({ b: "MV presente" });
  });

  it("un'immagine mostrata non porta con sé il reperto né l'andamento scelto dal docente", () => {
    const view = buildTraineeView({
      ...state,
      revealed: [...(plan.ready[0]?.keys ?? []), revealKey.narrative(2)],
    });
    expect(view.media).toHaveLength(1);
    expect(view.media[0]?.title).toBe("ECG a 12 derivazioni");
    const text = JSON.stringify(view);
    expect(text).not.toContain("STEMI inferiore");
    expect(text).not.toContain("deve peggiorare");
    expect(traineeViewSchema.safeParse(view).success).toBe(true);
  });
});

describe("Raccolta verificata di immagini", () => {
  it("ogni voce ha identificativo unico, fonte riconosciuta e crediti quando la licenza varia", () => {
    expect(new Set(EXAM_CATALOG.map((e) => e.id)).size).toBe(EXAM_CATALOG.length);
    for (const entry of EXAM_CATALOG) {
      const source = describeSource(entry.sourceUrl);
      expect(source, entry.id).not.toBeNull();
      const credit = "credit" in entry ? entry.credit : undefined;
      expect(source?.licence !== null || Boolean(credit), entry.id).toBe(true);
      expect(entry.traineeTitle).not.toContain(entry.finding);
    }
  });

  it("copre ECG, RX, ecografia e TC", () => {
    expect(new Set(EXAM_CATALOG.map((e) => e.kind))).toEqual(new Set(["ecg", "rx", "ecografia", "tc"]));
  });
});
