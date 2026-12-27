import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { parseStoredCase, settingSchema, type ClinicalCase, type Setting } from "./simulation";

export const USER_QUERY_KEY = ["utente"] as const;
export const SAVED_CASES_QUERY_KEY = ["casi-salvati"] as const;

export interface SavedCase {
  id: string;
  title: string;
  setting: Setting;
  updatedAt: string;
  caseData: ClinicalCase;
}

export interface CaseToSave {
  id: string | null;
  setting: Setting;
  caseData: ClinicalCase;
}

export function savedCaseTitle(caseData: ClinicalCase): string {
  return caseData.title.trim() || "Caso senza titolo";
}

/** Solo i casi dell'account che ha effettuato l'accesso: lo garantiscono le regole del database. */
export async function listSavedCases(): Promise<SavedCase[]> {
  const { data, error } = await supabase
    .from("saved_cases")
    .select("id, title, setting, updated_at, case_data")
    .order("updated_at", { ascending: false })
    .order("id")
    .limit(200);
  if (error) throw new Error("Non riesco a leggere i casi salvati.");
  return data.flatMap((row) => {
    const caseData = parseStoredCase(row.case_data);
    if (!caseData) return [];
    const setting = settingSchema.safeParse(row.setting);
    return [
      {
        id: row.id,
        title: row.title,
        setting: setting.success ? setting.data : "pronto-soccorso",
        updatedAt: row.updated_at,
        caseData,
      },
    ];
  });
}

/** Salva un nuovo caso o aggiorna quello già salvato; restituisce il suo identificativo. */
export async function saveCase(input: CaseToSave): Promise<string> {
  const values = {
    title: savedCaseTitle(input.caseData),
    setting: input.setting,
    case_data: input.caseData as unknown as NonNullable<Json>,
  };
  if (input.id) {
    const { data, error } = await supabase
      .from("saved_cases")
      .update({ ...values, updated_at: new Date().toISOString() })
      .eq("id", input.id)
      .select("id");
    if (error) throw new Error("Non riesco a salvare il caso.");
    const updated = data[0];
    if (updated) return updated.id;
  }
  const { data, error } = await supabase.from("saved_cases").insert(values).select("id").single();
  if (error) throw new Error("Non riesco a salvare il caso.");
  return data.id;
}

export async function deleteSavedCase(id: string): Promise<void> {
  const { error } = await supabase.from("saved_cases").delete().eq("id", id);
  if (error) throw new Error("Non riesco a eliminare il caso.");
}

// Il caso in attesa sopravvive solo al passaggio dalla pagina di accesso, poi viene salvato nell'account.
const PENDING_KEY = "simurgenza-caso-da-salvare";

export function stashPendingCase(input: CaseToSave): void {
  try {
    window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(input));
  } catch {
    // Senza memoria temporanea il docente salverà di nuovo dopo l'accesso.
  }
}

export function takePendingCase(): CaseToSave | null {
  try {
    const raw = window.sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(PENDING_KEY);
    const value = JSON.parse(raw) as { id?: unknown; setting?: unknown; caseData?: unknown };
    const caseData = parseStoredCase(value.caseData);
    const setting = settingSchema.safeParse(value.setting);
    if (!caseData || !setting.success) return null;
    return { id: typeof value.id === "string" ? value.id : null, setting: setting.data, caseData };
  } catch {
    return null;
  }
}
