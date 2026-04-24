import { clsx, type ClassValue } from "clsx";

import type { JobCard, StageConfig, StageRecord } from "@/lib/types";

export type StageTone = {
  line: string;
  wash: string;
  accent: string;
  chip: string;
};

export const STAGE_TONES: Record<string, StageTone> = {
  opportunity: {
    line: "rgba(35, 93, 99, 0.32)",
    wash: "rgba(35, 93, 99, 0.08)",
    accent: "#235d63",
    chip: "rgba(35, 93, 99, 0.14)",
  },
  research: {
    line: "rgba(111, 73, 43, 0.28)",
    wash: "rgba(193, 151, 92, 0.1)",
    accent: "#7e5528",
    chip: "rgba(193, 151, 92, 0.18)",
  },
  jd: {
    line: "rgba(110, 81, 146, 0.26)",
    wash: "rgba(110, 81, 146, 0.08)",
    accent: "#6e5192",
    chip: "rgba(110, 81, 146, 0.16)",
  },
  resume: {
    line: "rgba(18, 98, 72, 0.24)",
    wash: "rgba(18, 98, 72, 0.08)",
    accent: "#126248",
    chip: "rgba(18, 98, 72, 0.14)",
  },
  outreach: {
    line: "rgba(141, 81, 50, 0.3)",
    wash: "rgba(141, 81, 50, 0.08)",
    accent: "#8d5132",
    chip: "rgba(141, 81, 50, 0.16)",
  },
  interview: {
    line: "rgba(144, 60, 88, 0.28)",
    wash: "rgba(144, 60, 88, 0.08)",
    accent: "#903c58",
    chip: "rgba(144, 60, 88, 0.16)",
  },
  practice: {
    line: "rgba(13, 83, 115, 0.28)",
    wash: "rgba(13, 83, 115, 0.08)",
    accent: "#0d5373",
    chip: "rgba(13, 83, 115, 0.16)",
  },
  done: {
    line: "rgba(86, 97, 117, 0.28)",
    wash: "rgba(86, 97, 117, 0.08)",
    accent: "#566175",
    chip: "rgba(86, 97, 117, 0.16)",
  },
};

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function createId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return `id-${Date.now()}-${Math.round(Math.random() * 100_000)}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getStageTone(stageId: string): StageTone {
  return STAGE_TONES[stageId] ?? STAGE_TONES.opportunity;
}

export function formatTimestamp(value: string | null | undefined) {
  if (!value) {
    return "—";
  }

  return new Intl.DateTimeFormat("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function toTagList(value: string) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function toTagInput(tags: string[]) {
  return tags.join(", ");
}

export function ensureStageRecord(
  card: JobCard,
  stageId: string,
  fallback: StageRecord,
) {
  return card.stageRecords[stageId] ?? fallback;
}

export function resequenceStages(stages: StageConfig[]) {
  return stages.map((stage, index) => ({
    ...stage,
    order: index,
  }));
}
