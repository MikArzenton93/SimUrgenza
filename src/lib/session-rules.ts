/** Una sessione vale 24 ore dall'ultima pubblicazione del docente; poi non si legge né si modifica più. */
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/** Le sessioni aggiornate prima di questo istante sono scadute. */
export function sessionCutoff(now: number = Date.now()): string {
  return new Date(now - SESSION_TTL_MS).toISOString();
}

export function isSessionExpired(updatedAt: string, now: number = Date.now()): boolean {
  return new Date(updatedAt).getTime() <= now - SESSION_TTL_MS;
}

/** Un link audio non supera le 12 ore né il tempo residuo della sessione. */
export function soundLinkLifetime(updatedAt: string, now: number = Date.now()): number {
  const remaining = Math.floor((Date.parse(updatedAt) + SESSION_TTL_MS - now) / 1000);
  return Number.isFinite(remaining) ? Math.max(0, Math.min(12 * 60 * 60, remaining)) : 0;
}

/** Soli formati audio accettati per i suoni caricati dal docente (il bucket accetta solo audio fino a 15 MB). */
export const AUDIO_EXTENSIONS = [
  "mp3", "wav", "m4a", "aac", "ogg", "oga", "opus", "flac", "webm", "weba", "mp4", "aif", "aiff", "caf", "amr", "wma",
] as const;

export function audioExtension(fileName: string): (typeof AUDIO_EXTENSIONS)[number] {
  const extension = (fileName.split(".").pop() ?? "").toLowerCase();
  return AUDIO_EXTENSIONS.find((allowed) => allowed === extension) ?? "mp3";
}
