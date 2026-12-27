import { describe, expect, it } from "vitest";
import { advanceInputSchema, emptyCase, parseStoredCase } from "@/lib/simulation";

describe("casi manuali e salvati", () => {
  const manual = { ...emptyCase(), title: "Politrauma", presentation: "Uomo sbalzato dalla moto." };

  it("un caso manuale senza liste può evolvere come uno generato", () => {
    const parsed = advanceInputSchema.safeParse({
      setting: "territorio",
      clinicalCase: manual,
      vitals: manual.vitals,
      history: [],
      action: "Controllo emorragia",
      totalMinutes: 0,
    });
    expect(parsed.success).toBe(true);
  });

  it("un caso salvato torna identico", () => {
    expect(parseStoredCase(JSON.parse(JSON.stringify(manual)))).toEqual(manual);
  });

  it("scarta contenuti che non sono un caso e immagini fuori raccolta", () => {
    expect(parseStoredCase({ title: "x" })).toBeNull();
    expect(parseStoredCase({ ...manual, examMedia: ["inventata"] })?.examMedia).toEqual([]);
  });
});
