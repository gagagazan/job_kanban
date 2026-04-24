import { describe, expect, it } from "vitest";

import { DEFAULT_STAGES, createStageRecord, getDefaultState } from "@/lib/defaults";
import {
  buildCardMarkdown,
  createMarkdownFilename,
  hasStageRecordContent,
  wrapMarkdownSelection,
} from "@/lib/markdown";

describe("markdown helpers", () => {
  it("wraps selected markdown text", () => {
    const result = wrapMarkdownSelection({
      value: "阶段总结",
      selectionStart: 0,
      selectionEnd: 4,
      prefix: "**",
      placeholder: "粗体",
    });

    expect(result.value).toBe("**阶段总结**");
    expect(result.selectionStart).toBe(2);
    expect(result.selectionEnd).toBe(6);
  });

  it("inserts placeholder markdown when there is no selection", () => {
    const result = wrapMarkdownSelection({
      value: "备注：",
      selectionStart: 3,
      selectionEnd: 3,
      prefix: "~~",
      placeholder: "删除线",
    });

    expect(result.value).toBe("备注：~~删除线~~");
    expect(result.selectionStart).toBe(5);
    expect(result.selectionEnd).toBe(8);
  });

  it("detects meaningful stage record content", () => {
    expect(hasStageRecordContent(createStageRecord())).toBe(false);
    expect(
      hasStageRecordContent(
        createStageRecord({
          takeaways: "  有结论  ",
        }),
      ),
    ).toBe(true);
  });

  it("builds a single-card markdown export and skips empty stages", () => {
    const card = {
      ...getDefaultState().cards[0],
      stageRecords: {
        opportunity: createStageRecord({
          conversationUrl: "https://chat.example.com/1",
          takeaways: "**值得投**",
          notes: "补齐 SQL 案例。",
        }),
        jd: createStageRecord(),
      },
    };

    const markdown = buildCardMarkdown(card, DEFAULT_STAGES);

    expect(markdown).toContain("# ByteDance / 数据产品分析师");
    expect(markdown).toContain("# 机会池");
    expect(markdown).toContain("## 关键结论");
    expect(markdown).toContain("**值得投**");
    expect(markdown).toContain("## 阶段备注");
    expect(markdown).toContain("补齐 SQL 案例。");
    expect(markdown).toContain("> 会话链接：[打开会话](https://chat.example.com/1)");
    expect(markdown).not.toContain("# JD解读");
  });

  it("creates a safe markdown filename", () => {
    const filename = createMarkdownFilename({
      ...getDefaultState().cards[0],
      company: "A/B:Team",
      role: "PM*Lead?",
    });

    expect(filename).toBe("A-B-Team-PM-Lead.md");
  });
});
