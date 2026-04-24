import type { JobCard, StageConfig, StageRecord } from "@/lib/types";

type Primitive = string | null | undefined;

type TemplateContext = Record<string, Primitive>;

const PLACEHOLDER_PATTERN = /\{\{\s*([a-zA-Z0-9_]+)\s*}}/g;

export function renderTemplate(template: string, context: TemplateContext) {
  return template.replace(PLACEHOLDER_PATTERN, (_match, key: string) => {
    return context[key] ?? "";
  });
}

export function buildTemplateContext({
  card,
  stage,
  stageRecord,
  prompt,
}: {
  card: JobCard;
  stage: StageConfig;
  stageRecord: StageRecord;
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
    takeaways: stageRecord.takeaways,
    prompt,
  };
}

export function renderPrompt(stage: StageConfig, card: JobCard, stageRecord: StageRecord) {
  return renderTemplate(stage.promptTemplate, buildTemplateContext({ card, stage, stageRecord }));
}

export function encodeQueryValues(url: string) {
  const [withoutHash, hash = ""] = url.split("#");
  const [base, query = ""] = withoutHash.split("?");

  if (!query) {
    return url;
  }

  const encodedQuery = query
    .split("&")
    .map((segment) => {
      if (!segment) {
        return "";
      }

      const hasEquals = segment.includes("=");
      if (!hasEquals) {
        return segment;
      }

      const [key, value = ""] = segment.split("=");
      return `${key}=${encodeURIComponent(value)}`;
    })
    .join("&");

  return `${base}?${encodedQuery}${hash ? `#${hash}` : ""}`;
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
  const raw = renderTemplate(
    template,
    buildTemplateContext({
      card,
      stage,
      stageRecord,
      prompt,
    }),
  );

  return encodeQueryValues(raw);
}
