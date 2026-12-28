import { createServerFn } from "@tanstack/react-start";
import {
  startInputSchema,
  advanceInputSchema,
  debriefInputSchema,
  caseAssistInputSchema,
  stageDraftInputSchema,
} from "./simulation";
import {
  generateCase,
  generateTurn,
  generateDebrief,
  assistCase,
  draftStage,
} from "./simulation.server";

export const startSimulation = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => startInputSchema.parse(d))
  .handler(async ({ data }) => generateCase(data));

export const advanceSimulation = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => advanceInputSchema.parse(d))
  .handler(async ({ data }) => generateTurn(data));

export const debriefSimulation = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => debriefInputSchema.parse(d))
  .handler(async ({ data }) => generateDebrief(data));

export const assistCaseDraft = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => caseAssistInputSchema.parse(d))
  .handler(async ({ data }) => assistCase(data));

export const draftCaseStage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => stageDraftInputSchema.parse(d))
  .handler(async ({ data }) => draftStage(data));
