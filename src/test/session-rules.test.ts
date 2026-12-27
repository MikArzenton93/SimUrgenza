import { describe, expect, it } from "vitest";
import { audioExtension, isSessionExpired, sessionCutoff } from "@/lib/session-rules";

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
