/** Regole sulle fonti delle immagini cliniche mostrate ai simulanti. */

export interface MediaSource {
  name: string;
  /** Licenza dichiarata dalla fonte; null quando la fonte non è tra quelle note. */
  licence: string | null;
}

export interface LiveImageResult {
  /** Titolo/descrizione della fonte, riservato al docente. */
  title: string;
  imageUrl: string;
  sourceUrl: string;
  credit?: string;
}

function parseHttps(value: string): URL | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

function hostMatches(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`);
}

export function isHttpsUrl(value: string): boolean {
  return parseHttps(value) !== null;
}

export function isLitflUrl(value: string): boolean {
  const url = parseHttps(value);
  return url !== null && hostMatches(url.hostname, "litfl.com");
}

/** Ogni immagine deve avere una pagina di origine verificabile: senza link https non c'è fonte. */
export function describeSource(sourceUrl: string): MediaSource | null {
  const url = parseHttps(sourceUrl);
  if (!url) return null;
  if (hostMatches(url.hostname, "litfl.com")) {
    return { name: "Life in the Fast Lane (LITFL)", licence: "CC BY-NC-SA 4.0" };
  }
  if (hostMatches(url.hostname, "radiopaedia.org")) {
    return { name: "Radiopaedia.org", licence: "CC BY-NC-SA 3.0" };
  }
  if (hostMatches(url.hostname, "wikimedia.org")) {
    // La licenza varia per ogni file: è indicata nei crediti dell'immagine.
    return { name: "Wikimedia Commons", licence: null };
  }
  return { name: url.hostname.replace(/^www\./, ""), licence: null };
}

export function litflSearchUrl(term: string): string {
  return `https://litfl.com/?s=${encodeURIComponent(term)}`;
}

export function radiopaediaSearchUrl(term: string): string {
  return `https://radiopaedia.org/search?q=${encodeURIComponent(term)}&scope=cases`;
}

/** Estrae dalle pagine LITFL le immagini cliniche: per ognuna la versione più grande realmente presente nella pagina. */
export function extractLitflImages(html: string): string[] {
  const found =
    html.match(/https:\/\/litfl\.com\/wp-content\/uploads\/[^"'\s)<>]+?\.(?:png|jpe?g|gif|webp)/gi) ?? [];
  const best = new Map<string, { url: string; area: number }>();
  for (const url of found) {
    if (/site-icon|logo|LITFL-pb|\/cropped-|avatar/i.test(url)) continue;
    const size = url.match(/-(\d+)x(\d+)(\.[a-z]+)$/i);
    const base = size ? url.replace(/-\d+x\d+(\.[a-z]+)$/i, "$1") : url;
    // Senza suffisso di dimensione è l'originale: vince su ogni miniatura.
    const area = size ? Number(size[1]) * Number(size[2]) : Number.POSITIVE_INFINITY;
    const current = best.get(base);
    if (!current || area > current.area) best.set(base, { url, area });
  }
  return Array.from(best.values(), (entry) => entry.url).slice(0, 30);
}
