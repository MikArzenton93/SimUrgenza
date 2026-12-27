import { supabase } from "@/integrations/supabase/client";
import { parseStoredCase, settingSchema, type ClinicalCase, type Setting } from "./simulation";

export const EXAMPLE_CASES_QUERY_KEY = ["casi-di-esempio"] as const;

export interface ExampleCase {
  id: string;
  folderId: string | null;
  title: string;
  setting: Setting;
  attribution: string;
  sourceFile: string;
  caseData: ClinicalCase;
}

export interface ExampleCaseRow {
  id: string;
  folder_id?: string | null;
  title: string;
  setting: string;
  attribution: string;
  source_file: string;
  case_data: unknown;
}

/** Converte una riga pubblica solo se contiene un caso completo e leggibile. */
export function parseExampleCase(row: ExampleCaseRow): ExampleCase | null {
  const caseData = parseStoredCase(row.case_data);
  const setting = settingSchema.safeParse(row.setting);
  if (!caseData || !setting.success) return null;
  return {
    id: row.id,
    folderId: row.folder_id ?? null,
    title: row.title,
    setting: setting.data,
    attribution: row.attribution,
    sourceFile: row.source_file,
    caseData,
  };
}

/** Libreria pubblica: il database consente la sola lettura ai visitatori. */
export async function listExampleCases(): Promise<ExampleCase[]> {
  const { data, error } = await supabase
    .from("example_cases")
    .select("id, folder_id, title, setting, attribution, source_file, case_data")
    .order("sort_order")
    .order("slug")
    .limit(100);
  if (error) throw new Error("Non riesco a leggere i casi di esempio.");
  return data.flatMap((row) => {
    const item = parseExampleCase(row);
    return item ? [item] : [];
  });
}
