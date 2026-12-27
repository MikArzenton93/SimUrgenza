import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { parseStoredCase, settingSchema, type ClinicalCase, type Setting } from "./simulation";

export const COMMUNITY_QUERY_KEY = ["raccolta-pubblica"] as const;
export const COMMUNITY_ADMIN_QUERY_KEY = ["raccolta-pubblica-admin"] as const;
export const COMMUNITY_CREATORS_QUERY_KEY = ["raccolta-pubblica-creatori"] as const;

/** Usato solo se il database non risponde: il tetto vero è imposto dal database. */
export const COMMUNITY_CASES_FALLBACK_LIMIT = 500;
export const COMMUNITY_AUTHOR_MAX = 80;
export const COMMUNITY_FOLDER_MAX = 40;

export interface CaseFolder {
  id: string;
  name: string;
}

export interface CommunityCaseSummary {
  id: string;
  folderId: string;
  title: string;
  setting: Setting;
  authorName: string;
  createdAt: string;
}

export interface CommunityLibrary {
  folders: CaseFolder[];
  cases: CommunityCaseSummary[];
  limit: number;
}

export interface CommunityCaseCreator {
  caseId: string;
  accountId: string;
  email: string | null;
}

/** La funzione nel database verifica l'amministratore prima di leggere gli account. */
export async function loadCommunityCaseCreators(): Promise<CommunityCaseCreator[]> {
  const { data, error } = await supabase.rpc("community_case_creators");
  if (error) throw new Error("Non riesco a leggere gli account dei creatori.");
  return data.map((row) => ({ caseId: row.case_id, accountId: row.creator_id, email: row.creator_email }));
}

export interface CaseToPublish {
  folderId: string;
  authorName: string;
  setting: Setting;
  caseData: ClinicalCase;
}

/** La raccolta accetta nuovi casi solo sotto il tetto massimo. */
export function libraryIsFull(count: number, limit: number): boolean {
  return count >= limit;
}

/** Casi di una cartella, nell'ordine ricevuto (più recenti per primi). */
export function casesInFolder(cases: CommunityCaseSummary[], folderId: string): CommunityCaseSummary[] {
  return cases.filter((item) => item.folderId === folderId);
}

/** Cartelle in ordine alfabetico, con le lettere accentate al posto giusto. */
export function sortFoldersByName(folders: CaseFolder[]): CaseFolder[] {
  return [...folders].sort((a, b) => a.name.localeCompare(b.name, "it"));
}

/** Traduce il rifiuto del database in un messaggio per chi sta aggiungendo il caso. */
export function publishErrorMessage(message: string, limit: number): string {
  if (message.includes("community_cases_full")) {
    return `La raccolta pubblica è piena (${limit.toLocaleString("it-IT")} casi): non si possono aggiungere altri casi.`;
  }
  if (message.includes("community_case_too_large")) {
    return "Il caso è troppo grande per la raccolta pubblica: accorcia i testi.";
  }
  return "Non riesco ad aggiungere il caso alla raccolta pubblica.";
}

/** Cartelle ed elenco dei casi: il contenuto di un caso si legge solo quando lo si apre. */
export async function loadCommunityLibrary(): Promise<CommunityLibrary> {
  const [folders, cases, limit] = await Promise.all([
    supabase.from("case_folders").select("id, name").order("name").limit(200),
    supabase
      .from("community_cases")
      .select("id, folder_id, title, setting, author_name, created_at")
      .order("created_at", { ascending: false })
      .order("id")
      .limit(1000),
    supabase.rpc("community_cases_limit"),
  ]);
  if (folders.error || cases.error) throw new Error("Non riesco a leggere la raccolta pubblica.");
  return {
    folders: sortFoldersByName(folders.data),
    cases: cases.data.map((row) => {
      const setting = settingSchema.safeParse(row.setting);
      return {
        id: row.id,
        folderId: row.folder_id,
        title: row.title,
        setting: setting.success ? setting.data : "pronto-soccorso",
        authorName: row.author_name,
        createdAt: row.created_at,
      };
    }),
    limit: typeof limit.data === "number" ? limit.data : COMMUNITY_CASES_FALLBACK_LIMIT,
  };
}

export async function fetchCommunityCase(id: string): Promise<ClinicalCase> {
  const { data, error } = await supabase
    .from("community_cases")
    .select("case_data")
    .eq("id", id)
    .maybeSingle();
  const caseData = error || !data ? null : parseStoredCase(data.case_data);
  if (!caseData) throw new Error("Non riesco ad aprire questo caso.");
  return caseData;
}

/** Solo chi ha fatto l'accesso può aggiungere; il tetto massimo è verificato dal database. */
export async function publishCommunityCase(input: CaseToPublish, limit: number): Promise<void> {
  const { error } = await supabase.from("community_cases").insert({
    folder_id: input.folderId,
    author_name: input.authorName.trim().slice(0, COMMUNITY_AUTHOR_MAX),
    title: input.caseData.title.trim() || "Caso senza titolo",
    setting: input.setting,
    case_data: input.caseData as unknown as NonNullable<Json>,
  });
  if (error) throw new Error(publishErrorMessage(error.message, limit));
}

/** Riesce solo per l'amministratore: lo garantiscono le regole del database. */
export async function updateCommunityCase(input: {
  id: string;
  setting: Setting;
  caseData: ClinicalCase;
}): Promise<void> {
  const { data, error } = await supabase
    .from("community_cases")
    .update({
      title: input.caseData.title.trim() || "Caso senza titolo",
      setting: input.setting,
      case_data: input.caseData as unknown as NonNullable<Json>,
    })
    .eq("id", input.id)
    .select("id");
  if (error || data.length === 0) throw new Error("Non riesco a salvare le modifiche nella raccolta.");
}

/** Riesce solo per l'amministratore: lo garantiscono le regole del database. */
export async function deleteCommunityCase(id: string): Promise<void> {
  const { data, error } = await supabase.from("community_cases").delete().eq("id", id).select("id");
  if (error || data.length === 0) throw new Error("Non riesco a eliminare il caso dalla raccolta.");
}

export async function addCaseFolder(name: string): Promise<void> {
  const { error } = await supabase.from("case_folders").insert({ name: name.trim() });
  if (error) {
    throw new Error(folderNameError(error.code, "Non riesco a creare la cartella."));
  }
}

function folderNameError(code: string | undefined, fallback: string): string {
  return code === "23505" ? "Esiste già una cartella con questo nome." : fallback;
}

export async function renameCaseFolder(input: { id: string; name: string }): Promise<void> {
  const { data, error } = await supabase
    .from("case_folders")
    .update({ name: input.name.trim() })
    .eq("id", input.id)
    .select("id");
  if (error || data.length === 0) {
    throw new Error(folderNameError(error?.code, "Non riesco a rinominare la cartella."));
  }
}

/** Una cartella con casi aggiunti dai docenti non si elimina: lo impedisce il database. */
export async function deleteCaseFolder(id: string): Promise<void> {
  const { data, error } = await supabase.from("case_folders").delete().eq("id", id).select("id");
  if (error?.code === "23503") throw new Error("La cartella contiene dei casi: eliminali prima di toglierla.");
  if (error || data.length === 0) throw new Error("Non riesco a eliminare la cartella.");
}

export async function isLibraryAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  return !error && data === true;
}
