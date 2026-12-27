import { useState } from "react";
import { Loader2, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CommunityCases } from "@/hooks/use-community-cases";
import { COMMUNITY_AUTHOR_MAX } from "@/lib/community-cases";
import type { ClinicalCase, Setting } from "@/lib/simulation";
import { SignInButtons } from "./sign-in-buttons";

/** Aggiunge un caso alla raccolta pubblica: serve l'accesso, una cartella e spazio sotto il tetto. */
export function PublishCaseDialog({
  library,
  signedIn,
  target,
  onSignIn,
  onClose,
}: {
  library: CommunityCases;
  signedIn: boolean;
  target: { caseData: ClinicalCase; setting: Setting } | null;
  onSignIn: (provider: "google" | "lovable") => void;
  onClose: () => void;
}) {
  const [folderId, setFolderId] = useState("");
  const [authorName, setAuthorName] = useState("");

  return (
    <Dialog open={target !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Aggiungi alla raccolta pubblica</DialogTitle>
          <DialogDescription>
            «{target?.caseData.title}» sarà visibile a tutti. Dopo l'aggiunta non potrai modificarlo né
            eliminarlo: non inserire dati di pazienti reali.
          </DialogDescription>
        </DialogHeader>
        {!signedIn ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Per aggiungere un caso serve l'accesso. Salva prima il caso: dopo l'accesso la pagina si
              ricarica.
            </p>
            <SignInButtons onSignIn={onSignIn} />
          </div>
        ) : library.full ? (
          <p className="text-sm text-destructive">
            La raccolta pubblica è piena ({library.limit.toLocaleString("it-IT")} casi): non si possono
            aggiungere altri casi.
          </p>
        ) : (
          <>
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-muted-foreground">Cartella</span>
                <Select value={folderId} onValueChange={setFolderId}>
                  <SelectTrigger aria-label="Cartella">
                    <SelectValue placeholder="Scegli una cartella" />
                  </SelectTrigger>
                  <SelectContent>
                    {library.folders.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-muted-foreground">
                  Autore mostrato a tutti (facoltativo)
                </span>
                <Input
                  value={authorName}
                  maxLength={COMMUNITY_AUTHOR_MAX}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Es. Dott. Rossi, Scuola MEU Padova"
                />
              </label>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Annulla
              </Button>
              <Button
                disabled={!folderId || library.publishing || !target}
                onClick={() => {
                  if (!target) return;
                  void library
                    .publish({ folderId, authorName, setting: target.setting, caseData: target.caseData })
                    .then(onClose)
                    .catch(() => undefined);
                }}
              >
                {library.publishing ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Share2 className="mr-2 h-4 w-4" aria-hidden />
                )}
                Aggiungi alla raccolta
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
