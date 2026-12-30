<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Architecture decisions
- Clinical content uses `openai/gpt-6-astra` through Lovable Gateway `streamResponse` first, with unchanged prompts and strict JSON schema. Only `payment_required` or `rate_limited` may fall back to the official Gemini API (`gemini-3.5-flash-lite`); read `GEMINI_API_KEY` from project Secrets or local server environment at request time, send it only in the API header, and never import the `.server.ts` helper into browser code. Validate every result against the original zod schema; retry Gemini once only for invalid output, never for quota, filters or uncertain transport failures. The optional fallback marker is instructor-only, outside the clinical payload and trainee projection. `AI_FALLBACK_TEST=1` bypasses the gateway only in development, never in production: keeps the main path and trainee privacy unchanged.
- Simulation state lives in the instructor's browser (`src/hooks/use-simulation.ts`); only the trainee view built by `buildTraineeView` in `src/lib/trainee-view.ts` is published, so unrevealed case data never leaves the instructor's device.
- The instructor-only rhythm description drives ECG/pleth paths in `buildTraineeView`; trainee views carry only computed wave paths, never the rhythm text.
- Live ultrasound searches use The POCUS Atlas JSON search in `src/lib/session.server.ts`; validated source/media URLs become neutral-title media with attribution links, revealed only by the instructor.
- Trainee devices read that view by session code through server functions (`src/lib/session.functions.ts`, service-role access to a locked `sim_sessions` table); realtime carries only a data-free "changed" ring, with polling as fallback: no sign-in is needed and nothing is readable without the code.
- Session writes and audio uploads require the host token created with the session (stored hashed); uploaded audio is streamed only by `src/routes/api/public/session-sound.ts` while the published view is playing it, never via storage links: trainees can never alter what others see and a stopped or removed sound is unreachable at once.
- Shared zod schemas and vital-sign rules are in `src/lib/simulation.ts`; AI orchestration in `src/lib/simulation.server.ts` and the Gemini-only helper in `src/lib/gemini-fallback.server.ts`; server functions in `src/lib/simulation.functions.ts`; UI in `src/components/simulation/`; image-source rules in `src/lib/media-sources.ts`.
- Ready-made patient sounds are CDN assets (`src/assets/sounds/*.asset.json`, MP3 so iPhones play them) declared in `src/lib/sound-library.ts` with author, licence and source page; trainees receive only a generic group label plus the credit, so a sound's name never reveals the finding.
- Diagnostic images come only from the verified catalogue in `src/lib/exam-catalog.ts` (model picks ids via a schema enum; Commons images hosted as assets in `src/assets/exams/`, LITFL ECGs loaded from the source): the model can never invent an image address, and trainees get a neutral title while the finding stays with the instructor.
- Turn input is composed by `composeTurn` in `src/lib/quick-actions.ts` into a trainee-visible `action` and an instructor-only `directive`; material for requested exams is planned by `planExamMaterial` in `src/lib/exam-ready.ts`: the instructor's chosen course never reaches trainee devices.
- Session lifetime and upload rules are in `src/lib/session-rules.ts`; every session read, write and audio request filters on the expiry cutoff, and expired sessions are deleted only by the scheduled, secret-authenticated route `src/routes/api/public/cron/cleanup-sessions.ts`: an expired code or host token grants nothing and no public call can trigger deletion.
- Saved cases live in `public.saved_cases`, read and written from the browser client under owner-only RLS (`src/lib/saved-cases.ts`, `src/hooks/use-saved-cases.ts`); sign-in (Lovable broker, buttons in `sign-in-buttons.tsx`) is optional and gates only saving: running a simulation and the trainee screen never require an account.
- Hand-written and saved cases start through `startCase` in `use-simulation.ts` and are validated by `parseStoredCase` in `src/lib/simulation.ts`: they follow the same path as generated cases with no AI call.
- Public example cases live in `public.example_cases`, read-only for visitors through RLS and writable only by the service-role import; `src/lib/example-cases.ts` exposes them with attribution inside the folders of `community-library.tsx`, while adaptation always opens an unsaved copy.
- Public case library (`community_cases` in `case_folders`, `src/lib/community-cases.ts`): RLS allows public read, signed-in insert and admin-only (`has_role`, `user_roles`) update, delete and folders; an insert trigger enforces the cap from `community_cases_limit()`: the browser only mirrors database rules.
- Creator account details are fetched separately through `community_case_creators()` with a database-enforced caller admin check and user-scoped query cache: public case responses never expose creator identities.
- Setting-specific guidelines are appended by `guidelinesFor(setting)` in `src/lib/simulation.server.ts` and the setting travels with every turn and debrief request: prehospital cases apply PHTLS/ITLS/AMLS/ERC throughout, not only at generation.
- Case stages live in the permissive case shape only (`stages` in `clinicalCaseInputSchema`, helpers in `src/lib/case-stages.ts`) and are applied by `applyStage` without an AI call: generated cases keep the strict schema and a stage change is always the instructor's decision.
- The manual-case assistant and stage drafts (`assistCase`, `draftStage`) return a draft that only fills the editor: nothing an AI writes is saved or started without the instructor.
- The ventilator is the only trainee write: `saveTraineeVentilator` accepts bounded settings (`src/lib/ventilator.ts`) by session code only while the published view shows the ventilator, stores them in `sim_sessions.trainee_input` and never touches the view; the instructor polls them with the host token and decides when the patient evolves.
