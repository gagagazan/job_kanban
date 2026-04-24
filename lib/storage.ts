import { getDefaultState, EXPORT_BUNDLE_VERSION } from "@/lib/defaults";
import {
  aiProviderSchema,
  jobCardSchema,
  parseExportBundle,
  preferencesSchema,
  stageConfigSchema,
} from "@/lib/schema";
import type { AppState, ExportBundleV1 } from "@/lib/types";

const STORAGE_KEYS = {
  providers: "job-kanban.providers",
  stages: "job-kanban.stages",
  cards: "job-kanban.cards",
  preferences: "job-kanban.preferences",
} as const;

function readJson(key: string) {
  if (typeof window === "undefined") {
    return null;
  }

  const value = window.localStorage.getItem(key);
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
}

export function loadAppState(): AppState {
  const defaults = getDefaultState();

  const providers = aiProviderSchema.array().safeParse(readJson(STORAGE_KEYS.providers));
  const stages = stageConfigSchema.array().safeParse(readJson(STORAGE_KEYS.stages));
  const cards = jobCardSchema.array().safeParse(readJson(STORAGE_KEYS.cards));
  const preferences = preferencesSchema.safeParse(readJson(STORAGE_KEYS.preferences));

  return {
    providers: providers.success ? providers.data : defaults.providers,
    stages: stages.success ? stages.data : defaults.stages,
    cards: cards.success ? cards.data : defaults.cards,
    preferences: preferences.success ? preferences.data : defaults.preferences,
  };
}

export function persistProviders(value: AppState["providers"]) {
  writeJson(STORAGE_KEYS.providers, value);
}

export function persistStages(value: AppState["stages"]) {
  writeJson(STORAGE_KEYS.stages, value);
}

export function persistCards(value: AppState["cards"]) {
  writeJson(STORAGE_KEYS.cards, value);
}

export function persistPreferences(value: AppState["preferences"]) {
  writeJson(STORAGE_KEYS.preferences, value);
}

export function replacePersistedState(bundle: ExportBundleV1) {
  persistProviders(bundle.providers);
  persistStages(bundle.stages);
  persistCards(bundle.cards);
  persistPreferences(bundle.preferences);
}

export function createExportBundle(state: AppState): ExportBundleV1 {
  return {
    meta: {
      version: EXPORT_BUNDLE_VERSION,
      exportedAt: new Date().toISOString(),
    },
    providers: state.providers,
    stages: state.stages,
    cards: state.cards,
    preferences: state.preferences,
  };
}

export function parseImportText(raw: string) {
  return parseExportBundle(JSON.parse(raw));
}
