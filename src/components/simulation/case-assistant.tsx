import { useState } from "react";
import { Loader2, Send, Sparkles, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ASSIST_REQUEST_MAX, type AssistantMessage } from "@/lib/simulation";

const EXAMPLES = [
  "Scrivi un caso di sepsi urinaria in una donna di 82 anni, con due stati di peggioramento",
  "Rendi il paziente più ipoteso e aggiorna esame obiettivo ed emogas",
  "Aggiungi una checklist e le azioni critiche",
];

/** Conversazione con il motore IA: compila o corregge la bozza del caso manuale. */
export function CaseAssistant({
  messages,
  pending,
  canUndo,
  onSend,
  onUndo,
}: {
  messages: AssistantMessage[];
  pending: boolean;
  canUndo: boolean;
  onSend: (request: string, done: () => void) => void;
  onUndo: () => void;
}) {
  const [value, setValue] = useState("");
  const text = value.trim();

  return (
    <section aria-label="Assistente IA" className="rounded-xl border border-primary/30 bg-accent p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Sparkles className="h-4 w-4 text-primary" aria-hidden />
        Assistente IA
      </h3>
      <p className="mt-1 text-xs text-muted-foreground">
        Scrivi cosa vuoi: l'assistente compila o corregge il caso qui sotto, stati compresi. Poi puoi cambiare
        tutto a mano.
      </p>

      {messages.length > 0 ? (
        <ol aria-label="Conversazione con l'assistente" className="mt-3 space-y-2">
          {messages.map((message, index) => (
            <li
              key={index}
              className={`rounded-lg px-3 py-2 text-sm leading-relaxed ${
                message.role === "docente"
                  ? "ml-6 bg-primary text-primary-foreground"
                  : "mr-6 border border-border bg-card text-foreground"
              }`}
            >
              <span className="sr-only">{message.role === "docente" ? "Tu: " : "Assistente: "}</span>
              {message.text}
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => setValue(example)}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs text-foreground hover:border-primary/50"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      <form
        className="mt-3 space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (text.length < 2 || pending) return;
          onSend(text, () => setValue(""));
        }}
      >
        <Textarea
          aria-label="Richiesta per l'assistente"
          rows={2}
          maxLength={ASSIST_REQUEST_MAX}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Es. Scrivi un caso di embolia polmonare in un uomo di 55 anni"
          className="min-h-0 resize-none overflow-hidden bg-card [field-sizing:content] px-2 py-1.5 text-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm" disabled={pending || text.length < 2}>
            {pending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Send className="mr-2 h-4 w-4" aria-hidden />
            )}
            {pending ? "L'assistente sta scrivendo…" : "Chiedi all'assistente"}
          </Button>
          {canUndo ? (
            <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={onUndo}>
              <Undo2 className="mr-2 h-4 w-4" aria-hidden />
              Annulla l'ultima modifica dell'assistente
            </Button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
