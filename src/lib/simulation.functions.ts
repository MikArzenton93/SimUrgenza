import { createServerFn } from "@tanstack/react-start";
import {
  startInputSchema,
  advanceInputSchema,
  debriefInputSchema,
  hintInputSchema,
} from "./simulation";
import {
  generateCase,
  generateTurn,
  generateDebrief,
  generateHint,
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

export const hintSimulation = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => hintInputSchema.parse(d))
  .handler(async ({ data }) => generateHint(data));
