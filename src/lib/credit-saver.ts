/**
 * Risparmio crediti: preferenza del docente, ricordata sul dispositivo, per far rispondere
 * il modello gratuito Gemini anche quando i crediti Lovable non sono esauriti.
 */
const STORAGE_KEY = "simurgenza:risparmio-crediti";
const listeners = new Set<() => void>();

export function readCreditSaver(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeCreditSaver(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(STORAGE_KEY, "1");
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Senza memoria locale la scelta non si può ricordare: resta il servizio principale.
  }
  for (const listener of listeners) listener();
}

export function subscribeCreditSaver(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Campo da unire a ogni richiesta all'IA: presente solo con il risparmio acceso. */
export function saverRequest(): { saver?: true } {
  return readCreditSaver() ? { saver: true } : {};
}
