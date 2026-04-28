import { describe, expect, it } from "vitest";

import { DEFAULT_CARDS, DEFAULT_STAGES, createStageRecord } from "@/lib/defaults";
import {
  PROMPT_TEMPLATE_VARIABLES,
  URL_TEMPLATE_EXTRA_VARIABLES,
  URL_TEMPLATE_VARIABLES,
  encodeQueryValues,
  renderAiUrl,
  renderPrompt,
} from "@/lib/templates";

describe("templates", () => {
  it("renders prompt placeholders and keeps missing values empty", () => {
    const stage = DEFAULT_STAGES.find((item) => item.id === "research");
    const card = DEFAULT_CARDS[1];

    expect(stage).toBeTruthy();

    const prompt = renderPrompt(stage!, card, createStageRecord());
    expect(prompt).toContain("公司：Atlas Cloud");
    expect(prompt).toContain("地点：Singapore");
    expect(prompt).toContain("来源：Global Careers");
    expect(prompt).not.toContain("{{");
  });

  it("renders removed takeaways placeholders as empty text", () => {
    const stage = {
      ...DEFAULT_STAGES[0]!,
      promptTemplate: "关键结论：{{takeaways}}。",
    };
    const card = DEFAULT_CARDS[0];

    const prompt = renderPrompt(
      stage,
      card,
      createStageRecord({
        takeaways: "旧结论不会进入模板",
      }),
    );

    expect(prompt).toBe("关键结论：。");
  });

  it("encodes only query values after placeholder replacement", () => {
    const encoded = encodeQueryValues(
      "https://example.com/new?prompt=hello world&stage=JD 解读#keep",
    );

    expect(encoded).toBe(
      "https://example.com/new?prompt=hello%20world&stage=JD%20%E8%A7%A3%E8%AF%BB#keep",
    );
  });

  it("keeps prompt delimiters encoded inside one query value", () => {
    const stage = {
      ...DEFAULT_STAGES[0]!,
      promptTemplate: "请分析 {{company}} #重点 & level=high\nJD：{{jdText}}",
    };
    const card = {
      ...DEFAULT_CARDS[0]!,
      jdText: "增长分析 & SQL #实验 = 优先",
    };
    const url = renderAiUrl(
      "https://example.com/new?prompt={{prompt}}&company={{company}}",
      stage,
      card,
      createStageRecord(),
    );
    const parsedUrl = new URL(url);

    expect([...parsedUrl.searchParams.keys()]).toEqual(["prompt", "company"]);
    expect(parsedUrl.searchParams.get("prompt")).toContain("#重点 & level=high");
    expect(parsedUrl.searchParams.get("prompt")).toContain("SQL #实验 = 优先");
    expect(parsedUrl.searchParams.get("company")).toBe("NovaWorks");
  });

  it("rejects unsafe AI URL templates", () => {
    const stage = DEFAULT_STAGES[0]!;
    const card = DEFAULT_CARDS[0]!;

    expect(renderAiUrl("javascript:alert({{prompt}})", stage, card, createStageRecord())).toBe("");
    expect(renderAiUrl("data:text/html,{{prompt}}", stage, card, createStageRecord())).toBe("");
  });

  it("can inject the full prompt into the URL template", () => {
    const stage = DEFAULT_STAGES.find((item) => item.id === "jd");
    const card = DEFAULT_CARDS[0];
    const url = renderAiUrl(
      "https://example.com/new?prompt={{prompt}}&company={{company}}",
      stage!,
      card,
      card.stageRecords.jd ?? createStageRecord(),
    );

    expect(url).toContain("company=NovaWorks");
    expect(url).toContain("prompt=%E8%AF%B7%E6%8A%8A%E8%BF%99%E4%BB%BD%20JD%20%E6%8B%86%E6%88%90");
  });

  it("renders location and source in URL templates", () => {
    const stage = DEFAULT_STAGES.find((item) => item.id === "research");
    const card = DEFAULT_CARDS[1];
    const url = renderAiUrl(
      "https://example.com/new?location={{location}}&source={{source}}",
      stage!,
      card,
      createStageRecord(),
    );

    expect(url).toContain("location=Singapore");
    expect(url).toContain("source=Global%20Careers");
  });

  it("documents prompt and URL template variables from one source", () => {
    expect(PROMPT_TEMPLATE_VARIABLES.map((variable) => variable.token)).toEqual([
      "{{company}}",
      "{{role}}",
      "{{location}}",
      "{{source}}",
      "{{jdUrl}}",
      "{{jdText}}",
      "{{notes}}",
      "{{stageName}}",
    ]);
    expect(URL_TEMPLATE_EXTRA_VARIABLES).toEqual([
      expect.objectContaining({
        token: "{{prompt}}",
        description: "完整渲染后的 Prompt",
      }),
    ]);
    expect(URL_TEMPLATE_VARIABLES.map((variable) => variable.token)).toContain("{{prompt}}");
    expect(URL_TEMPLATE_VARIABLES.map((variable) => variable.token)).not.toContain(
      "{{takeaways}}",
    );
  });
});
