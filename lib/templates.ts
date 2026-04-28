import type { JobCard, StageConfig, StageRecord } from "@/lib/types";
import { sanitizeExternalUrl } from "@/lib/urls";

type Primitive = string | null | undefined;

type TemplateContext = Record<string, Primitive>;

const PLACEHOLDER_PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*}}/g;

export type TemplateVariable = {
  key: string;
  token: string;
  description: string;
};

export const PROMPT_TEMPLATE_VARIABLES: TemplateVariable[] = [
  {
    key: "company",
    token: "{{company}}",
    description: "公司名称",
  },
  {
    key: "role",
    token: "{{role}}",
    description: "岗位名称",
  },
  {
    key: "location",
    token: "{{location}}",
    description: "地点",
  },
  {
    key: "source",
    token: "{{source}}",
    description: "机会来源",
  },
  {
    key: "jdUrl",
    token: "{{jdUrl}}",
    description: "JD 链接",
  },
  {
    key: "jdText",
    token: "{{jdText}}",
    description: "JD 摘要 / 原文",
  },
  {
    key: "notes",
    token: "{{notes}}",
    description: "全局备注",
  },
  {
    key: "stageName",
    token: "{{stageName}}",
    description: "当前阶段名称",
  },
];

export const URL_TEMPLATE_EXTRA_VARIABLES: TemplateVariable[] = [
  {
    key: "prompt",
    token: "{{prompt}}",
    description: "完整渲染后的 Prompt",
  },
];

export const URL_TEMPLATE_VARIABLES: TemplateVariable[] = [
  ...PROMPT_TEMPLATE_VARIABLES,
  ...URL_TEMPLATE_EXTRA_VARIABLES,
];

export function renderTemplate(template: string, context: TemplateContext) {
  return template.replace(PLACEHOLDER_PATTERN, (_match, key: string) => {
    return context[key] ?? "";
  });
}

export function buildTemplateContext({
  card,
  stage,
  prompt,
}: {
  card: JobCard;
  stage: StageConfig;
  prompt?: string;
}) {
  return {
    company: card.company,
    role: card.role,
    location: card.location,
    source: card.source,
    jdUrl: card.jdUrl,
    jdText: card.jdText,
    notes: card.notes,
    stageName: stage.name,
    prompt,
  };
}

export function renderPrompt(stage: StageConfig, card: JobCard, stageRecord: StageRecord) {
  void stageRecord;
  return renderTemplate(stage.promptTemplate, buildTemplateContext({ card, stage }));
}

export function encodeQueryValues(url: string) {
  try {
    return new URL(url.trim()).toString();
  } catch {
    return url.trim();
  }
}

export function renderAiUrl(
  template: string,
  stage: StageConfig,
  card: JobCard,
  stageRecord: StageRecord,
) {
  if (!template.trim()) {
    return "";
  }

  const prompt = renderPrompt(stage, card, stageRecord);
  const raw = renderUrlTemplate(
    template,
    buildTemplateContext({
      card,
      stage,
      prompt,
    }),
  );

  return sanitizeExternalUrl(encodeQueryValues(raw));
}

function renderUrlTemplate(template: string, context: TemplateContext) {
  return template.replace(PLACEHOLDER_PATTERN, (_match, key: string) => {
    return encodeURIComponent(context[key] ?? "");
  });
}
