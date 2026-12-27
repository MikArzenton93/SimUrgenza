import { describe, expect, it } from "vitest";
import { emptyCase } from "@/lib/simulation";
import { canPrepareNormalExam, NORMAL_GAS, NORMAL_LAB, prepareNormalExam } from "@/lib/normal-exams";
import { catalogMediaItem } from "@/lib/exam-ready";

const adult = { ...emptyCase(), patientAge: 40, laboratoryResults: [], bloodGasResults: [] };

describe("modelli nella norma", () => {
  it("prepara laboratorio completo senza modificare l’emogas", () => {
    const result = prepareNormalExam(adult, [], "laboratorio");
    expect(result.caseData.laboratoryResults).toEqual(NORMAL_LAB);
    expect(result.caseData.bloodGasResults).toEqual([]);
    expect(NORMAL_LAB).toContain("AST 22 U/L");
    expect(NORMAL_LAB).toContain("INR 1,0");
  });
  it("prepara emogas con pH, PaO₂ e PaCO₂ per primi", () => {
    expect(prepareNormalExam(adult, [], "emogas").caseData.bloodGasResults).toEqual(NORMAL_GAS);
    expect(NORMAL_GAS.slice(0, 3)).toEqual(["pH 7,40", "PaO₂ 95 mmHg", "PaCO₂ 40 mmHg"]);
  });
  it("non sostituisce valori già presenti, anche patologici", () => {
    const abnormal = { ...adult, laboratoryResults: ["Potassio 7 mmol/L"], bloodGasResults: ["pH 7,10"] };
    expect(prepareNormalExam(abnormal, [], "laboratorio").caseData).toBe(abnormal);
    expect(prepareNormalExam(abnormal, [], "emogas").caseData).toBe(abnormal);
  });
  it("non applica modelli numerici adulti ai bambini", () => {
    expect(canPrepareNormalExam({ ...adult, patientAge: 1.5 }, [], "laboratorio")).toBe(false);
    expect(prepareNormalExam({ ...adult, patientAge: 10 }, [], "emogas").caseData.bloodGasResults).toEqual([]);
  });
  it.each(["rx", "ecografia"] as const)("prepara %s con immagine reale e fonte senza duplicati", (kind) => {
    const result = prepareNormalExam(adult, [], kind);
    expect(result.media).toHaveLength(1);
    expect(result.media[0]).toMatchObject({ kind, imageUrl: expect.any(String), sourceUrl: expect.stringContaining("commons.wikimedia.org") });
    expect(prepareNormalExam(adult, result.media, kind).media).toBe(result.media);
  });
  it("non aggiunge RX normale quando è presente una RX patologica", () => {
    const item = catalogMediaItem("rx-pneumotorace");
    if (!item) throw new Error("Immagine di prova mancante");
    const media = [item];
    expect(prepareNormalExam(adult, media, "rx").media).toBe(media);
  });
});