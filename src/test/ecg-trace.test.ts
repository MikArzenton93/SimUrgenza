import { describe, expect, it } from "vitest";
import { buildEcgTrace, ecgAmplitude, ecgBeatTimes, ecgProfile } from "../lib/ecg-trace";

describe("ECG del caso", () => {
  it("non disegna un ritmo normale quando ritmo o FC sono nascosti", () => {
    expect(buildEcgTrace(undefined, 80)).toBeNull();
    expect(buildEcgTrace("Sinusale", undefined)).toBeNull();
    expect(buildEcgTrace("Sinusale", 0)).toBeNull();
    expect(buildEcgTrace("Blocco AV completo", 35)).toBeNull();
  });
  it("la FC modifica il numero di battiti in sei secondi", () => {
    const profile = ecgProfile("Ritmo sinusale")!;
    expect(ecgBeatTimes(profile, 60)).toHaveLength(6);
    expect(ecgBeatTimes(profile, 120)).toHaveLength(12);
    expect(buildEcgTrace("Sinusale", 60)).not.toEqual(buildEcgTrace("Sinusale", 120));
  });
  it("la fibrillazione atriale ha RR irregolari e non ha onde P", () => {
    const af = ecgProfile("Fibrillazione atriale")!;
    const sinus = ecgProfile("Sinusale")!;
    const beats = ecgBeatTimes(af, 100);
    expect(beats[1]! - beats[0]!).not.toBeCloseTo(beats[2]! - beats[1]!);
    expect(ecgAmplitude(af, [0.4], 0.24)).toBeLessThan(0.06);
    expect(ecgAmplitude(sinus, [0.4], 0.24)).toBeGreaterThan(0.1);
  });
  it("TV a QRS larghi e flutter hanno morfologie distinte", () => {
    expect(ecgProfile("Tachicardia ventricolare monomorfa")?.wide).toBe(true);
    const vt = ecgProfile("TV")!;
    const sinus = ecgProfile("Sinusale")!;
    expect(ecgAmplitude(vt, [0.4], 0.42)).toBeGreaterThan(ecgAmplitude(sinus, [0.4], 0.42));
    expect(buildEcgTrace("Flutter atriale", 150)).not.toEqual(buildEcgTrace("Tachicardia sopraventricolare", 150));
  });
  it("asistolia piatta e FV caotica anche con FC zero", () => {
    const flat = buildEcgTrace("Asistolia", 0)!;
    expect(flat).toContain("L300.0 35.00");
    expect(new Set(flat.split(/ [ML]/).map((point) => point.split(" ")[1])).size).toBe(1);
    expect(buildEcgTrace("Fibrillazione ventricolare", 0)).not.toBeNull();
    expect(buildEcgTrace("Fibrillazione ventricolare", 0)).not.toEqual(flat);
  });
  it("ST/T cambiano solo quando descritti, senza inventarli dalla diagnosi", () => {
    expect(ecgProfile("Sinusale, STEMI")?.st).toBe(0);
    expect(ecgProfile("Sinusale, senza sopraslivellamento ST")?.st).toBe(0);
    expect(ecgProfile("Sinusale, assenza di sopraslivellamento o sottoslivellamento ST")?.st).toBe(0);
    expect(ecgProfile("Sinusale, senza fibrillazione atriale")?.rhythm).toBe("sinus");
    expect(ecgProfile("Sinusale, sopraslivellamento ST")?.st).toBeGreaterThan(0);
    expect(ecgProfile("Sinusale, sottoslivellamento ST")?.st).toBeLessThan(0);
    expect(ecgProfile("Sinusale, onde T invertite")?.invertedT).toBe(true);
  });
});