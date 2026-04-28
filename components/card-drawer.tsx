"use client";

import {
  ArrowUpRight,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  Trash2,
  X,
} from "lucide-react";
import { type ClipboardEvent, useEffect, useId, useRef, useState } from "react";

import type { AiProvider, JobCard, StageConfig, StageRecord } from "@/lib/types";
import {
  hasStageRecordContent,
  htmlToMarkdown,
  markdownToSafeHtml,
  plainTextToMarkdown,
} from "@/lib/markdown";
import { cn, formatTimestamp, toTagInput, toTagList } from "@/lib/utils";
import { sanitizeExternalUrl } from "@/lib/urls";

type CardDrawerProps = {
  card: JobCard | null;
  currentStage: StageConfig | null;
  provider: AiProvider | null;
  promptPreview: string;
  selectedStageId: string | null;
  stages: StageConfig[];
  stageRecord: StageRecord | null;
  onClose: () => void;
  onDelete: (cardId: string) => void;
  onCardChange: (
    cardId: string,
    patch: Partial<Omit<JobCard, "id" | "createdAt" | "updatedAt" | "stageRecords">>,
  ) => void;
  onStageSelect: (stageId: string) => void;
  onStageRecordChange: (cardId: string, stageId: string, patch: Partial<StageRecord>) => void;
  onCopyPrompt: (cardId: string, stageId: string) => void;
  onExportMarkdown: (cardId: string) => void;
  onOpenAi: (cardId: string, stageId: string) => void;
};

const inputClassName =
  "w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-line-strong";
const selectClassName =
  "w-full appearance-none rounded-2xl border border-line bg-paper-muted py-3 pl-4 pr-12 text-sm text-ink outline-none transition focus:border-line-strong";
const selectChevronClassName =
  "pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted";
const textareaClassName =
  "min-h-[120px] w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-line-strong";

function RichMarkdownEditor({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastValueRef = useRef(value);
  const [empty, setEmpty] = useState(!value.trim());

  useEffect(() => {
    const editor = editorRef.current;

    if (!editor) {
      return;
    }

    if (lastValueRef.current !== value || editor.innerHTML === "") {
      editor.innerHTML = markdownToSafeHtml(value);
      lastValueRef.current = value;
      setEmpty(!value.trim());
    }
  }, [value]);

  function emit(valueFromEditor: string) {
    lastValueRef.current = valueFromEditor;
    setEmpty(!valueFromEditor.trim());
    onChange(valueFromEditor);
  }

  function emitCurrentEditorValue() {
    const editor = editorRef.current;

    if (!editor) {
      return;
    }

    emit(htmlToMarkdown(editor.innerHTML));
  }

  function insertMarkdown(markdown: string) {
    const editor = editorRef.current;

    if (!editor || !markdown.trim()) {
      return;
    }

    const range = getEditorRange(editor);
    const template = document.createElement("template");
    template.innerHTML = markdownToSafeHtml(markdown);
    const fragment = template.content;
    const lastChild = fragment.lastChild;

    range.deleteContents();
    range.insertNode(fragment);

    if (lastChild) {
      const selection = window.getSelection();
      const nextRange = document.createRange();
      nextRange.setStartAfter(lastChild);
      nextRange.collapse(true);
      selection?.removeAllRanges();
      selection?.addRange(nextRange);
    }

    emitCurrentEditorValue();
  }

  function handlePaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();

    const html = event.clipboardData.getData("text/html");
    const text = event.clipboardData.getData("text/plain");
    const pastedMarkdown = html ? htmlToMarkdown(html) : plainTextToMarkdown(text);

    insertMarkdown(pastedMarkdown);
  }

  return (
    <div className="space-y-2">
      <label
        className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted"
        htmlFor={id}
      >
        {label}
      </label>
      <div className="relative">
        <div
          id={id}
          ref={editorRef}
          aria-label={label}
          aria-multiline="true"
          aria-placeholder={placeholder}
          className={cn(
            "rich-markdown-editor min-h-[120px] w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm leading-6 text-ink outline-none transition focus:border-line-strong",
          )}
          contentEditable
          role="textbox"
          suppressContentEditableWarning
          onInput={emitCurrentEditorValue}
          onPaste={handlePaste}
        />
        {empty ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-4 right-4 top-3 text-sm leading-6 text-muted"
          >
            {placeholder}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function getEditorRange(editor: HTMLElement) {
  const selection = window.getSelection();

  if (selection?.rangeCount) {
    const currentRange = selection.getRangeAt(0);

    if (editor.contains(currentRange.commonAncestorContainer)) {
      return currentRange;
    }
  }

  const range = document.createRange();
  range.selectNodeContents(editor);
  range.collapse(false);
  selection?.removeAllRanges();
  selection?.addRange(range);
  return range;
}

export function CardDrawer({
  card,
  currentStage,
  provider,
  promptPreview,
  selectedStageId,
  stages,
  stageRecord,
  onClose,
  onDelete,
  onCardChange,
  onStageSelect,
  onStageRecordChange,
  onCopyPrompt,
  onExportMarkdown,
  onOpenAi,
}: CardDrawerProps) {
  const open = Boolean(card && currentStage && stageRecord);
  const conversationUrlInputId = useId();
  const safeConversationUrl = stageRecord
    ? sanitizeExternalUrl(stageRecord.conversationUrl)
    : "";

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  return (
    <div
      aria-hidden={!open}
      className={cn(
        "fixed inset-0 z-50 transition",
        open ? "pointer-events-auto bg-black/20" : "pointer-events-none bg-transparent",
      )}
      onClick={onClose}
    >
      <div
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-[760px] flex-col border-l border-line bg-panel-strong shadow-editorial backdrop-blur transition duration-300",
          open ? "translate-x-0" : "translate-x-full",
        )}
        onClick={(event) => event.stopPropagation()}
      >
        {card && currentStage && stageRecord ? (
          <>
            <header className="border-b border-line px-5 py-4 sm:px-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                    Opportunity Detail
                  </p>
                  <h2 className="mt-1 truncate font-display text-3xl leading-tight text-ink">
                    {card.company || "未命名公司"} / {card.role || "未命名岗位"}
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    更新于 {formatTimestamp(card.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink"
                    title="导出 Markdown"
                    aria-label="导出 Markdown"
                    onClick={() => onExportMarkdown(card.id)}
                  >
                    <Download className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink"
                    title="删除卡片"
                    onClick={() => onDelete(card.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink"
                    title="关闭"
                    onClick={onClose}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </header>

            <div className="scroll-thin flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              <section className="mb-6">
                <div className="flex flex-wrap gap-2">
                  {stages.map((stage) => (
                    <button
                      key={stage.id}
                      type="button"
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition",
                        selectedStageId === stage.id
                          ? "border-line-strong bg-paper text-ink"
                          : "border-line bg-paper-muted text-muted hover:text-ink",
                      )}
                      onClick={() => onStageSelect(stage.id)}
                    >
                      {stage.name}
                      {hasStageRecordContent(card.stageRecords[stage.id]) ? (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-accent-teal"
                          title="已有阶段记录"
                        />
                      ) : null}
                    </button>
                  ))}
                </div>
              </section>

              <section className="mb-8 rounded-[24px] border border-line bg-paper-muted px-4 py-4 sm:px-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-2xl text-ink">{currentStage.name}</p>
                    <p className="mt-1 text-sm leading-6 text-muted">
                      {provider ? `打开工具：${provider.name}` : "还没有绑定 AI provider"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-[22px] border border-line bg-panel px-4 py-4">
                  <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                    Prompt预览
                  </p>
                  <textarea
                    className="min-h-[150px] w-full rounded-2xl border border-line bg-paper px-4 py-3 font-mono text-[12px] leading-6 text-ink outline-none"
                    value={promptPreview}
                    readOnly
                  />
                </div>

                <div className="mt-5 grid gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted"
                        htmlFor={conversationUrlInputId}
                      >
                        会话链接
                      </label>
                      {safeConversationUrl ? (
                        <a
                          className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-3 text-sm text-ink transition hover:border-line-strong"
                          href={safeConversationUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          查看会话
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      ) : null}
                    </div>
                    <input
                      id={conversationUrlInputId}
                      className={inputClassName}
                      value={stageRecord.conversationUrl}
                      placeholder="把 AI 对话结果链接贴回这里"
                      onChange={(event) =>
                        onStageRecordChange(card.id, currentStage.id, {
                          conversationUrl: event.target.value,
                        })
                      }
                    />
                  </div>
                  <RichMarkdownEditor
                    label="关键结论"
                    value={stageRecord.takeaways}
                    placeholder="把这一阶段最值得保留的结论写回来。"
                    onChange={(value) =>
                      onStageRecordChange(card.id, currentStage.id, {
                        takeaways: value,
                      })
                    }
                  />
                </div>
              </section>

              <section className="mb-8 grid gap-4 md:grid-cols-2">
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    公司
                  </span>
                  <input
                    className={inputClassName}
                    value={card.company}
                    placeholder="例如 NovaWorks"
                    onChange={(event) =>
                      onCardChange(card.id, { company: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    岗位
                  </span>
                  <input
                    className={inputClassName}
                    value={card.role}
                    placeholder="例如 数据产品分析师"
                    onChange={(event) =>
                      onCardChange(card.id, { role: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    地点
                  </span>
                  <input
                    className={inputClassName}
                    value={card.location}
                    placeholder="城市 / 远程"
                    onChange={(event) =>
                      onCardChange(card.id, { location: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    来源
                  </span>
                  <input
                    className={inputClassName}
                    value={card.source}
                    placeholder="招聘网站 / 作品集 / 内推"
                    onChange={(event) =>
                      onCardChange(card.id, { source: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    优先级
                  </span>
                  <div className="relative">
                    <select
                      className={selectClassName}
                      value={card.priority}
                      onChange={(event) =>
                        onCardChange(card.id, {
                          priority: event.target.value as JobCard["priority"],
                        })
                      }
                    >
                      <option value="high">高优先级</option>
                      <option value="medium">中优先级</option>
                      <option value="low">低优先级</option>
                    </select>
                    <ChevronDown className={selectChevronClassName} />
                  </div>
                </label>
              </section>

              <section className="mb-8 grid gap-4">
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    JD 链接
                  </span>
                  <input
                    className={inputClassName}
                    value={card.jdUrl}
                    placeholder="https://..."
                    onChange={(event) =>
                      onCardChange(card.id, { jdUrl: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    标签
                  </span>
                  <input
                    className={inputClassName}
                    value={toTagInput(card.tags)}
                    placeholder="例如 增长, 数据分析, 英文面试"
                    onChange={(event) =>
                      onCardChange(card.id, { tags: toTagList(event.target.value) })
                    }
                  />
                </label>
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    JD 摘要 / 原文
                  </span>
                  <textarea
                    className={textareaClassName}
                    value={card.jdText}
                    placeholder="把关键 JD 要求、职责或你自己提炼的摘要放在这里。"
                    onChange={(event) =>
                      onCardChange(card.id, { jdText: event.target.value })
                    }
                  />
                </label>
                <label className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    全局备注
                  </span>
                  <textarea
                    className={textareaClassName}
                    value={card.notes}
                    placeholder="记录你对这个岗位的判断、顾虑或已有素材。"
                    onChange={(event) =>
                      onCardChange(card.id, { notes: event.target.value })
                    }
                  />
                </label>
              </section>
            </div>

            <footer className="sticky bottom-0 border-t border-line bg-panel-strong px-5 py-4 sm:px-6">
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-paper px-4 text-sm text-ink transition hover:border-line-strong"
                  onClick={() => onCopyPrompt(card.id, currentStage.id)}
                >
                  <Copy className="h-4 w-4" />
                  复制 Prompt
                </button>
                <button
                  type="button"
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm text-paper transition hover:opacity-90"
                  onClick={() => onOpenAi(card.id, currentStage.id)}
                >
                  <ExternalLink className="h-4 w-4" />
                  打开 AI 页面
                </button>
              </div>
            </footer>
          </>
        ) : null}
      </div>
    </div>
  );
}
