import { describe, it, expect, vi, afterEach } from "vitest";
import { litflDiagnosisMatches, radiopaediaImageSearchUrl, isRadiopaediaCaseUrl, isRadiopaediaImageUrl, NEUTRAL_IMAGE_TITLE } from "../lib/clinical-image-search";
vi.mock("../lib/session.server", () => ({ searchPocusUltrasound: vi.fn() }));
import { searchPocusUltrasound } from "../lib/session.server";
import { searchClinicalImages } from "../lib/clinical-image-search.server";
afterEach(() => vi.unstubAllGlobals());
const index = `<a href="https://litfl.com/pericarditis-ecg-library/">Pericarditis</a><a href="https://litfl.com/pericarditis-ecg-library/">Pericarditis</a><a href="https://evil.example/pericarditis-ecg-library/">Pericarditis</a>`;
describe("Ricerca unica", () => {
  it("cerca la diagnosi italiana nell'indice LITFL, deduplica e rifiuta altri host", () => {
    expect(litflDiagnosisMatches(index, "pericardite")).toEqual([{ title: "Pericarditis", sourceUrl: "https://litfl.com/pericarditis-ecg-library/" }]);
    expect(litflDiagnosisMatches(index, "   ")).toEqual([]);
  });
  it("RX e TC cercano casi Radiopaedia con modalità e termine tradotto", () => {
    const rx = new URL(radiopaediaImageSearchUrl("pneumotorace", "rx"));
    expect(rx.hostname).toBe("radiopaedia.org");
    expect(rx.searchParams.get("q")).toBe("pneumothorax x-ray");
    expect(rx.searchParams.get("scope")).toBe("cases");
    expect(new URL(radiopaediaImageSearchUrl("polmonite", "tc")).searchParams.get("q")).toBe("pneumonia CT");
  });
  it("inserimento Radiopaedia accetta solo caso e immagine della fonte", () => {
    expect(isRadiopaediaCaseUrl("https://radiopaedia.org/cases/pneumothorax-1")).toBe(true);
    expect(isRadiopaediaImageUrl("https://prod-images-static.radiopaedia.org/images/1/abc.jpg")).toBe(true);
    for (const url of ["javascript:alert(1)", "https://radiopaedia.org.evil.com/cases/test", "https://evil.com/test.jpg", "https://radiopaedia.org@evil.com/cases/test"]) {
      expect(isRadiopaediaCaseUrl(url)).toBe(false); expect(isRadiopaediaImageUrl(url)).toBe(false);
    }
  });
  it("titoli simulanti restano neutri per tutte le fonti", () => {
    expect(NEUTRAL_IMAGE_TITLE).toEqual({ ecg: "ECG a 12 derivazioni", rx: "Radiografia", tc: "Tomografia computerizzata", ecografia: "Immagine ecografica" });
  });
  it("ECG cerca prima nell'indice richiesto, poi restituisce immagini realmente presenti", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(index)).mockResolvedValueOnce(new Response('<img src="https://litfl.com/wp-content/uploads/2020/01/ecg.jpg">'));
    vi.stubGlobal("fetch", fetcher);
    const result = await searchClinicalImages("pericardite", "ecg");
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://litfl.com/ecg-library/diagnosis/");
    expect(result.results[0]).toMatchObject({ kind: "ecg", title: "Pericarditis", imageUrl: "https://litfl.com/wp-content/uploads/2020/01/ecg.jpg" });
  });
  it("POCUS usa il percorso originale senza sostituirne i risultati", async () => {
    vi.mocked(searchPocusUltrasound).mockResolvedValueOnce({ ok: true, results: [{ title: "Effusion", imageUrl: "https://images.squarespace-cdn.com/test.gif", sourceUrl: "https://www.thepocusatlas.com/test" }] });
    expect((await searchClinicalImages("versamento pericardico", "ecografia")).results[0]?.kind).toBe("ecografia");
    expect(searchPocusUltrasound).toHaveBeenCalledWith("versamento pericardico");
  });
  it("fonte non disponibile dà un messaggio recuperabile, non un blocco", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response("", { status: 403 })));
    expect(await searchClinicalImages("pericardite", "ecg")).toMatchObject({ results: [], error: expect.stringContaining("LITFL non è disponibile") });
  });
});
