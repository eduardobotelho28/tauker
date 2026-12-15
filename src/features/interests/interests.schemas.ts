import { z } from "zod";
import { INTEREST_IDS } from "@/config/interests";

const interestIdsSchema = z
  .array(z.enum(INTEREST_IDS))
  .max(INTEREST_IDS.length)
  .refine((ids) => new Set(ids).size === ids.length, "Duplicate interests");

export const saveInterestsBodySchema = z.object({ interestIds: interestIdsSchema });

export const interestsResponseSchema = z.object({ interestIds: interestIdsSchema });

export type InterestsResponse = z.infer<typeof interestsResponseSchema>;
