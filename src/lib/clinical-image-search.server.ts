import { extractLitflImages } from "./media-sources";
import { searchPocusUltrasound } from "./session.server";
import { LITFL_DIAGNOSIS_URL, litflDiagnosisMatches, type ClinicalImageResult } from "./clinical-image-search";

export type ImageSearchResponse = { results: ClinicalImageResult[]; error?: string };
async function readLitfl(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "User-Agent": "SimUrgenza/1.0 (educational simulator)", Accept: "text/html" },
    redirect: "error", signal: AbortSignal.timeout(12_000),
  });
  if (!response.ok) throw new Error("LITFL unavailable");
  // Bound the body while reading, not after buffering an arbitrary provider response.
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing body");
  const decoder = new TextDecoder();
  let html = "", bytes = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1_500_000) throw new Error("Page too large");
      html += decoder.decode(value, { stream: true });
    }
    return html + decoder.decode();
  } finally { await reader.cancel(); }
}
export async function searchClinicalImages(query: string, kind: "ecg" | "ecografia"): Promise<ImageSearchResponse> {
  if (kind === "ecografia") {
    const result = await searchPocusUltrasound(query);
    return result.ok ? { results: result.results.map((item) => ({ ...item, kind })) } : { results: [], error: result.error };
  }
  try {
    const matches = litflDiagnosisMatches(await readLitfl(LITFL_DIAGNOSIS_URL), query);
    const results: ClinicalImageResult[] = [];
    let failed = false;
    // At most four pages, sequentially: no bulk crawl or persistent index.
    for (const match of matches) {
      try {
        const images = extractLitflImages(await readLitfl(match.sourceUrl)).slice(0, 3);
        for (const imageUrl of images) results.push({ ...match, imageUrl, kind: "ecg", credit: "LITFL · CC BY-NC-SA 4.0 · autore nella pagina di origine" });
      } catch { failed = true; }
    }
    return { results, ...(failed ? { error: "Alcune pagine LITFL non sono disponibili. Puoi aprire l'indice diagnosi." } : {}) };
  } catch {
    return { results: [], error: "LITFL non è disponibile adesso. Apri l'indice diagnosi o riprova." };
  }
}
