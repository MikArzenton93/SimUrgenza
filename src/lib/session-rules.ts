/** Una sessione vale 24 ore dall'ultima pubblicazione del docente; poi non si legge né si modifica più. */
export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

/** Le sessioni aggiornate prima di questo istante sono scadute. */
export function sessionCutoff(now: number = Date.now()): string {
  return new Date(now - SESSION_TTL_MS).toISOString();
}

export function isSessionExpired(updatedAt: string, now: number = Date.now()): boolean {
  return new Date(updatedAt).getTime() <= now - SESSION_TTL_MS;
}

const SESSION_SOUND_URL = /^\/api\/public\/session-sound\?c=([A-Z0-9]{6})&f=([a-f0-9]{24}\.[a-z0-9]{2,5})$/;

/**
 * Indirizzo con cui i simulanti ascoltano un suono caricato dal docente: passa dal sito,
 * che lo serve solo mentre quel suono è in riproduzione nella sessione.
 */
export function sessionSoundUrl(path: string): string | null {
  const [code, file, ...rest] = path.split("/");
  const url = `/api/public/session-sound?c=${code ?? ""}&f=${file ?? ""}`;
  return rest.length === 0 && SESSION_SOUND_URL.test(url) ? url : null;
}

/** Percorso del file nel deposito audio, se l'indirizzo è quello di un suono di sessione. */
export function sessionSoundPath(url: string): string | null {
  const match = SESSION_SOUND_URL.exec(url);
  return match ? `${match[1]}/${match[2]}` : null;
}

/** Soli formati audio accettati per i suoni caricati dal docente (il bucket accetta solo audio fino a 15 MB). */
export const AUDIO_EXTENSIONS = [
  "mp3", "wav", "m4a", "aac", "ogg", "oga", "opus", "flac", "webm", "weba", "mp4", "aif", "aiff", "caf", "amr", "wma",
] as const;

export function audioExtension(fileName: string): (typeof AUDIO_EXTENSIONS)[number] {
  const extension = (fileName.split(".").pop() ?? "").toLowerCase();
  return AUDIO_EXTENSIONS.find((allowed) => allowed === extension) ?? "mp3";
}
