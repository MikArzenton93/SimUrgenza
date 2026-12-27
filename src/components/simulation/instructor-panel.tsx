import { BookOpenCheck, ChevronDown, Images, ListChecks, Target, Wrench } from "lucide-react";
import { litflSearchUrl, radiopaediaSearchUrl } from "@/lib/media-sources";
import { MEDIA_KIND_LABEL } from "@/lib/trainee-view";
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
    <details className="border-b border-border/60 pb-3">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
        {icon}
        <span>{title}</span>
        <ChevronDown className="ml-auto h-3.5 w-3.5 text-muted-foreground" aria-hidden />
      </summary>
      <ul className="mt-2 space-y-1 pl-6 text-xs leading-relaxed text-muted-foreground">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" aria-hidden />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function InstructorPanel({ caseData }: { caseData: ClinicalCase }) {
  return (
    <aside
      aria-label="Pannello docente"
      className="space-y-3 rounded-xl border border-primary/30 bg-accent p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Pannello docente</h2>
        <span className="text-xs text-muted-foreground">Solo docente</span>
      </div>
      <Section
        icon={<Target className="h-4 w-4 text-primary" aria-hidden />}
        title="Obiettivi"
        items={caseData.objectives}
      />
      <Section
        icon={<ListChecks className="h-4 w-4 text-primary" aria-hidden />}
        title="Azioni critiche"
        items={caseData.criticalActions}
      />
      <Section
        icon={<BookOpenCheck className="h-4 w-4 text-primary" aria-hidden />}
        title="Condotta"
        items={caseData.idealCourse}
      />
      <Section
        icon={<Wrench className="h-4 w-4 text-primary" aria-hidden />}
        title="Risorse"
        items={caseData.resources}
      />
      <details>
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
          <Images className="h-4 w-4 text-primary" aria-hidden />
          <span>Immagini</span>
          <ChevronDown className="ml-auto h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        </summary>
        <ul className="mt-2 space-y-2 pl-6 text-xs leading-relaxed text-muted-foreground">
          {caseData.imagingSuggestions.map((item, i) => (
            <li key={i}>
              <span className="font-medium text-foreground">{MEDIA_KIND_LABEL[item.kind]}:</span>{" "}
              {item.description}
              <span className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-xs">
                <span>Cerca:</span>
                <a
                  href={litflSearchUrl(item.searchTerm)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Cerca ${item.searchTerm} su LITFL`}
                  className="text-primary underline"
                >
                  LITFL
                </a>
                <a
                  href={radiopaediaSearchUrl(item.searchTerm)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Cerca ${item.searchTerm} su Radiopaedia`}
                  className="text-primary underline"
                >
                  Radiopaedia
                </a>
              </span>
            </li>
          ))}
        </ul>
      </details>
    </aside>
  );
}
