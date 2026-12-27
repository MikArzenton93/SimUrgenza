import { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { extractLitflImages, type LiveImageResult } from "./media-sources";
import { traineeViewSchema, type TraineeView } from "./trainee-view";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const AUDIO_BUCKET = "sim-audio";
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let code = "";
  for (const byte of bytes) code += CODE_ALPHABET[byte % CODE_ALPHABET.length] ?? "A";
  return code;
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function removeExpiredSessions(): Promise<void> {
  const cutoff = new Date(Date.now() - SESSION_TTL_MS).toISOString();
  const { data: expired } = await supabaseAdmin
    .from("sim_sessions")
    .select("code")
    .lt("updated_at", cutoff)
    .limit(20);
  for (const row of expired ?? []) {
    const { data: files } = await supabaseAdmin.storage.from(AUDIO_BUCKET).list(row.code);
    if (files && files.length > 0) {
      await supabaseAdmin.storage
        .from(AUDIO_BUCKET)
        .remove(files.map((f) => `${row.code}/${f.name}`));
    }
    await supabaseAdmin.from("sim_sessions").delete().eq("code", row.code);
  }
}

export async function createSession(): Promise<{ code: string; hostToken: string }> {
  await removeExpiredSessions().catch((err) => console.error("pulizia sessioni", err));
  const hostToken = randomToken();
  const hash = await sha256(hostToken);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    const { error } = await supabaseAdmin
      .from("sim_sessions")
      .insert({ code, host_token_hash: hash });
    if (!error) return { code, hostToken };
    if (error.code !== "23505") {
      console.error("creazione sessione", error);
      break;
    }
  }
  throw new Error("Impossibile creare la sessione");
}

/** Solo chi possiede la chiave segreta creata con la sessione può modificarla. */
async function isHost(code: string, hostToken: string): Promise<boolean> {
  const hash = await sha256(hostToken);
  const { data } = await supabaseAdmin
    .from("sim_sessions")
    .select("code")
    .eq("code", code)
    .eq("host_token_hash", hash)
    .maybeSingle();
  return data !== null;
}

export async function publishView(
  code: string,
  hostToken: string,
  view: TraineeView | null,
): Promise<{ ok: boolean }> {
  const hash = await sha256(hostToken);
  const { data: current } = await supabaseAdmin
    .from("sim_sessions")
    .select("version")
    .eq("code", code)
    .eq("host_token_hash", hash)
    .maybeSingle();
  if (!current) return { ok: false };
  const { error } = await supabaseAdmin
    .from("sim_sessions")
    .update({
      view: view as unknown as Json,
      version: current.version + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("code", code)
    .eq("host_token_hash", hash);
  if (error) console.error("pubblicazione vista", error);
  return { ok: !error };
}

export type ViewResult =
  | { found: false }
  | { found: true; version: number; view: TraineeView | null };

export async function readView(code: string): Promise<ViewResult> {
  const { data } = await supabaseAdmin
    .from("sim_sessions")
    .select("view, version")
    .eq("code", code)
    .maybeSingle();
  if (!data) return { found: false };
  const parsed = traineeViewSchema.nullable().safeParse(data.view);
  return { found: true, version: data.version, view: parsed.success ? parsed.data : null };
}

export async function createSoundUpload(
  code: string,
  hostToken: string,
  extension: string,
): Promise<{ ok: true; path: string; token: string } | { ok: false }> {
  if (!(await isHost(code, hostToken))) return { ok: false };
  const path = `${code}/${randomToken().slice(0, 24)}.${extension}`;
  const { data, error } = await supabaseAdmin.storage
    .from(AUDIO_BUCKET)
    .createSignedUploadUrl(path);
  if (error || !data) {
    console.error("caricamento suono", error);
    return { ok: false };
  }
  return { ok: true, path: data.path, token: data.token };
}

export async function getSoundUrl(
  code: string,
  hostToken: string,
  path: string,
): Promise<{ ok: true; url: string } | { ok: false }> {
  if (!path.startsWith(`${code}/`) || path.includes("..")) return { ok: false };
  if (!(await isHost(code, hostToken))) return { ok: false };
  const { data, error } = await supabaseAdmin.storage
    .from(AUDIO_BUCKET)
    .createSignedUrl(path, 12 * 60 * 60);
  if (error || !data) {
    console.error("link suono", error);
    return { ok: false };
  }
  return { ok: true, url: data.signedUrl };
}

const commonsPageSchema = z.object({
  title: z.string(),
  imageinfo: z
    .array(
      z.object({
        thumburl: z.string().url().optional(),
        url: z.string().url(),
        descriptionurl: z.string().url(),
        extmetadata: z.record(z.string(), z.object({ value: z.string() })).optional(),
      }),
    )
    .optional(),
});
const commonsResponseSchema = z.object({
  query: z.object({ pages: z.record(z.string(), commonsPageSchema) }).optional(),
});

function plainText(value: string | undefined): string {
  return (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function commonsFileTitles(html: string): string[] {
  const titles = new Set<string>();
  for (const match of html.matchAll(/https:\/\/commons\.wikimedia\.org\/wiki\/(File:[^"'\s<>]+)/g)) {
    const raw = match[1];
    if (!raw) continue;
    try {
      const title = decodeURIComponent(raw.replace(/&amp;/g, "&"));
      if (title.length > 0 && title.length < 500 && !title.includes("|")) titles.add(title);
    } catch {
      // Un indirizzo mal formato non deve interrompere gli altri risultati.
    }
  }
  return Array.from(titles).slice(0, 12);
}

export async function searchCommonsUltrasound(
  query: string,
): Promise<{ ok: true; results: LiveImageResult[] } | { ok: false; error: string }> {
  const term = query.trim();
  const searchUrl = new URL("https://commons.wikimedia.org/w/index.php");
  searchUrl.searchParams.set("title", "Special:MediaSearch");
  searchUrl.searchParams.set("search", /ultrasound|ecograf|sonograph/i.test(term) ? term : `${term} ultrasound`);
  searchUrl.searchParams.set("type", "image");
  try {
    const response = await fetch(searchUrl, {
      headers: { "User-Agent": "SimUrgenza/1.0 (educational clinical simulation)" },
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok || new URL(response.url).hostname !== "commons.wikimedia.org") {
      return { ok: false, error: "La ricerca online non è disponibile adesso. Riprova." };
    }
    const html = (await response.text()).slice(0, 1_500_000);
    if (html.includes("Search is currently too busy")) {
      return { ok: false, error: "La ricerca di Commons è temporaneamente occupata. Riprova tra poco." };
    }
    const titles = commonsFileTitles(html);
    if (titles.length === 0) return { ok: true, results: [] };

    const apiUrl = new URL("https://commons.wikimedia.org/w/api.php");
    apiUrl.searchParams.set("action", "query");
    apiUrl.searchParams.set("format", "json");
    apiUrl.searchParams.set("titles", titles.join("|"));
    apiUrl.searchParams.set("prop", "imageinfo");
    apiUrl.searchParams.set("iiprop", "url|extmetadata");
    apiUrl.searchParams.set("iiurlwidth", "1200");
    const metadataResponse = await fetch(apiUrl, {
      headers: { "User-Agent": "SimUrgenza/1.0 (educational clinical simulation)" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!metadataResponse.ok) return { ok: false, error: "Non riesco a leggere le immagini trovate. Riprova." };
    const parsed = commonsResponseSchema.safeParse(await metadataResponse.json());
    if (!parsed.success || !parsed.data.query) {
      return { ok: false, error: "La risposta della fonte non è leggibile. Riprova." };
    }

    const results: LiveImageResult[] = [];
    for (const page of Object.values(parsed.data.query?.pages ?? {})) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const imageUrl = info.thumburl ?? info.url;
      if (!imageUrl.startsWith("https://") || !info.descriptionurl.startsWith("https://commons.wikimedia.org/")) continue;
      const metadata = info.extmetadata;
      const artist = plainText(metadata?.["Artist"]?.value);
      const licence = plainText(metadata?.["LicenseShortName"]?.value);
      const description = plainText(metadata?.["ImageDescription"]?.value);
      const title = description || page.title.replace(/^File:/, "").replace(/_/g, " ");
      const credit = `${artist || "Autore non indicato"} · ${licence || "Licenza da verificare"} · Wikimedia Commons`;
      results.push({
        title: title.slice(0, 300),
        imageUrl,
        sourceUrl: info.descriptionurl,
        credit: credit.slice(0, 300),
      });
    }
    return { ok: true, results: results.slice(0, 12) };
  } catch (err) {
    console.error("ricerca ecografie live", err);
    return { ok: false, error: "La ricerca online non è disponibile adesso. Riprova." };
  }
}

export async function findLitflImages(
  pageUrl: string,
): Promise<{ ok: true; title: string; images: string[] } | { ok: false }> {
  try {
    const response = await fetch(pageUrl, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SimUrgenza)" },
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok || !new URL(response.url).hostname.endsWith("litfl.com")) return { ok: false };
    const html = (await response.text()).slice(0, 1_500_000);
    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    const title = (titleMatch?.[1] ?? "")
      .replace(/&#8226;|&bull;|•/g, "|")
      .split("|")[0]
      ?.trim();
    return { ok: true, title: title ?? "", images: extractLitflImages(html) };
  } catch (err) {
    console.error("lettura pagina LITFL", err);
    return { ok: false };
  }
}
