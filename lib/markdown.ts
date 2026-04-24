import type { JobCard, StageConfig, StageRecord } from "@/lib/types";

export type MarkdownSelectionResult = {
  value: string;
  selectionStart: number;
  selectionEnd: number;
};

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

    if (record.conversationUrl.trim()) {
      section.push(`> 会话链接：[打开会话](${record.conversationUrl.trim()})`, "");
    }

    if (record.takeaways.trim()) {
      section.push("## 关键结论", "", record.takeaways.trim(), "");
    }

    if (record.notes.trim()) {
      section.push("## 阶段备注", "", record.notes.trim(), "");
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
