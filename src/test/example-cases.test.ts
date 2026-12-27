import { describe, expect, it } from "vitest";
import { parseExampleCase } from "@/lib/example-cases";
import { emptyCase } from "@/lib/simulation";

const baseRow = {
  id: "esempio-1",
  title: "Caso di prova",
  setting: "pronto-soccorso",
  attribution: "Autore · CC BY-SA",
  source_file: "caso.pdf",
  case_data: { ...emptyCase(), title: "Caso di prova", presentation: "Presentazione" },
};

describe("casi di esempio pubblici", () => {
  it("conserva contenuto, fonte e scenario", () => {
    expect(parseExampleCase(baseRow)).toMatchObject({
      id: "esempio-1",
      title: "Caso di prova",
      setting: "pronto-soccorso",
      attribution: "Autore · CC BY-SA",
      sourceFile: "caso.pdf",
      caseData: { presentation: "Presentazione" },
    });
  });

  it("scarta una riga con contenuto non valido", () => {
    expect(
      parseExampleCase({
        ...baseRow,
        case_data: { ...emptyCase(), patientAge: "non valido" },
      }),
    ).toBeNull();
  });
});
