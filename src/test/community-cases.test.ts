import { describe, expect, it } from "vitest";
import {
  casesInFolder,
  libraryIsFull,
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
