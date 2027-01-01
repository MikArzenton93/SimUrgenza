import { pocusSearchTerm } from "./media-sources";
import type { LiveImageResult } from "./media-sources";

export const IMAGE_SEARCH_KINDS = ["ecg", "rx", "tc", "ecografia"] as const;
export type ImageSearchKind = typeof IMAGE_SEARCH_KINDS[number];
export const NEUTRAL_IMAGE_TITLE: Record<ImageSearchKind, string> = {
  ecg: "ECG a 12 derivazioni", rx: "Radiografia", tc: "Tomografia computerizzata", ecografia: "Immagine ecografica",
};
export interface ClinicalImageResult extends LiveImageResult { kind: ImageSearchKind }
export const LITFL_DIAGNOSIS_URL = "https://litfl.com/ecg-library/diagnosis/";

const TRANSLATIONS: Record<string, string> = {
  "fibrillazione atriale": "atrial fibrillation", "flutter atriale": "atrial flutter",
  "fibrillazione ventricolare": "ventricular fibrillation", "tachicardia ventricolare": "ventricular tachycardia",
  "tachicardia sinusale": "sinus tachycardia", "bradicardia sinusale": "sinus bradycardia",
  "ritmo sinusale": "sinus rhythm", "ecg normale": "sinus rhythm", "pericardite": "pericarditis",
  "infarto anteriore": "anterior stemi", "infarto inferiore": "inferior stemi", "infarto": "stemi",
  "blocco di branca sinistra": "left bundle branch block", "blocco di branca destra": "right bundle branch block",
  "iperkaliemia": "hyperkalaemia", "ipokaliemia": "hypokalaemia", "ipotermia": "hypothermia",
  "embolia polmonare": "pulmonary embolism", "polmonite": "pneumonia", "emorragia cerebrale": "intracranial haemorrhage",
  "frattura": "fracture", "dissezione aortica": "aortic dissection",
};
export function imageSearchTerm(query: string): string {
  const clean = query.trim().toLowerCase();
  return TRANSLATIONS[clean] ?? pocusSearchTerm(query);
}
function plainText(text: string): string {
  return text.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#8211;|&ndash;/g, "-")
    .replace(/&#\d+;|&[a-z]+;/gi, " ").replace(/\s+/g, " ").trim();
}
export function litflDiagnosisMatches(html: string, query: string): { title: string; sourceUrl: string }[] {
  const terms = imageSearchTerm(query).toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const found = new Map<string, { title: string; sourceUrl: string }>();
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = match[1];
    if (!href) continue;
    try {
      const url = new URL(href, LITFL_DIAGNOSIS_URL);
      if (url.protocol !== "https:" || url.hostname !== "litfl.com" || url.username || url.password) continue;
      if (!/^\/[a-z0-9-]+-ecg-library\/$/.test(url.pathname)) continue;
      const title = plainText(match[2] ?? "").slice(0, 300);
      const searchable = `${title} ${url.pathname.replace(/-/g, " ")}`.toLowerCase();
      if (!title || !terms.every((term) => searchable.includes(term))) continue;
      found.set(url.href, { title, sourceUrl: url.href });
    } catch { /* Non accettare indirizzi arbitrari provenienti dalla pagina. */ }
  }
  return [...found.values()].slice(0, 4);
}
export function radiopaediaImageSearchUrl(query: string, kind: "rx" | "tc"): string {
  const url = new URL("https://radiopaedia.org/search");
  url.searchParams.set("q", `${imageSearchTerm(query)} ${kind === "rx" ? "x-ray" : "CT"}`);
  url.searchParams.set("scope", "cases");
  return url.href;
}
export function isRadiopaediaCaseUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && ["radiopaedia.org", "www.radiopaedia.org"].includes(url.hostname)
      && !url.username && !url.password && /^\/cases\/[a-z0-9-]+\/?$/i.test(url.pathname);
  } catch { return false; }
}
export function isRadiopaediaImageUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password
      && ["prod-images-static.radiopaedia.org", "images.radiopaedia.org"].includes(url.hostname)
      && /\.(png|jpe?g|gif|webp)$/i.test(url.pathname);
  } catch { return false; }
}
