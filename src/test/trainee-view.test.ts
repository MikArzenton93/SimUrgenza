import { describe, expect, it } from "vitest";
import type { ClinicalCase, Vitals } from "../lib/simulation";
import { describeSource, extractLitflImages, pocusSearchResults, pocusSearchTerm } from "../lib/media-sources";
import { LIBRARY_SOUND_ITEMS, SOUND_LIBRARY } from "../lib/sound-library";
import {
  buildTraineeView,
  orderResults,
  revealKey,
  traineeViewSchema,
  type SessionState,
} from "../lib/trainee-view";

const vitals: Vitals = {
  heartRate: 118,
  systolic: 85,
  diastolic: 50,
  spo2: 91,
  respiratoryRate: 28,
  etco2: 32,
  temperature: 38.9,
  gcs: 14,
  rhythm: "Tachicardia sinusale",
};

const caseData: ClinicalCase = {
  title: "Shock settico a partenza urinaria",
  patientName: "Maria Rossi",
  patientAge: 72,
  patientSex: "Femmina",
  patientHistory: "Diabete tipo 2, ipertensione.",
  presentation: "Paziente confusa, febbrile, ipotesa.",
  physicalExam: {
    x: "Nessuna emorragia esterna",
    a: "Vie aeree pervie",
    b: "Tachipnea, crepitii basali",
    c: "Cute marezzata, refill 4 secondi",
    d: "Confusa, pupille isocoriche",
    e: "Dolorabilità al fianco destro",
  },
  checklist: ["Emocolture", "Antibiotico entro un'ora", "Lattati", "Fluidi", "Catetere vescicale"],
  quickOptions: ["Emocolture", "Ceftriaxone 2 g ev", "Noradrenalina", "Furosemide", "Paracetamolo", "TC addome"],
  examMedia: [],
  bloodGasResults: [],
  laboratoryResults: [
    "Lattati 4,8 mmol/L",
    "Emocromo: leucociti 14.000/µL",
    "pH 7,29",
    "Creatinina 1,4 mg/dL",
  ],
  vitals,
  resources: ["Emogas"],
  imagingSuggestions: [],
  objectives: ["Riconoscere la sepsi"],
  idealCourse: ["Antibiotico entro un'ora"],
  criticalActions: ["Emocolture prima dell'antibiotico"],
};

function state(patch: Partial<SessionState> = {}): SessionState {
  return {
    caseData,
    vitals,
    totalMinutes: 5,
    events: [
      { id: 1, type: "inizio", narrative: caseData.presentation },
      {
        id: 2,
        type: "azione",
        action: "Emogas e lattati",
        narrative: "La paziente resta ipotesa.",
        findings: ["Lattati 4,8 mmol/L", "pH 7,29"],
        condition: "peggioramento",
        minutesElapsed: 5,
        instructorNote: "Manca l'antibiotico precoce.",
      },
    ],
    revealed: [],
    visibleVitals: [],
    media: [
      {
        id: "m1",
        kind: "ecg",
        title: "ECG all'ingresso",
        imageUrl: "https://litfl.com/wp-content/uploads/ecg.jpg",
        sourceUrl: "https://litfl.com/sinus-tachycardia-ecg-library/",
      },
    ],
    spotlightId: "m1",
    sounds: [{ id: "s1", title: "Respiro", url: "https://example.com/respiro.mp3" }],
    playing: null,
    monitorBeep: true,
    debrief: null,
    debriefShared: false,
    ...patch,
  };
}

describe("ciò che vedono i simulanti", () => {
  it("ordina l'emogas con pH, pO2 e pCO2 per primi", () => {
    const texts = ["Lattati 3 mmol/L", "PaCO₂ 48 mmHg", "HCO₃ 22 mmol/L", "pO2 62 mmHg", "pH 7,28"];
    const items = texts.map((text, index) => ({ key: `gas:${index}`, kind: "emogas" as const, text }));
    expect(orderResults(items, "emogas").map((item) => item.text)).toEqual([
      "pH 7,28", "pO2 62 mmHg", "PaCO₂ 48 mmHg", "HCO₃ 22 mmol/L", "Lattati 3 mmol/L",
    ]);
    expect(items.map((item) => item.text)).toEqual(texts);
  });

  it("ordina laboratorio: emocromo, renale, ionemia, epatica, coagulazione, accessori", () => {
    const texts = ["Troponina 38 ng/L", "Coagulazione: INR 1", "Funzione epatica: AST 20 U/L", "Potassio 4 mmol/L", "Creatinina 1 mg/dL", "Emocromo: Hb 12 g/dL"];
    const items = texts.map((text, index) => ({ key: `lab:${index}`, kind: "laboratorio" as const, text }));
    expect(orderResults(items, "laboratorio").map((item) => item.text)).toEqual([...texts].reverse());
  });

  it("non mostra nulla finché il docente non rivela", () => {
    const view = buildTraineeView(state());
    expect(view.feed).toEqual([]);
    expect(view.vitals).toEqual({});
    expect(view.media).toEqual([]);
    expect(view.spotlightId).toBeNull();
    expect(view.monitorBeep).toBe(false);
    expect(view.debrief).toBeNull();
  });

  it("mostra solo gli elementi rivelati, nell'ordine in cui sono stati rivelati", () => {
    const view = buildTraineeView(
      state({ revealed: [revealKey.finding(2, 1), revealKey.presentation] }),
    );
    expect(view.feed.map((f) => f.text)).toEqual(["pH 7,29", caseData.presentation]);
  });

  it("non include mai i contenuti riservati al docente", () => {
    const everything = [
      revealKey.presentation,
      revealKey.history,
      revealKey.narrative(2),
      revealKey.finding(2, 0),
      revealKey.finding(2, 1),
      revealKey.media("m1"),
    ];
    const json = JSON.stringify(
      buildTraineeView(state({ revealed: everything, visibleVitals: ["heartRate"] })),
    );
    expect(json).not.toContain(caseData.title);
    expect(json).not.toContain("Manca l'antibiotico precoce");
    expect(json).not.toContain("Emocolture prima dell'antibiotico");
    expect(json).not.toContain("Riconoscere la sepsi");
  });

  it("mostra i risultati di laboratorio solo quando il docente li rivela", () => {
    expect(buildTraineeView(state()).feed).toEqual([]);
    const view = buildTraineeView(state({ revealed: [revealKey.lab(1)] }));
    expect(view.feed).toEqual([
      { key: "lab:1", kind: "laboratorio", text: "Emocromo: leucociti 14.000/µL" },
    ]);
  });

  it("mostra i risultati dell'emogas solo quando il docente li rivela", () => {
    const result = "pH 7,28; PaO₂ 62 mmHg; PaCO₂ 48 mmHg";
    const withGas = { ...caseData, bloodGasResults: [result] };
    expect(buildTraineeView(state({ caseData: withGas })).feed).toEqual([]);
    const view = buildTraineeView(
      state({ caseData: withGas, revealed: [revealKey.bloodGas(0)] }),
    );
    expect(view.feed).toEqual([{ key: "gas:0", kind: "emogas", text: result }]);
  });

  it("mostra solo i parametri vitali resi visibili", () => {
    const view = buildTraineeView(state({ visibleVitals: ["pressure", "spo2"] }));
    expect(view.vitals).toEqual({ systolic: 85, diastolic: 50, spo2: 91 });
  });

  it("tiene il ritmo solo nel pannello docente ma pubblica le curve", () => {
    const view = buildTraineeView(state({ visibleVitals: ["heartRate", "spo2"] }));
    expect(view.vitals).toEqual({ heartRate: 118, spo2: 91 });
    expect(view.waves.ecg).not.toBeNull();
    expect(view.waves.pleth).not.toBeNull();
    expect(JSON.stringify(view)).not.toContain(vitals.rhythm);
    expect(traineeViewSchema.safeParse(view).success).toBe(true);
  });

  it("mostra FR ed etCO₂ solo quando il docente li rende visibili", () => {
    expect(buildTraineeView(state()).vitals).toEqual({});
    const view = buildTraineeView(state({ visibleVitals: ["respiratoryRate", "etco2"] }));
    expect(view.vitals).toEqual({ respiratoryRate: 28, etco2: 32 });
    expect(traineeViewSchema.safeParse(view).success).toBe(true);
  });

  it("mostra il debriefing solo quando il docente lo condivide", () => {
    const debrief = {
      score: 6,
      summary: "Discreto",
      strengths: [],
      improvements: [],
      missedCriticalActions: [],
      teachingPoints: [],
      references: [],
    };
    expect(buildTraineeView(state({ debrief })).debrief).toBeNull();
    expect(buildTraineeView(state({ debrief, debriefShared: true })).debrief?.title).toBe(
      caseData.title,
    );
  });
});

describe("raccolta di suoni", () => {
  it("ogni suono dichiara autore, licenza e pagina di origine", () => {
    for (const sound of SOUND_LIBRARY) {
      expect(sound.author, sound.id).not.toBe("");
      expect(sound.licence, sound.id).toMatch(/^CC/);
      expect(sound.sourceUrl, sound.id).toMatch(
        /^https:\/\/(commons\.wikimedia\.org|freesound\.org)\//,
      );
    }
  });

  it("non rivela ai simulanti il nome del reperto, ma mostra i crediti", () => {
    const view = buildTraineeView(
      state({
        sounds: LIBRARY_SOUND_ITEMS,
        playing: { soundId: "lib:crepitii-polmonite", loop: true, nonce: 1 },
      }),
    );
    expect(view.sound?.title).toBe("Auscultazione");
    expect(JSON.stringify(view)).not.toContain("Rantoli");
    expect(view.sound?.credit).toBe("James Heilman, MD · Wikimedia Commons · CC BY-SA 3.0");
    expect(traineeViewSchema.safeParse(view).success).toBe(true);
  });

  it("accetta solo suoni https o della raccolta del sito", () => {
    const view = buildTraineeView(
      state({ playing: { soundId: "s1", loop: false, nonce: 1 } }),
    );
    expect(traineeViewSchema.safeParse(view).success).toBe(true);
    const tampered = { ...view, sound: { ...view.sound, url: "javascript:alert(1)" } };
    expect(traineeViewSchema.safeParse(tampered).success).toBe(false);
  });
});

describe("fonti delle immagini", () => {
  it("usa The POCUS Atlas con fonte originale e clip reali, scartando domini esterni", () => {
    const imageUrl = "https://images.squarespace-cdn.com/content/v1/example/effusion.gif/";
    const results = pocusSearchResults({ items: [
      { title: "Effusion", itemUrl: "/pericardial-disease/effusion", imageUrl },
      { title: "Esterno", itemUrl: "https://example.com/case", imageUrl },
      { title: "Senza immagine", itemUrl: "/case" },
    ] });
    expect(results).toHaveLength(1);
    expect(results[0]?.sourceUrl).toBe("https://www.thepocusatlas.com/pericardial-disease/effusion");
    expect(results[0]?.imageUrl).toBe(imageUrl);
    expect(describeSource(results[0]?.sourceUrl ?? "")?.name).toBe("The POCUS Atlas");
    expect(pocusSearchTerm("versamento pericardico")).toBe("pericardial effusion");
  });

  it("riconosce LITFL e Radiopaedia con la loro licenza", () => {
    expect(describeSource("https://litfl.com/inferior-stemi-ecg-library/")).toEqual({
      name: "Life in the Fast Lane (LITFL)",
      licence: "CC BY-NC-SA 4.0",
    });
    expect(describeSource("https://radiopaedia.org/cases/tension-pneumothorax-2")).toEqual({
      name: "Radiopaedia.org",
      licence: "CC BY-NC-SA 3.0",
    });
  });

  it("rifiuta un'immagine senza pagina di origine verificabile", () => {
    expect(describeSource("")).toBeNull();
    expect(describeSource("ecg del mio archivio")).toBeNull();
    expect(describeSource("http://litfl.com/pagina")).toBeNull();
  });

  it("non scambia un dominio simile per la fonte originale", () => {
    expect(describeSource("https://litfl.com.esempio.it/ecg")?.licence).toBeNull();
  });
});

describe("immagini trovate in una pagina LITFL", () => {
  it("sceglie la versione più grande presente e scarta loghi e icone", () => {
    const html = `
      <img src="https://litfl.com/wp-content/uploads/2026/11/cropped-site-icon-32x32.png">
      <img src="https://litfl.com/wp-content/uploads/2018/08/ECG-A-340x120.jpg">
      <img src="https://litfl.com/wp-content/uploads/2018/08/ECG-A-1024x385.jpg">
      <a href="https://litfl.com/wp-content/uploads/2018/08/ECG-B.jpg">
      <img src="https://litfl.com/wp-content/uploads/2018/08/ECG-B-768x272.jpg">`;
    expect(extractLitflImages(html)).toEqual([
      "https://litfl.com/wp-content/uploads/2018/08/ECG-A-1024x385.jpg",
      "https://litfl.com/wp-content/uploads/2018/08/ECG-B.jpg",
    ]);
  });
});
