import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { extractLitflImages, pocusSearchSchema, pocusSearchTerm, pocusSearchResults, type LiveImageResult } from "./media-sources";
import { sessionCutoff, sessionSoundPath, sessionSoundUrl } from "./session-rules";
import { traineeViewSchema, type TraineeView } from "./trainee-view";
import { clampVentilatorSettings, ventilatorSettingsSchema, type VentilatorSettings } from "./ventilator";
import { z } from "zod";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const AUDIO_BUCKET = "sim-audio";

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

/** Eseguita solo dal job pianificato (route cron autenticata), mai da una richiesta pubblica. */
export async function removeExpiredSessions(): Promise<number> {
  let removed = 0;
  for (let batch = 0; batch < 10; batch++) {
    const { data: expired, error } = await supabaseAdmin
      .from("sim_sessions")
      .select("code")
      .lte("updated_at", sessionCutoff())
      .limit(20);
    if (error) throw new Error("lettura sessioni scadute");
    if (!expired || expired.length === 0) break;
    for (const row of expired) {
      const { data: files } = await supabaseAdmin.storage.from(AUDIO_BUCKET).list(row.code);
      if (files && files.length > 0) {
        await supabaseAdmin.storage
          .from(AUDIO_BUCKET)
          .remove(files.map((f) => `${row.code}/${f.name}`));
      }
      // Il filtro sulla scadenza evita di cancellare una sessione ripubblicata nel frattempo.
      const { error: deleteError } = await supabaseAdmin
        .from("sim_sessions")
        .delete()
        .eq("code", row.code)
        .lte("updated_at", sessionCutoff());
      if (!deleteError) removed++;
    }
  }
  return removed;
}

export async function createSession(): Promise<{ code: string; hostToken: string }> {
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

/** Solo chi possiede la chiave segreta creata con la sessione, finché non è scaduta, può modificarla. */
async function isHost(code: string, hostToken: string): Promise<boolean> {
  const hash = await sha256(hostToken);
  const { data } = await supabaseAdmin
    .from("sim_sessions")
    .select("code")
    .eq("code", code)
    .eq("host_token_hash", hash)
    .gt("updated_at", sessionCutoff())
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
    .gt("updated_at", sessionCutoff())
    .maybeSingle();
  if (!current) return { ok: false };
  const { data: updated, error } = await supabaseAdmin
    .from("sim_sessions")
    .update({
      view: view as unknown as Json,
      // Spento o nascosto il ventilatore, le impostazioni inviate dai simulanti non servono più.
      ...(view?.ventilator ? {} : { trainee_input: null }),
      version: current.version + 1,
      updated_at: new Date().toISOString(),
    })
    .eq("code", code)
    .eq("host_token_hash", hash)
    .gt("updated_at", sessionCutoff())
    .select("code");
  if (error) console.error("pubblicazione vista", error);
  return { ok: !error && (updated?.length ?? 0) > 0 };
}

export type ViewResult =
  | { found: false }
  | { found: true; version: number; view: TraineeView | null };

export async function readView(code: string): Promise<ViewResult> {
  const { data } = await supabaseAdmin
    .from("sim_sessions")
    .select("view, version")
    .eq("code", code)
    .gt("updated_at", sessionCutoff())
    .maybeSingle();
  if (!data) return { found: false };
  const parsed = traineeViewSchema.nullable().safeParse(data.view);
  return { found: true, version: data.version, view: parsed.success ? parsed.data : null };
}

const traineeInputSchema = z.object({
  ventilator: z.object({ settings: ventilatorSettingsSchema, nonce: z.string().max(40) }),
});

/**
 * Unico dato che i simulanti possono scrivere: le impostazioni del ventilatore, entro i limiti di
 * sicurezza, e solo mentre il docente lo mostra in una sessione non scaduta. Non tocca la vista pubblicata.
 */
export async function saveTraineeVentilator(
  code: string,
  settings: VentilatorSettings,
): Promise<{ ok: boolean }> {
  const session = await readView(code);
  if (!session.found || !session.view?.ventilator) return { ok: false };
  const input = {
    ventilator: {
      settings: clampVentilatorSettings(session.view.ventilator.support, settings),
      nonce: randomToken().slice(0, 16),
    },
  };
  const { data, error } = await supabaseAdmin
    .from("sim_sessions")
    .update({ trainee_input: input as unknown as Json })
    .eq("code", code)
    .gt("updated_at", sessionCutoff())
    .select("code");
  if (error) console.error("impostazioni ventilatore", error);
  return { ok: !error && (data?.length ?? 0) > 0 };
}

/** Solo il docente legge ciò che i simulanti hanno inviato. */
export async function readTraineeVentilator(
  code: string,
  hostToken: string,
): Promise<{ settings: VentilatorSettings; nonce: string } | null> {
  const hash = await sha256(hostToken);
  const { data } = await supabaseAdmin
    .from("sim_sessions")
    .select("trainee_input")
    .eq("code", code)
    .eq("host_token_hash", hash)
    .gt("updated_at", sessionCutoff())
    .maybeSingle();
  const parsed = traineeInputSchema.safeParse(data?.trainee_input);
  return parsed.success ? parsed.data.ventilator : null;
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

/** Durata del link interno al deposito: lo usa solo il server per leggere il file, non esce mai dal sito. */
const INTERNAL_LINK_SECONDS = 30;

/**
 * Un suono caricato si può ascoltare solo mentre il docente lo sta riproducendo in una sessione
 * non scaduta: appena lo ferma o lo elimina, l'indirizzo dato ai simulanti non restituisce più nulla.
 */
export async function signPlayingSound(code: string, file: string): Promise<string | null> {
  const url = sessionSoundUrl(`${code}/${file}`);
  const path = url ? sessionSoundPath(url) : null;
  if (!url || !path) return null;
  const session = await readView(code);
  if (!session.found || session.view?.sound?.url !== url) return null;
  const { data, error } = await supabaseAdmin.storage
    .from(AUDIO_BUCKET)
    .createSignedUrl(path, INTERNAL_LINK_SECONDS);
  if (error || !data) {
    console.error("lettura suono", error);
    return null;
  }
  return data.signedUrl;
}

/** Il docente che elimina un suono caricato ne cancella anche il file. */
export async function deleteSound(
  code: string,
  hostToken: string,
  url: string,
): Promise<{ ok: boolean }> {
  const path = sessionSoundPath(url);
  if (!path || !path.startsWith(`${code}/`)) return { ok: false };
  if (!(await isHost(code, hostToken))) return { ok: false };
  const { error } = await supabaseAdmin.storage.from(AUDIO_BUCKET).remove([path]);
  if (error) console.error("eliminazione suono", error);
  return { ok: !error };
}

export async function searchPocusUltrasound(
  query: string,
): Promise<{ ok: true; results: LiveImageResult[] } | { ok: false; error: string }> {
  const url = new URL("https://www.thepocusatlas.com/api/search/GeneralSearch");
  url.searchParams.set("q", pocusSearchTerm(query));
  url.searchParams.set("offset", "0");
  url.searchParams.set("limit", "24");
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: "error" });
    if (!response.ok) return { ok: false, error: "The POCUS Atlas non è disponibile adesso. Riprova." };
    const parsed = pocusSearchSchema.safeParse(await response.json());
    if (!parsed.success) return { ok: false, error: "Non riesco a leggere i risultati di The POCUS Atlas." };
    return { ok: true, results: pocusSearchResults(parsed.data) };
  } catch (err) {
    console.error("ricerca The POCUS Atlas", err);
    return { ok: false, error: "The POCUS Atlas non è disponibile adesso. Riprova." };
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
