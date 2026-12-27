import { describe, expect, it } from "vitest";
import { formatPatientSex, patientSexSchema } from "../lib/simulation";

describe("sesso del paziente", () => {
  it("usa Maschio o Femmina nei nuovi casi", () => {
    expect(patientSexSchema.parse("Maschio")).toBe("Maschio");
    expect(patientSexSchema.parse("Femmina")).toBe("Femmina");
    expect(patientSexSchema.safeParse("Femminile").success).toBe(false);
  });

  it("converte la dicitura dei casi già aperti", () => {
    expect(formatPatientSex("Maschile")).toBe("Maschio");
    expect(formatPatientSex("Femminile")).toBe("Femmina");
    expect(formatPatientSex("F")).toBe("Femmina");
  });
});
