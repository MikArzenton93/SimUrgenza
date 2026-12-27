import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  maybeSingle: vi.fn(),
  createSignedUrl: vi.fn(),
  eq: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => {
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: mocks.eq.mockReturnThis(),
    gt: vi.fn().mockReturnThis(),
    maybeSingle: mocks.maybeSingle,
  };
  return {
    supabaseAdmin: {
      from: vi.fn(() => query),
      storage: { from: vi.fn(() => ({ createSignedUrl: mocks.createSignedUrl })) },
    },
  };
});

import { getSoundUrl } from "@/lib/session.server";

describe("emissione dei link audio", () => {
  beforeEach(() => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-27T12:00:00.000Z"));
    mocks.createSignedUrl.mockResolvedValue({ data: { signedUrl: "link-di-prova" }, error: null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it("passa al servizio audio solo i 20 minuti residui della sessione autenticata", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { updated_at: "2026-12-26T12:20:00.000Z" } });
    expect(await getSoundUrl("ABCDEF", "segreto-di-prova", "ABCDEF/audio.mp3"))
      .toEqual({ ok: true, url: "link-di-prova" });
    expect(mocks.eq).toHaveBeenCalledWith("code", "ABCDEF");
    expect(mocks.eq).toHaveBeenCalledWith("host_token_hash", expect.any(String));
    expect(mocks.createSignedUrl).toHaveBeenCalledWith("ABCDEF/audio.mp3", 1200);
  });

  it("non supera 12 ore per una sessione appena aggiornata", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { updated_at: "2026-12-27T12:00:00.000Z" } });
    await getSoundUrl("ABCDEF", "segreto-di-prova", "ABCDEF/audio.mp3");
    expect(mocks.createSignedUrl).toHaveBeenCalledWith("ABCDEF/audio.mp3", 43200);
  });

  it("non firma se la sessione scade prima della firma", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: { updated_at: "2026-12-26T12:00:00.000Z" } });
    expect(await getSoundUrl("ABCDEF", "segreto-di-prova", "ABCDEF/audio.mp3")).toEqual({ ok: false });
    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });

  it("non firma se il docente non è autorizzato", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null });
    expect(await getSoundUrl("ABCDEF", "segreto-di-prova", "ABCDEF/audio.mp3")).toEqual({ ok: false });
    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });
});