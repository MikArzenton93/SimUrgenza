import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { searchClinicalImages } from "./clinical-image-search.server";

export const findClinicalImages = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ query: z.string().trim().min(2).max(120), kind: z.enum(["ecg", "ecografia"]) }).parse(data))
  .handler(async ({ data }) => searchClinicalImages(data.query, data.kind));
