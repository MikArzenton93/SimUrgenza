import { BookOpenCheck, ListChecks, Target, Wrench } from "lucide-react";
import type { ClinicalCase } from "@/lib/simulation";

function Section({
  icon,
  title,
  items,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
}) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
        {icon}
        {title}
      </div>
      <ul className="space-y-1.5 text-sm text-muted-foreground">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InstructorPanel({ caseData }: { caseData: ClinicalCase }) {
  return (
    <aside
      aria-label="Pannello docente"
      className="space-y-5 rounded-2xl border border-primary/30 bg-accent p-5"
    >
      <div>
        <h2 className="text-base font-semibold text-foreground">Pannello docente</h2>
        <p className="text-xs text-muted-foreground">
          Visibile solo a te: non proiettarlo durante la simulazione.
        </p>
      </div>
      <Section
        icon={<Target className="h-4 w-4 text-primary" aria-hidden />}
        title="Obiettivi didattici"
        items={caseData.objectives}
      />
      <Section
        icon={<ListChecks className="h-4 w-4 text-primary" aria-hidden />}
        title="Azioni critiche attese"
        items={caseData.criticalActions}
      />
      <Section
        icon={<BookOpenCheck className="h-4 w-4 text-primary" aria-hidden />}
        title="Condotta ideale"
        items={caseData.idealCourse}
      />
      <Section
        icon={<Wrench className="h-4 w-4 text-primary" aria-hidden />}
        title="Risorse disponibili"
        items={caseData.resources}
      />
    </aside>
  );
}
