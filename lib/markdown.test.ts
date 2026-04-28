import { describe, expect, it } from "vitest";

import { DEFAULT_STAGES, createStageRecord, getDefaultState } from "@/lib/defaults";
import {
  buildCardMarkdown,
  createMarkdownFilename,
  hasStageRecordContent,
  htmlToMarkdown,
  markdownToSafeHtml,
  plainTextToMarkdown,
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

    expect(markdown).toContain("# NovaWorks / 数据产品分析师");
    expect(markdown).toContain("# 机会池");
    expect(markdown).toContain("## 关键结论");
    expect(markdown).toContain("**值得投**");
    expect(markdown).toContain("## 阶段备注");
    expect(markdown).toContain("补齐 SQL 案例。");
    expect(markdown).toContain("> 会话链接：[打开会话](https://chat.example.com/1)");
    expect(markdown).not.toContain("# JD解读");
  });

  it("omits unsafe conversation links and strips unsafe markdown links from exports", () => {
    const card = {
      ...getDefaultState().cards[0],
      stageRecords: {
        opportunity: createStageRecord({
          conversationUrl: "javascript:alert(1)",
          takeaways: "[安全链接](https://example.com) [危险链接](data:text/html,1)",
          notes: "[邮件](mailto:hello@example.com) [脚本](javascript:alert(1))",
        }),
      },
    };

    const markdown = buildCardMarkdown(card, DEFAULT_STAGES);

    expect(markdown).not.toContain("会话链接");
    expect(markdown).toContain("[安全链接](https://example.com)");
    expect(markdown).toContain("[邮件](mailto:hello@example.com)");
    expect(markdown).toContain("危险链接");
    expect(markdown).toContain("脚本");
    expect(markdown).not.toContain("javascript:");
    expect(markdown).not.toContain("data:text/html");
  });

  it("creates a safe markdown filename", () => {
    const filename = createMarkdownFilename({
      ...getDefaultState().cards[0],
      company: "A/B:Team",
      role: "PM*Lead?",
    });

    expect(filename).toBe("A-B-Team-PM-Lead.md");
  });

  it("converts common rich HTML into markdown", () => {
    const markdown = htmlToMarkdown(
      '<p><strong>重点</strong> <em>补充</em> <a href="https://example.com">链接</a></p><ul><li>条目</li></ul>',
    );

    expect(markdown).toBe("**重点** *补充* [链接](https://example.com)\n\n- 条目");
  });

  it("keeps plain text paste line breaks", () => {
    expect(plainTextToMarkdown("第一行\r\n第二行\n\n第三行")).toBe(
      "第一行\n第二行\n\n第三行",
    );
  });

  it("falls unsupported styled HTML back to text", () => {
    expect(htmlToMarkdown('<span style="color:red;font-size:32px">只保留文字</span>')).toBe(
      "只保留文字",
    );
  });

  it("filters unsafe link protocols when converting and rendering", () => {
    expect(htmlToMarkdown('<a href="javascript:alert(1)">危险链接</a>')).toBe("危险链接");

    const html = markdownToSafeHtml("[危险链接](javascript:alert(1))");
    expect(html).toContain("危险链接");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("<a ");
  });
});
