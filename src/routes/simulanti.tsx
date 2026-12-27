import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Activity, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TraineeScreen } from "@/components/simulation/trainee-screen";
import { useTraineeSession } from "@/hooks/use-session";

export const Route = createFileRoute("/simulanti")({
  validateSearch: (search: Record<string, unknown>): { codice?: string } => {
    const raw = search["codice"];
    const code = typeof raw === "string" ? raw.trim().toUpperCase() : String(raw ?? "");
    return /^[A-Z0-9]{6}$/.test(code) ? { codice: code } : {};
  },
  head: () => ({
    meta: [
      { title: "Schermo simulanti — SimUrgenza" },
      {
        name: "description",
        content:
          "Segui la simulazione clinica dal tuo dispositivo: inserisci il codice sessione ricevuto dal docente.",
      },
      { property: "og:title", content: "Schermo simulanti — SimUrgenza" },
      {
        property: "og:description",
        content: "Inserisci il codice sessione del docente per seguire il caso clinico in tempo reale.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TraineePage,
});

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mb-4 inline-flex items-center gap-2 font-bold text-foreground">
          <Activity className="h-5 w-5 text-primary" aria-hidden />
          SimUrgenza
        </div>
        {children}
      </div>
    </div>
  );
}

function TraineePage() {
  const { codice } = Route.useSearch();
  const code = codice ?? null;
  const session = useTraineeSession(code);

  if (!code) return <CodeForm />;

  if (session.data?.found === false) {
    return (
      <Shell>
        <h1 className="text-xl font-semibold text-foreground">Sessione non trovata</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Il codice {code} non corrisponde a una sessione attiva. Controllalo con il docente.
        </p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/simulanti">Inserisci un altro codice</Link>
        </Button>
      </Shell>
    );
  }

  if (!session.data) {
    return (
      <Shell>
        {session.isError ? (
          <p className="text-sm text-muted-foreground">
            Connessione non riuscita. Nuovo tentativo in corso…
          </p>
        ) : (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" aria-label="Collegamento" />
        )}
      </Shell>
    );
  }

  if (!session.data.view) {
    return (
      <Shell>
        <h1 className="text-xl font-semibold text-foreground">Sei collegato alla sessione {code}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          In attesa che il docente avvii il caso clinico.
        </p>
        <Loader2 className="mx-auto mt-5 h-5 w-5 animate-spin text-primary" aria-hidden />
      </Shell>
    );
  }

  return <TraineeScreen view={session.data.view} code={code} />;
}

function CodeForm() {
  const navigate = useNavigate();
  const [value, setValue] = useState("");
  const code = value.trim().toUpperCase();
  const valid = /^[A-Z0-9]{6}$/.test(code);

  return (
    <Shell>
      <h1 className="text-xl font-semibold text-foreground">Entra nella simulazione</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Inserisci il codice sessione comunicato dal docente.
      </p>
      <form
        className="mt-5 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) void navigate({ to: "/simulanti", search: { codice: code } });
        }}
      >
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-label="Codice sessione"
          placeholder="ABC123"
          maxLength={6}
          autoCapitalize="characters"
          autoComplete="off"
          className="h-12 text-center font-mono text-2xl uppercase tracking-[0.3em]"
        />
        <Button type="submit" size="lg" className="w-full" disabled={!valid}>
          Entra
        </Button>
      </form>
    </Shell>
  );
}
