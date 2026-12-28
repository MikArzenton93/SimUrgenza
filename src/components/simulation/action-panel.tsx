import { useState } from "react";
import { ListChecks, Loader2, SendHorizontal, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import type { Simulation } from "@/hooks/use-simulation";
import { COURSES, COURSE_LABEL, QUICK_GROUPS, composeTurn, type Course } from "@/lib/quick-actions";

function Chip({
  label,
  pressed,
  disabled,
  onToggle,
}: {
  label: string;
  pressed: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onToggle}
      className={`rounded-full border px-3 py-1.5 text-left text-xs font-medium transition-colors disabled:opacity-50 ${
        pressed
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background text-foreground hover:border-primary/50"
      }`}
    >
      {label}
    </button>
  );
}

/** Checklist del caso: le voci spuntate e non ancora inviate entrano nella prossima evoluzione. */
export function CaseChecklist({ sim }: { sim: Simulation }) {
  const items = sim.caseData?.checklist ?? [];
  if (items.length === 0) return null;
  return (
    <section aria-label="Checklist del caso" className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <ListChecks className="h-4 w-4 text-primary" aria-hidden />
          Checklist del caso
        </h2>
        <span className="text-xs text-muted-foreground">
          {sim.checklistDone.length} di {items.length} · solo docente
        </span>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((item, index) => {
          const done = sim.checklistDone.includes(index);
          const pending = done && !sim.checklistSent.includes(index);
          const id = `checklist-${index}`;
          return (
            <li key={index} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2">
              <Checkbox
                id={id}
                checked={done}
                onCheckedChange={() => sim.toggleChecklist(index)}
                className="mt-0.5"
              />
              <label htmlFor={id} className="cursor-pointer text-sm leading-snug text-foreground">
                <span className={done && !pending ? "text-muted-foreground line-through" : ""}>{item}</span>
                {pending ? (
                  <span className="ml-2 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                    da inviare
                  </span>
                ) : null}
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Evoluzione del caso con voci da spuntare; il testo libero resta facoltativo. */
export function ActionPanel({ sim }: { sim: Simulation }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [course, setCourse] = useState<Course>("auto");
  const [note, setNote] = useState("");
  const pending = sim.advancing;
  const disabled = pending || sim.conclusion !== null;

  const checklist = sim.caseData?.checklist ?? [];
  const pendingIndexes = sim.checklistDone.filter((index) => !sim.checklistSent.includes(index));
  const pendingChecklist = pendingIndexes
    .map((index) => checklist[index])
    .filter((item): item is string => item !== undefined);
  const turn = composeTurn({ selected: [...pendingChecklist, ...selected], note, course });
  const count = pendingChecklist.length + selected.length;

  function toggle(option: string) {
    setSelected((list) => (list.includes(option) ? list.filter((o) => o !== option) : [...list, option]));
  }

  function submit() {
    if (!turn || disabled) return;
    sim.submitAction({ ...turn, checklist: pendingIndexes });
    setSelected([]);
    setCourse("auto");
    setNote("");
  }

  const groups = [
    ...(sim.caseOptions.length > 0 ? [{ title: "Per questo caso", options: sim.caseOptions }] : []),
    ...QUICK_GROUPS,
  ];

  return (
    <section aria-label="Fai evolvere il caso" className="rounded-xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Zap className="h-4 w-4 text-primary" aria-hidden />
        Cosa fanno i simulanti?
      </h2>

      <div className="mt-3 space-y-3">
        {groups.map((group) => (
          <div key={group.title} role="group" aria-label={group.title}>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {group.title}
            </p>
            <div className="flex flex-wrap gap-1.5">
              {group.options.map((option) => (
                <Chip
                  key={option}
                  label={option}
                  pressed={selected.includes(option)}
                  disabled={disabled}
                  onToggle={() => toggle(option)}
                />
              ))}
            </div>
          </div>
        ))}

        <div role="group" aria-label="Andamento">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Andamento
          </p>
          <div className="flex flex-wrap gap-1.5">
            {COURSES.map((value) => (
              <Chip
                key={value}
                label={COURSE_LABEL[value]}
                pressed={course === value}
                disabled={disabled}
                onToggle={() => setCourse(value)}
              />
            ))}
          </div>
        </div>

        <Textarea
          id="clinical-action"
          aria-label="Altro, in testo libero (facoltativo)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              submit();
            }
          }}
          disabled={disabled}
          rows={2}
          maxLength={1500}
          placeholder="Altro, se serve (facoltativo): farmaci, dosi, dettagli…"
          className="resize-none"
        />
      </div>

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <span className="text-xs text-muted-foreground">
          {count > 0
            ? `${count} ${count === 1 ? "voce selezionata" : "voci selezionate"}`
            : "Spunta le azioni o scegli l'andamento"}
        </span>
        <Button onClick={submit} disabled={!turn || disabled}>
          {pending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              Il paziente evolve…
            </>
          ) : (
            <>
              <SendHorizontal className="mr-2 h-4 w-4" aria-hidden />
              Fai evolvere il caso
            </>
          )}
        </Button>
      </div>
    </section>
  );
}
