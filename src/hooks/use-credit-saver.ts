import { useSyncExternalStore } from "react";
import { readCreditSaver, subscribeCreditSaver, writeCreditSaver } from "@/lib/credit-saver";

/** Stato dell'interruttore «risparmio crediti», condiviso tra le schermate del docente. */
export function useCreditSaver(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribeCreditSaver, readCreditSaver, () => false);
  return [on, writeCreditSaver];
}
