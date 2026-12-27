import { afterEach, describe, expect, it, vi } from "vitest";
import { supabase } from "@/integrations/supabase/client";
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn() } }));
import {
  casesInFolder,
  libraryIsFull,
  loadCommunityCaseCreators,
  publishErrorMessage,
  sortFoldersByName,
  type CaseFolder,
  type CommunityCaseSummary,
} from "@/lib/community-cases";

function folder(id: string, name: string): CaseFolder {
  return { id, name };
}

function item(id: string, folderId: string): CommunityCaseSummary {
  return { id, folderId, title: id, setting: "pronto-soccorso", authorName: "", createdAt: "2026-12-27T00:00:00Z" };
}

describe("raccolta pubblica dei casi", () => {
  afterEach(() => vi.restoreAllMocks());

  it("legge gli account solo dalla funzione protetta, separati dai casi pubblici", async () => {
    const rpc = vi.spyOn(supabase, "rpc").mockResolvedValue({
      data: [{ case_id: "caso-1", creator_id: "account-1", creator_email: "docente@example.com" }],
      error: null, count: null, status: 200, statusText: "OK",
    });
    expect(await loadCommunityCaseCreators()).toEqual([
      { caseId: "caso-1", accountId: "account-1", email: "docente@example.com" },
    ]);
    expect(rpc).toHaveBeenCalledWith("community_case_creators");
  });

  it("non restituisce account quando il database rifiuta l'accesso", async () => {
    vi.spyOn(supabase, "rpc").mockResolvedValue({
      data: null,
      error: { code: "42501", message: "Accesso riservato", details: "", hint: "", name: "PostgrestError" },
      count: null, status: 403, statusText: "Forbidden",
    });
    await expect(loadCommunityCaseCreators()).rejects.toThrow("Non riesco a leggere gli account dei creatori.");
  });
  it("accetta casi fino al tetto di 500 e poi è piena", () => {
    expect(libraryIsFull(499, 500)).toBe(false);
    expect(libraryIsFull(500, 500)).toBe(true);
  });

  it("spiega il rifiuto quando il database segnala la raccolta piena", () => {
    expect(publishErrorMessage("community_cases_full", 500)).toContain("piena (500 casi)");
    expect(publishErrorMessage("altro errore", 500)).toBe(
      "Non riesco ad aggiungere il caso alla raccolta pubblica.",
    );
  });

  it("mostra in ogni cartella solo i suoi casi", () => {
    const cases = [item("a", "trauma"), item("b", "acc"), item("c", "trauma")];
    expect(casesInFolder(cases, "trauma").map((c) => c.id)).toEqual(["a", "c"]);
    expect(casesInFolder(cases, "pediatrico")).toEqual([]);
  });

  it("elenca le cartelle in ordine alfabetico", () => {
    const folders = [
      folder("3", "Trauma"),
      folder("1", "ACC"),
      folder("4", "Pediatrico"),
      folder("2", "Ambientale"),
      folder("5", "Altro"),
      folder("6", "medico"),
    ];
    expect(sortFoldersByName(folders).map((f) => f.name)).toEqual([
      "ACC",
      "Altro",
      "Ambientale",
      "medico",
      "Pediatrico",
      "Trauma",
    ]);
  });
});
