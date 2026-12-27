import { describe, expect, it } from "vitest";
import { classifyVital } from "../lib/simulation";

describe("classifyVital", () => {
  it("classifica la frequenza cardiaca", () => {
    expect(classifyVital("heartRate", 38)).toBe("critical");
    expect(classifyVital("heartRate", 45)).toBe("warning");
    expect(classifyVital("heartRate", 75)).toBe("normal");
    expect(classifyVital("heartRate", 120)).toBe("warning");
    expect(classifyVital("heartRate", 160)).toBe("critical");
  });

  it("classifica la pressione sistolica", () => {
    expect(classifyVital("systolic", 70)).toBe("critical");
    expect(classifyVital("systolic", 85)).toBe("warning");
    expect(classifyVital("systolic", 120)).toBe("normal");
    expect(classifyVital("systolic", 200)).toBe("warning");
    expect(classifyVital("systolic", 230)).toBe("critical");
  });

  it("classifica la saturazione", () => {
    expect(classifyVital("spo2", 85)).toBe("critical");
    expect(classifyVital("spo2", 90)).toBe("warning");
    expect(classifyVital("spo2", 97)).toBe("normal");
  });

  it("classifica la frequenza respiratoria", () => {
    expect(classifyVital("respiratoryRate", 5)).toBe("critical");
    expect(classifyVital("respiratoryRate", 10)).toBe("warning");
    expect(classifyVital("respiratoryRate", 16)).toBe("normal");
    expect(classifyVital("respiratoryRate", 30)).toBe("warning");
    expect(classifyVital("respiratoryRate", 40)).toBe("critical");
  });

  it("classifica la CO₂ teleespiratoria", () => {
    expect(classifyVital("etco2", 15)).toBe("critical");
    expect(classifyVital("etco2", 30)).toBe("warning");
    expect(classifyVital("etco2", 40)).toBe("normal");
    expect(classifyVital("etco2", 50)).toBe("warning");
    expect(classifyVital("etco2", 65)).toBe("critical");
  });

  it("classifica il Glasgow Coma Scale", () => {
    expect(classifyVital("gcs", 7)).toBe("critical");
    expect(classifyVital("gcs", 12)).toBe("warning");
    expect(classifyVital("gcs", 15)).toBe("normal");
  });

  it("classifica la temperatura", () => {
    expect(classifyVital("temperature", 33)).toBe("critical");
    expect(classifyVital("temperature", 35)).toBe("warning");
    expect(classifyVital("temperature", 36.8)).toBe("normal");
    expect(classifyVital("temperature", 38.5)).toBe("warning");
    expect(classifyVital("temperature", 41)).toBe("critical");
  });
});
