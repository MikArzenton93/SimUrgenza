import { describe, expect, it } from "vitest";
import { audioExtension, isSessionExpired, sessionCutoff, sessionSoundPath, sessionSoundUrl } from "@/lib/session-rules";

const now = Date.parse("2026-12-27T12:00:00.000Z");

describe("scadenza della sessione", () => {
  it("resta valida entro 24 ore dall'ultima pubblicazione", () => {
    expect(isSessionExpired("2026-12-26T12:00:01.000Z", now)).toBe(false);
  });

  it("scade dopo 24 ore", () => {
    expect(isSessionExpired("2026-12-26T12:00:00.000Z", now)).toBe(true);
    expect(sessionCutoff(now)).toBe("2026-12-26T12:00:00.000Z");
  });
});

describe("suoni caricati", () => {
  it("accetta solo estensioni audio", () => {
    expect(audioExtension("Rantolo.WAV")).toBe("wav");
    expect(audioExtension("script.html")).toBe("mp3");
  });
});

describe("indirizzo dei suoni caricati", () => {
  const file = "0123456789abcdef01234567.mp3";

  it("passa dal sito e riporta al file della stessa sessione", () => {
    const url = sessionSoundUrl(`ABCDEF/${file}`);
    expect(url).toBe(`/api/public/session-sound?c=ABCDEF&f=${file}`);
    expect(sessionSoundPath(url ?? "")).toBe(`ABCDEF/${file}`);
  });

  it("rifiuta percorsi fuori dalla cartella della sessione", () => {
    expect(sessionSoundUrl(`ABCDEF/../ZZZZZZ/${file}`)).toBeNull();
    expect(sessionSoundUrl(`ABCDEF/sub/${file}`)).toBeNull();
    expect(sessionSoundPath(`/api/public/session-sound?c=ABCDEF&f=../${file}`)).toBeNull();
    expect(sessionSoundPath("https://example.com/suono.mp3")).toBeNull();
  });
});
