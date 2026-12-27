import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lightbulb,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Debrief } from "@/lib/simulation";

function ListSection({
  icon,
  title,
  items,
  emptyText,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  emptyText?: string;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center gap-2 font-semibold text-foreground">
        {icon}
        {title}
      </div>
      {items.length === 0 && emptyText ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="space-y-2 text-sm text-foreground">
          {items.map((item, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden />
              <span className="leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function DebriefView({
  debrief,
  title,
  idealCourse,
  totalMinutes,
  instructor,
}: {
  debrief: Debrief;
  title: string;
  idealCourse: string[];
  totalMinutes: number;
  /** Comandi del docente; assenti sullo schermo dei simulanti. */
  instructor?: { shared: boolean; onShare: (shared: boolean) => void; onRestart: () => void };
}) {
  const roundedScore = Math.round(debrief.score * 10) / 10;
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="mb-8">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary">
            <GraduationCap className="h-5 w-5" aria-hidden />
            Debriefing
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Durata della simulazione: {totalMinutes} minuti
          </p>
        </div>

        <div className="mb-6 flex items-center gap-6 rounded-2xl border border-border bg-card p-6">
          <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-primary bg-accent">
            <span className="text-3xl font-bold text-foreground">{roundedScore}</span>
            <span className="text-xs text-muted-foreground">/ 10</span>
          </div>
          <p className="text-sm leading-relaxed text-foreground">{debrief.summary}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <ListSection
            icon={<CheckCircle2 className="h-5 w-5 text-primary" aria-hidden />}
            title="Punti di forza"
            items={debrief.strengths}
          />
          <ListSection
            icon={<TrendingUp className="h-5 w-5 text-primary" aria-hidden />}
            title="Da migliorare"
            items={debrief.improvements}
          />
        </div>

        <div className="mt-4 space-y-4">
          <ListSection
            icon={<AlertTriangle className="h-5 w-5 text-primary" aria-hidden />}
            title="Azioni critiche omesse o in ritardo"
            items={debrief.missedCriticalActions}
            emptyText="Nessuna azione critica omessa: tutte le azioni essenziali sono state eseguite."
          />
          <ListSection
            icon={<Lightbulb className="h-5 w-5 text-primary" aria-hidden />}
            title="Perle didattiche"
            items={debrief.teachingPoints}
          />
          <ListSection
            icon={<BookOpen className="h-5 w-5 text-primary" aria-hidden />}
            title="Riferimenti alle linee guida"
            items={debrief.references}
          />
          <ListSection
            icon={<BookOpen className="h-5 w-5 text-primary" aria-hidden />}
            title="Condotta ideale del caso"
            items={idealCourse}
          />
        </div>

        {instructor ? (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              variant={instructor.shared ? "default" : "outline"}
              aria-pressed={instructor.shared}
              onClick={() => instructor.onShare(!instructor.shared)}
            >
              {instructor.shared ? (
                <Eye className="mr-2 h-5 w-5" aria-hidden />
              ) : (
                <EyeOff className="mr-2 h-5 w-5" aria-hidden />
              )}
              {instructor.shared ? "Debriefing visibile ai simulanti" : "Mostra il debriefing ai simulanti"}
            </Button>
            <Button size="lg" variant="outline" onClick={instructor.onRestart}>
              <RotateCcw className="mr-2 h-5 w-5" aria-hidden />
              Inizia una nuova simulazione
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
