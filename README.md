# SimUrgenza

[Italiano](README.it.md) · [Lovable](https://lovable.dev)

SimUrgenza is an instructor-led web application for emergency medicine simulations. It helps an instructor run realistic clinical scenarios with residents, adapt the case to their decisions, and reveal information progressively on the trainees' own devices.

The application is designed for teaching and teamwork exercises. It is not a clinical decision-support tool and must not be used for real patient care.

## What the application does

- **Creates and edits clinical cases.** The instructor can generate a scenario, write one manually, edit the presentation, history and XABCDE physical examination, or adapt a copy of an existing case.
- **Adapts to trainee decisions.** Free-text actions, quick options and case checklists drive the evolution of the scenario without requiring every action to be typed manually.
- **Different cases every time.** For each generation the app draws the case constraints (clinical area, age, context, presentation, comorbidity, complicating factor, missing resource, expected course) and asks the model not to repeat the cases recently generated on that device.
- **Timer with timed evolutions.** The instructor starts a timer and schedules a deterioration, improvement or cardiac arrest after a set number of minutes; they fire automatically or after the instructor confirms.
- **Case stages.** In a hand-written case the instructor prepares later states of the patient (vital signs, XABCDE exam, blood gas, description) and applies one with a tap or ties it to the timer; stages are saved with the case.
- **AI assistant for hand-written cases.** A conversation inside the case editor fills in or corrects the draft, stages included; a single stage can be written from one sentence. Nothing is saved or started without the instructor.
- **Ventilator (first version).** The instructor switches it on for NIV or an intubated patient and decides whether to show it; trainees change mode and settings from their devices within safety limits, and the patient responds when the instructor decides.
- **Keeps the instructor in control.** The instructor decides when to reveal vital signs, physical findings, laboratory results, blood gases, ECGs, X-rays, ultrasound and CT images.
- **Provides a dedicated trainee screen.** Trainees open a session link or enter its code on their phone or computer. No trainee account is required, and they see only the information revealed by the instructor.
- **Simulates a patient monitor.** The trainee monitor displays vital signs and ECG, plethysmography and capnography traces that follow the instructor-controlled case state.
- **Includes clinical media and patient sounds.** Verified imaging sources and a ready-made sound library support the simulation. Source, author and licence information is preserved where available.
- **Searches clinical images in one instructor panel.** ECG search reads the LITFL diagnosis index; ultrasound keeps The POCUS Atlas live search. X-ray and CT open a Radiopaedia case search in a new tab, with manual attributed image insertion. Automatic Radiopaedia previews require authorised Content API access and are not implemented. Findings stay with the instructor; trainees receive neutral titles.
- **Prepares examinations in advance.** When trainees request an ECG, blood gas, X-ray, ultrasound, CT or laboratory tests, the instructor receives relevant material ready to reveal.
- **Provides normal examination templates.** Under “Esami richiesti → Modelli nella norma”, the instructor can prepare adult laboratory results, arterial blood gases, a normal chest X-ray and normal lung ultrasound. Templates remain hidden until revealed and never replace existing examinations.
- **Supports debriefing.** Objectives, critical actions, expected management and guideline references help structure the discussion after the scenario.
- **Saves cases.** Optional sign-in with Google or Lovable allows instructors to save private cases and retrieve them on other devices. Running a simulation does not require sign-in.
- **Has a public case library in folders.** Signed-in users can add a hand-written case to a folder (Trauma, Cardiac arrest, Paediatric…); the library holds at most 500 contributed cases and only the administrator can delete them or create folders. A contributed case is visible to everyone and can no longer be edited by its author.
- **Offers public example cases.** The examples are filed in the same folders. The example library can be opened by any visitor. Visitors can start an example or adapt an unsaved copy; the shared originals remain read-only.

## Clinical content

Generated scenarios and debriefing prompts reference recognised guidance, including ACEP, ESC and AHA resources. Prehospital scenarios also use PHTLS, ITLS, AMLS and ERC guidance.

Clinical images come from a verified catalogue or from linked sources such as Life in the Fast Lane and The POCUS Atlas. Sounds include source and licence credits. Generated content and imported scenarios should always be reviewed by the instructor before teaching.

Normal laboratory and blood-gas templates contain illustrative adult values, with [ABIM 2026 reference ranges](https://www.abim.org/media/e2wdwdqu/laboratory-reference-ranges.pdf) linked in the interface. They are not applied to children. The blood-gas template assumes arterial sampling on room air at sea level; the ultrasound example is lung M-mode, not a complete FAST examination. Missing data does not imply normality: the instructor must check the template against the case before revealing it.

## Privacy and safety model

- The full simulation state remains in the instructor's browser.
- Only the trainee-facing view is shared through the session code; unrevealed findings and the instructor's directives are not sent to trainee devices.
- Session writes and audio uploads require the instructor's host credentials.
- Sessions expire 24 hours after their last modification. Expired sessions cannot be read or changed.
- Uploaded audio is limited to audio files up to 15 MB.
- Uploaded audio is served by the app itself, only to devices holding the session code and only while the instructor is playing that sound: stopping or deleting it cuts access immediately, and deleting it also removes the file. No direct storage link reaches trainee devices. Ready-made public sound-library assets are not session-limited.
- Private saved cases are protected by owner-only database access rules. Public examples are readable by visitors but cannot be edited by them.
- Use fictional patients only. Do not enter identifiable patient information or upload real patient recordings.

## Technology

- React 19 and TypeScript
- TanStack Start and TanStack Router
- Vite and Tailwind CSS 4
- Lovable Cloud for database, authentication, storage and realtime session updates
- Lovable AI Gateway for structured clinical-case generation
- Vitest and Testing Library for automated tests

## Repository structure

| Folder | What it contains |
| --- | --- |
| `src/routes/` | Application pages and server HTTP endpoints. The instructor console, trainee screen and authenticated session-cleanup endpoint live here. |
| `src/components/simulation/` | The instructor and trainee interface: case setup, monitor, examination controls, results, media, sounds, checklists, saved cases and examples. |
| `src/components/ui/` | Reusable interface primitives such as buttons, dialogs, form controls and layout elements. |
| `src/hooks/` | Browser-side state for simulations, saved cases, public examples and instructor-to-trainee session synchronisation. |
| `src/lib/` | Clinical schemas, AI and server functions, trainee-view filtering, session rules, examination planning, media sources, and the image and sound catalogues. |
| `src/assets/` | CDN asset references for diagnostic images and patient sounds. Clinical media retains its original attribution and licence. |
| `src/test/` | Automated tests for clinical-state rules, trainee visibility, examinations, sessions, monitor traces and case storage. |
| `src/integrations/` | Generated backend clients and database types. |
| `src/generated/` | Generated application support files. |
| `public/` | Static public files, including the favicon and crawler rules. |
| `drizzle/` | Database migration history and generated schema metadata. These files are managed through Lovable Cloud. |
| `supabase/` | Backend configuration supplied by the platform. |

`AGENTS.md` records the project's technical architecture decisions. `roadmap.md` tracks work currently in progress.

## Local development

Prerequisite: [Bun](https://bun.sh/).

```sh
bun install
bun run dev
```

Useful commands:

```sh
bun run test    # automated tests
bun run lint    # code quality checks
bun run build   # production build
```

The application uses Lovable Cloud and the Lovable AI Gateway. Keep credentials in the environment or in Lovable's secret settings; never commit secret values or `.env` files.

## AI fallback and tests without Lovable credits

Lovable Gateway remains the primary provider. Only `payment_required` and `rate_limited` trigger the optional reserve model, `gemini-3.5-flash-lite`, via Google's official API. Store `GEMINI_API_KEY` in Project Settings → Secrets, or provide it in the local server environment. No key is sent to the browser. Without the key, the previous behavior is unchanged.

Both providers receive the same prompts and JSON schema, and every accepted result is validated with the original zod schema. Gemini is retried once only when its output fails validation. Quota errors are not automatically replayed; the app distinguishes the primary failure from the reserve quota or availability failure. A reserve result shows an instructor-only notice, never included in the trainee view or saved clinical data.

Google currently rejects the manual-case assistant’s full schema as too complex. Its fallback reports this explicitly instead of removing constraints; the other four generation types have passed live checks. The owner chose to preserve the exact schema and accept this error rather than simplify it.

Run the offline tests with no provider calls:

```sh
bun run test --maxWorkers=2
```

With `GEMINI_API_KEY` already set securely in your local environment, test the app without calling Lovable Gateway:

```sh
AI_FALLBACK_TEST=1 bun run dev
```

Generate a case or ask the manual-case assistant. Stop this process and run `bun run dev` normally to restore the primary path. This switch is ignored in production and is not a browser/query-string setting.

The opt-in integration test calls real Gemini, not Lovable Gateway:

```sh
RUN_GEMINI_LIVE_TEST=1 bun run test src/test/ai-fallback-live.test.ts --maxWorkers=2
```

These live checks consume Google's quota. A model with free-tier pricing does not force a Google project to use the free tier: check your project tier in [Google AI Studio](https://aistudio.google.com/) and keep billing disabled if you require free-only calls. Free availability is not guaranteed; quotas and capacity can both prevent generation. Google's [pricing page](https://aistudio.google.com/docs/pricing) states that free-tier content may be used to improve its products: use fictional cases, not identifiable patient data. Rate limits are project-wide and shown in [AI Studio](https://aistudio.google.com/docs/rate-limits).

## Contributing

Keep simulations fictional, preserve media attribution, and do not introduce unverified image URLs or clinical claims. Changes to simulation rules, trainee visibility or access control should include focused automated tests.

Built with [Lovable](https://lovable.dev).
