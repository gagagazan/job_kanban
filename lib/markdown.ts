import type { JobCard, StageConfig, StageRecord } from "@/lib/types";
import { sanitizeExternalUrl } from "@/lib/urls";

export type MarkdownSelectionResult = {
  value: string;
  selectionStart: number;
  selectionEnd: number;
};

const textNodeType = 3;
const elementNodeType = 1;

export function hasStageRecordContent(record: StageRecord | null | undefined) {
  return Boolean(
    record?.conversationUrl.trim() ||
      record?.takeaways.trim() ||
      record?.notes.trim(),
  );
}

export function wrapMarkdownSelection({
  value,
  selectionStart,
  selectionEnd,
  prefix,
  suffix = prefix,
  placeholder,
}: {
  value: string;
  selectionStart: number;
  selectionEnd: number;
  prefix: string;
  suffix?: string;
  placeholder: string;
}): MarkdownSelectionResult {
  const start = Math.min(selectionStart, selectionEnd);
  const end = Math.max(selectionStart, selectionEnd);
  const selectedText = value.slice(start, end);
  const innerText = selectedText || placeholder;
  const nextValue = `${value.slice(0, start)}${prefix}${innerText}${suffix}${value.slice(end)}`;
  const nextSelectionStart = start + prefix.length;

  return {
    value: nextValue,
    selectionStart: nextSelectionStart,
    selectionEnd: nextSelectionStart + innerText.length,
  };
}

export function htmlToMarkdown(html: string) {
  if (!html.trim()) {
    return "";
  }

  if (typeof DOMParser === "undefined") {
    return normalizeMarkdown(html.replace(/<[^>]*>/g, ""));
  }

  const document = new DOMParser().parseFromString(html, "text/html");
  return normalizeMarkdown(childrenToMarkdown(document.body, "block"));
}

export function plainTextToMarkdown(text: string) {
  return normalizeMarkdown(text);
}

export function markdownToSafeHtml(markdown: string) {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    const trimmedLine = line.trim();

    if (!trimmedLine) {
      index += 1;
      continue;
    }

    if (trimmedLine.startsWith("```")) {
      const codeLines: string[] = [];
      index += 1;

      while (index < lines.length && !(lines[index] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[index] ?? "");
        index += 1;
      }

      if (index < lines.length) {
        index += 1;
      }

      blocks.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(trimmedLine);

    if (headingMatch) {
      const level = headingMatch[1].length;
      const visualTag = level <= 2 ? "h3" : "h4";
      blocks.push(
        `<${visualTag} data-md-heading-level="${level}">${renderInlineMarkdown(
          headingMatch[2],
        )}</${visualTag}>`,
      );
      index += 1;
      continue;
    }

    if (/^>\s?/.test(trimmedLine)) {
      const quoteLines: string[] = [];

      while (index < lines.length && /^>\s?/.test((lines[index] ?? "").trim())) {
        quoteLines.push((lines[index] ?? "").trim().replace(/^>\s?/, ""));
        index += 1;
      }

      blocks.push(`<blockquote>${markdownToSafeHtml(quoteLines.join("\n"))}</blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(trimmedLine)) {
      const items: string[] = [];

      while (index < lines.length && /^[-*]\s+/.test((lines[index] ?? "").trim())) {
        items.push(
          `<li>${renderInlineMarkdown((lines[index] ?? "").trim().replace(/^[-*]\s+/, ""))}</li>`,
        );
        index += 1;
      }

      blocks.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(trimmedLine)) {
      const items: string[] = [];

      while (index < lines.length && /^\d+\.\s+/.test((lines[index] ?? "").trim())) {
        items.push(
          `<li>${renderInlineMarkdown((lines[index] ?? "").trim().replace(/^\d+\.\s+/, ""))}</li>`,
        );
        index += 1;
      }

      blocks.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    const paragraphLines: string[] = [];

    while (index < lines.length && shouldContinueParagraph(lines[index] ?? "")) {
      paragraphLines.push(lines[index] ?? "");
      index += 1;
    }

    blocks.push(`<p>${paragraphLines.map((item) => renderInlineMarkdown(item)).join("<br />")}</p>`);
  }

  return blocks.join("");
}

export function createMarkdownFilename(card: JobCard) {
  const rawName = `${card.company || "未命名公司"}-${card.role || "未命名岗位"}`;
  const safeName = rawName
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return `${safeName || "job-kanban-card"}.md`;
}

export function buildCardMarkdown(card: JobCard, stages: StageConfig[]) {
  const lines = [
    `# ${card.company || "未命名公司"} / ${card.role || "未命名岗位"}`,
    "",
    `- 公司：${card.company || "未填写"}`,
    `- 岗位：${card.role || "未填写"}`,
    `- 地点：${card.location || "未填写"}`,
    `- 来源：${card.source || "未填写"}`,
    `- 优先级：${priorityLabel(card.priority)}`,
    `- JD 链接：${card.jdUrl || "未填写"}`,
    `- 标签：${card.tags.length > 0 ? card.tags.join(", ") : "无"}`,
    "",
    "## JD 摘要 / 原文",
    "",
    card.jdText.trim() || "未填写",
    "",
    "## 全局备注",
    "",
    card.notes.trim() || "未填写",
    "",
    "---",
    "",
  ];

  const stageSections = stages.flatMap((stage) => {
    const record = card.stageRecords[stage.id];

    if (!hasStageRecordContent(record)) {
      return [];
    }

    const section = [`# ${stage.name}`, ""];

    const conversationUrl = sanitizeExternalUrl(record.conversationUrl);

    if (conversationUrl) {
      section.push(`> 会话链接：[打开会话](${conversationUrl})`, "");
    }

    if (record.takeaways.trim()) {
      section.push("## 关键结论", "", sanitizeMarkdownLinks(record.takeaways.trim()), "");
    }

    if (record.notes.trim()) {
      section.push("## 阶段备注", "", sanitizeMarkdownLinks(record.notes.trim()), "");
    }

    return section;
  });

  if (stageSections.length === 0) {
    lines.push("尚无阶段记录。", "");
  } else {
    lines.push(...stageSections);
  }

  return `${lines.join("\n").trim()}\n`;
}

export function downloadMarkdown(filename: string, content: string) {
  const blob = new Blob([content], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function priorityLabel(priority: JobCard["priority"]) {
  if (priority === "high") {
    return "高优先级";
  }

  if (priority === "low") {
    return "低优先级";
  }

  return "中优先级";
}

function shouldContinueParagraph(line: string) {
  const trimmedLine = line.trim();

  return Boolean(
    trimmedLine &&
      !trimmedLine.startsWith("```") &&
      !/^(#{1,6})\s+/.test(trimmedLine) &&
      !/^>\s?/.test(trimmedLine) &&
      !/^[-*]\s+/.test(trimmedLine) &&
      !/^\d+\.\s+/.test(trimmedLine),
  );
}

function childrenToMarkdown(element: Element, context: "block" | "inline") {
  if (context === "block" && hasOnlyInlineChildren(element)) {
    return Array.from(element.childNodes)
      .map((node) => nodeToMarkdown(node, "inline"))
      .join("")
      .trim();
  }

  return Array.from(element.childNodes)
    .map((node) => nodeToMarkdown(node, context))
    .filter((value) => (context === "block" ? value.trim() : true))
    .join(context === "block" ? "\n\n" : "");
}

function nodeToMarkdown(node: ChildNode, context: "block" | "inline"): string {
  if (node.nodeType === textNodeType) {
    return (node.textContent ?? "").replace(/\s+/g, " ");
  }

  if (node.nodeType !== elementNodeType) {
    return "";
  }

  const element = node as Element;
  const tagName = element.tagName.toLowerCase();

  if (tagName === "br") {
    return "\n";
  }

  if (tagName === "strong" || tagName === "b") {
    return wrapMarkdownInline("**", childrenToMarkdown(element, "inline"));
  }

  if (tagName === "em" || tagName === "i") {
    return wrapMarkdownInline("*", childrenToMarkdown(element, "inline"));
  }

  if (tagName === "del" || tagName === "s" || tagName === "strike") {
    return wrapMarkdownInline("~~", childrenToMarkdown(element, "inline"));
  }

  if (tagName === "code") {
    return wrapMarkdownInline("`", element.textContent ?? "");
  }

  if (tagName === "a") {
    const label = childrenToMarkdown(element, "inline").trim() || element.getAttribute("href") || "";
    const href = sanitizeMarkdownUrl(element.getAttribute("href") ?? "");

    return href ? `[${escapeMarkdownLinkLabel(label)}](${href})` : label;
  }

  if (/^h[1-6]$/.test(tagName)) {
    const explicitLevel = Number(element.getAttribute("data-md-heading-level"));
    const headingLevel = explicitLevel || Number(tagName.replace("h", ""));
    return `${"#".repeat(Math.min(Math.max(headingLevel, 1), 6))} ${childrenToMarkdown(
      element,
      "inline",
    ).trim()}`;
  }

  if (tagName === "blockquote") {
    const content = childrenToMarkdown(element, "block") || childrenToMarkdown(element, "inline");
    return content
      .split("\n")
      .map((line) => (line ? `> ${line}` : ">"))
      .join("\n");
  }

  if (tagName === "ul" || tagName === "ol") {
    return Array.from(element.children)
      .filter((child) => child.tagName.toLowerCase() === "li")
      .map((child, index) => {
        const marker = tagName === "ol" ? `${index + 1}.` : "-";
        return `${marker} ${formatListItemMarkdown(child)}`;
      })
      .join("\n");
  }

  if (tagName === "li") {
    return formatListItemMarkdown(element);
  }

  if (tagName === "pre") {
    return `\`\`\`\n${(element.textContent ?? "").trim()}\n\`\`\``;
  }

  if (tagName === "p") {
    return childrenToMarkdown(element, "inline").trim();
  }

  if (tagName === "img") {
    return element.getAttribute("alt") ?? "";
  }

  if (isBlockElement(tagName)) {
    const blockContent = childrenToMarkdown(element, "block");
    return blockContent || childrenToMarkdown(element, "inline").trim();
  }

  const content = childrenToMarkdown(element, context);
  return context === "block" ? content.trim() : content;
}

function formatListItemMarkdown(element: Element) {
  const content = Array.from(element.childNodes)
    .map((node) => nodeToMarkdown(node, "inline"))
    .join("")
    .trim();

  return content
    .split("\n")
    .map((line, index) => (index === 0 ? line : `  ${line}`))
    .join("\n");
}

function wrapMarkdownInline(marker: string, content: string) {
  const normalizedContent = content.trim();
  return normalizedContent ? `${marker}${normalizedContent}${marker}` : "";
}

function renderInlineMarkdown(value: string) {
  let output = escapeHtml(value);

  output = output.replace(/`([^`]+)`/g, "<code>$1</code>");
  output = output.replace(/\[([^\]]+)]\(([^)]+)\)/g, (_match, label: string, href: string) => {
    const safeHref = sanitizeMarkdownUrl(decodeHtmlEntities(href));
    return safeHref
      ? `<a href="${escapeHtmlAttribute(safeHref)}" target="_blank" rel="noreferrer">${label}</a>`
      : label;
  });
  output = output.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  output = output.replace(/~~([^~]+)~~/g, "<del>$1</del>");
  output = output.replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>");

  return output;
}

function sanitizeMarkdownLinks(markdown: string) {
  return markdown.replace(/\[([^\]]+)]\(([^)]+)\)/g, (_match, label: string, href: string) => {
    const safeHref = sanitizeMarkdownUrl(href);
    return safeHref ? `[${label}](${safeHref})` : label;
  });
}

function sanitizeMarkdownUrl(rawUrl: string) {
  const trimmedUrl = rawUrl.trim();

  if (!trimmedUrl) {
    return null;
  }

  if (trimmedUrl.startsWith("#") || /^\/(?!\/)/.test(trimmedUrl)) {
    return trimmedUrl;
  }

  if (!/^[a-z][a-z\d+.-]*:/i.test(trimmedUrl)) {
    return trimmedUrl;
  }

  try {
    return sanitizeExternalUrl(trimmedUrl) || null;
  } catch {
    return null;
  }
}

function isBlockElement(tagName: string) {
  return [
    "address",
    "article",
    "aside",
    "div",
    "figcaption",
    "figure",
    "footer",
    "header",
    "main",
    "nav",
    "p",
    "section",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "tr",
  ].includes(tagName);
}

function hasOnlyInlineChildren(element: Element) {
  return Array.from(element.childNodes).every((node) => {
    if (node.nodeType === textNodeType) {
      return true;
    }

    if (node.nodeType !== elementNodeType) {
      return false;
    }

    return !isBlockElement((node as Element).tagName.toLowerCase());
  });
}

function normalizeMarkdown(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/\u00a0/g, " ")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function escapeMarkdownLinkLabel(value: string) {
  return value.replace(/]/g, "\\]");
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeHtmlAttribute(value: string) {
  return escapeHtml(value).replace(/`/g, "&#96;");
}

function decodeHtmlEntities(value: string) {
  if (typeof document === "undefined") {
    return value;
  }

  const textarea = document.createElement("textarea");
  textarea.innerHTML = value;
  return textarea.value;
}
