import { describe, expect, it } from "vitest";
import { audioExtension, isSessionExpired, sessionCutoff, soundLinkLifetime } from "@/lib/session-rules";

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

describe("durata dei link audio", () => {
  it("limita un nuovo link a 12 ore", () => {
    expect(soundLinkLifetime("2026-12-27T12:00:00.000Z", now)).toBe(12 * 60 * 60);
  });

  it("riduce la durata a 20 minuti se la sessione scade prima", () => {
    expect(soundLinkLifetime("2026-12-26T12:20:00.000Z", now)).toBe(20 * 60);
  });

  it("non emette link per sessioni scadute o date non valide", () => {
    expect(soundLinkLifetime("2026-12-26T12:00:00.000Z", now)).toBe(0);
    expect(soundLinkLifetime("2026-12-26T11:00:00.000Z", now)).toBe(0);
    expect(soundLinkLifetime("non valida", now)).toBe(0);
  });

  it("arrotonda per difetto e non concede un secondo oltre la scadenza", () => {
    expect(soundLinkLifetime("2026-12-26T12:00:01.999Z", now)).toBe(1);
    expect(soundLinkLifetime("2026-12-26T12:00:00.999Z", now)).toBe(0);
  });
});
