import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emptyCase } from "@/lib/simulation";
import { sessionSoundUrl } from "@/lib/session-rules";
import { buildTraineeView, type SessionState } from "@/lib/trainee-view";

const mocks = vi.hoisted(() => ({
  maybeSingle: vi.fn(),
  createSignedUrl: vi.fn(),
}));

vi.mock("@/integrations/supabase/client.server", () => {
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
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

import { signPlayingSound } from "@/lib/session.server";

const FILE = "0123456789abcdef01234567.mp3";
const OTHER = "fedcba9876543210fedcba98.mp3";
const url = (file: string) => sessionSoundUrl(`ABCDEF/${file}`) ?? "";

/** Vista pubblicata dal docente con due suoni caricati; `playing` dice quale sta riproducendo. */
function published(playing: string | null) {
  const caseData = emptyCase();
  const state: SessionState = {
    caseData,
    vitals: caseData.vitals,
    totalMinutes: 0,
    events: [],
    revealed: [],
    visibleVitals: [],
    media: [],
    spotlightId: null,
    sounds: [
      { id: "s1", title: "Rantolo", url: url(FILE) },
      { id: "s2", title: "Urla", url: url(OTHER) },
    ],
    playing: playing ? { soundId: playing, loop: false, nonce: 1 } : null,
    monitorBeep: false,
    debrief: null,
    debriefShared: false,
  };
  return { data: { version: 3, view: buildTraineeView(state) } };
}

describe("ascolto di un suono caricato", () => {
  beforeEach(() => {
    mocks.createSignedUrl.mockResolvedValue({ data: { signedUrl: "link-interno" }, error: null });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("serve il suono che il docente sta riproducendo, con un link interno di 30 secondi", async () => {
    mocks.maybeSingle.mockResolvedValue(published("s1"));
    expect(await signPlayingSound("ABCDEF", FILE)).toBe("link-interno");
    expect(mocks.createSignedUrl).toHaveBeenCalledWith(`ABCDEF/${FILE}`, 30);
  });

  it("non serve più il suono dopo che il docente lo ha fermato", async () => {
    mocks.maybeSingle.mockResolvedValue(published(null));
    expect(await signPlayingSound("ABCDEF", FILE)).toBeNull();
    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });

  it("non serve un altro suono della sessione che non è in riproduzione", async () => {
    mocks.maybeSingle.mockResolvedValue(published("s2"));
    expect(await signPlayingSound("ABCDEF", FILE)).toBeNull();
    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });

  it("non serve nulla se la sessione è scaduta o non esiste", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null });
    expect(await signPlayingSound("ABCDEF", FILE)).toBeNull();
    expect(mocks.createSignedUrl).not.toHaveBeenCalled();
  });
});
