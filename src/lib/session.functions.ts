import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isLitflUrl } from "./media-sources";
import { AUDIO_EXTENSIONS } from "./session-rules";
import { traineeViewSchema } from "./trainee-view";
import { ventilatorSettingsSchema } from "./ventilator";
import {
  createSession,
  createSoundUpload,
  findLitflImages,
  searchPocusUltrasound,
  deleteSound,
  publishView,
  readView,
  readTraineeVentilator,
  saveTraineeVentilator,
} from "./session.server";

const codeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{6}$/);
const hostSchema = z.object({ code: codeSchema, hostToken: z.string().regex(/^[a-f0-9]{64}$/) });

export const createSimSession = createServerFn({ method: "POST" }).handler(async () =>
  createSession(),
);

export const publishTraineeView = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    hostSchema.extend({ view: traineeViewSchema.nullable() }).parse(d),
  )
  .handler(async ({ data }) => publishView(data.code, data.hostToken, data.view));

export const getTraineeView = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ code: codeSchema }).parse(d))
  .handler(async ({ data }) => readView(data.code));

export const requestSoundUpload = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    hostSchema.extend({ extension: z.enum(AUDIO_EXTENSIONS) }).parse(d),
  )
  .handler(async ({ data }) => createSoundUpload(data.code, data.hostToken, data.extension));

export const removeSoundUpload = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => hostSchema.extend({ url: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => deleteSound(data.code, data.hostToken, data.url));

export const searchUltrasoundImages = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ query: z.string().trim().min(2).max(120) }).parse(d),
  )
  .handler(async ({ data }) => searchPocusUltrasound(data.query));

export const searchLitflPage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ url: z.string().max(500).refine(isLitflUrl) }).parse(d),
  )
  .handler(async ({ data }) => findLitflImages(data.url));

/** I simulanti inviano le impostazioni del ventilatore: accettate solo mentre il docente lo mostra. */
export const submitVentilatorSettings = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ code: codeSchema, settings: ventilatorSettingsSchema }).parse(d),
  )
  .handler(async ({ data }) => saveTraineeVentilator(data.code, data.settings));

export const getTraineeVentilator = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => hostSchema.parse(d))
  .handler(async ({ data }) => readTraineeVentilator(data.code, data.hostToken));
