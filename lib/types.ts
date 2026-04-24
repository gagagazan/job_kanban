export type Priority = "high" | "medium" | "low";
export type ThemeMode = "paper" | "night";

export type StageRecord = {
  conversationUrl: string;
  takeaways: string;
  notes: string;
  lastCopiedAt: string | null;
  lastOpenedAt: string | null;
};

export type JobCard = {
  id: string;
  company: string;
  role: string;
  jdUrl: string;
  jdText: string;
  source: string;
  location: string;
  priority: Priority;
  tags: string[];
  notes: string;
  currentStageId: string;
  createdAt: string;
  updatedAt: string;
  stageRecords: Record<string, StageRecord>;
};

export type StageConfig = {
  id: string;
  name: string;
  order: number;
  promptTemplate: string;
  urlTemplate: string;
  defaultProviderId: string;
  enabled: boolean;
};

export type AiProvider = {
  id: string;
  name: string;
  description: string;
  urlTemplate: string;
};

export type Preferences = {
  theme: ThemeMode;
  compactMode: boolean;
  lastOpenedCardId: string | null;
};

export type ExportBundleV1 = {
  meta: {
    version: "1";
    exportedAt: string;
  };
  providers: AiProvider[];
  stages: StageConfig[];
  cards: JobCard[];
  preferences: Preferences;
};

export type AppState = {
  providers: AiProvider[];
  stages: StageConfig[];
  cards: JobCard[];
  preferences: Preferences;
};
