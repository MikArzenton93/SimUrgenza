import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSavedCases } from "@/hooks/use-saved-cases";
import type { ClinicalCase, Setting } from "@/lib/simulation";
import { SignInButtons } from "./sign-in-buttons";

/** Salva il caso aperto nell'account del docente; senza accesso lo chiede e poi salva. */
export function SaveCaseButton({
  savedId,
  onSaved,
  setting,
  getCase,
}: {
  savedId: string | null;
  onSaved: (id: string) => void;
  setting: Setting;
  getCase: () => ClinicalCase;
}) {
  const saved = useSavedCases();
  const [askSignIn, setAskSignIn] = useState(false);

  async function save() {
    if (!saved.user) {
      setAskSignIn(true);
      return;
    }
    try {
      onSaved(await saved.save({ id: savedId, setting, caseData: getCase() }));
    } catch {
      // L'errore è già mostrato al docente.
    }
  }

  return (
    <>
      <Button variant="outline" size="sm" disabled={saved.saving} onClick={() => void save()}>
        {saved.saving ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
        ) : (
          <Save className="mr-2 h-4 w-4" aria-hidden />
        )}
        {savedId ? "Salva modifiche" : "Salva caso"}
      </Button>
      <Dialog open={askSignIn && !saved.user} onOpenChange={setAskSignIn}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accedi per salvare il caso</DialogTitle>
            <DialogDescription>
              Il caso viene salvato nel tuo account subito dopo l'accesso e lo ritrovi da qualsiasi
              dispositivo.
            </DialogDescription>
          </DialogHeader>
          <SignInButtons
            onSignIn={(provider) =>
              void saved.signIn(provider, { id: savedId, setting, caseData: getCase() })
            }
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
