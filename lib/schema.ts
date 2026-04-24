import { z } from "zod";

import { EXPORT_BUNDLE_VERSION } from "@/lib/defaults";

export const stageRecordSchema = z.object({
  conversationUrl: z.string(),
  takeaways: z.string(),
  notes: z.string(),
  lastCopiedAt: z.string().nullable(),
  lastOpenedAt: z.string().nullable(),
});

export const jobCardSchema = z.object({
  id: z.string(),
  company: z.string(),
  role: z.string(),
  jdUrl: z.string(),
  jdText: z.string(),
  source: z.string(),
  location: z.string(),
  priority: z.enum(["high", "medium", "low"]),
  tags: z.array(z.string()),
  notes: z.string(),
  currentStageId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  stageRecords: z.record(z.string(), stageRecordSchema),
});

export const stageConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number(),
  promptTemplate: z.string(),
  urlTemplate: z.string(),
  defaultProviderId: z.string(),
  enabled: z.boolean(),
});

export const aiProviderSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  urlTemplate: z.string(),
});

export const preferencesSchema = z.object({
  theme: z.enum(["paper", "night"]),
  compactMode: z.boolean(),
  lastOpenedCardId: z.string().nullable(),
});

export const exportBundleSchema = z.object({
  meta: z.object({
    version: z.literal(EXPORT_BUNDLE_VERSION),
    exportedAt: z.string(),
  }),
  providers: z.array(aiProviderSchema),
  stages: z.array(stageConfigSchema),
  cards: z.array(jobCardSchema),
  preferences: preferencesSchema,
});

export function parseExportBundle(value: unknown) {
  return exportBundleSchema.parse(value);
}
