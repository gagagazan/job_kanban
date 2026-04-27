"use client";

import {
  ArrowDown,
  ArrowUp,
  Braces,
  ChevronDown,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  PROMPT_TEMPLATE_VARIABLES,
  URL_TEMPLATE_EXTRA_VARIABLES,
} from "@/lib/templates";
import type { AiProvider, Preferences, StageConfig, ThemeMode } from "@/lib/types";
import { cn } from "@/lib/utils";

type SettingsPanelProps = {
  open: boolean;
  preferences: Preferences;
  providers: AiProvider[];
  stages: StageConfig[];
  onAddProvider: () => void;
  onAddStage: () => void;
  onClose: () => void;
  onExport: () => void;
  onImportClick: () => void;
  onMoveStage: (stageId: string, direction: "up" | "down") => void;
  onRemoveProvider: (providerId: string) => void;
  onRemoveStage: (stageId: string) => void;
  onReset: () => void;
  onSetTheme: (theme: ThemeMode) => void;
  onUpdateProvider: (providerId: string, patch: Partial<AiProvider>) => void;
  onUpdateStage: (stageId: string, patch: Partial<StageConfig>) => void;
};

const inputClassName =
  "w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-line-strong";
const selectClassName =
  "w-full appearance-none rounded-2xl border border-line bg-paper-muted py-3 pl-4 pr-12 text-sm text-ink outline-none transition focus:border-line-strong";
const selectChevronClassName =
  "pointer-events-none absolute right-5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted";

export function SettingsPanel({
  open,
  preferences,
  providers,
  stages,
  onAddProvider,
  onAddStage,
  onClose,
  onExport,
  onImportClick,
  onMoveStage,
  onRemoveProvider,
  onRemoveStage,
  onReset,
  onSetTheme,
  onUpdateProvider,
  onUpdateStage,
}: SettingsPanelProps) {
  const [expandedVariableStageIds, setExpandedVariableStageIds] = useState<Set<string>>(
    () => new Set(),
  );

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

  function toggleVariableHint(stageId: string) {
    setExpandedVariableStageIds((current) => {
      const next = new Set(current);

      if (next.has(stageId)) {
        next.delete(stageId);
      } else {
        next.add(stageId);
      }

      return next;
    });
  }

  return (
    <div
      aria-hidden={!open}
      className={cn(
        "fixed inset-0 z-40 transition",
        open ? "pointer-events-auto bg-black/15" : "pointer-events-none bg-transparent",
      )}
      onClick={onClose}
    >
      <aside
        className={cn(
          "absolute inset-y-0 left-0 flex h-full w-full max-w-[820px] flex-col border-r border-line bg-panel-strong shadow-editorial backdrop-blur transition duration-300",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="border-b border-line px-5 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                Settings
              </p>
              <h2 className="mt-1 font-display text-3xl text-ink">配置与模板</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                所有修改都会自动保存在当前浏览器。导出 JSON 后，可以在别的设备导入整包恢复。
              </p>
            </div>
            <button
              type="button"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink"
              onClick={onClose}
              title="关闭设置"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <section className="mb-8 rounded-[24px] border border-line bg-paper-muted px-4 py-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-2xl text-ink">板面偏好</p>
              </div>
            </div>
            <div className="grid gap-4">
              <label className="space-y-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                  Theme
                </span>
                <div className="relative">
                  <select
                    className={selectClassName}
                    value={preferences.theme}
                    onChange={(event) => onSetTheme(event.target.value as ThemeMode)}
                  >
                    <option value="paper">Paper</option>
                    <option value="night">Night</option>
                  </select>
                  <ChevronDown className={selectChevronClassName} />
                </div>
              </label>
            </div>
          </section>

          <section className="mb-8 rounded-[24px] border border-line bg-paper-muted px-4 py-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-2xl text-ink">阶段模板</p>
                <p className="mt-1 text-sm text-muted">
                  这里决定每一列的名字、顺序、Prompt 模板和打开哪个 AI 工具。
                </p>
              </div>
              <button
                type="button"
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full border border-line bg-panel px-4 text-sm text-ink transition hover:border-line-strong"
                onClick={onAddStage}
              >
                <Plus className="h-4 w-4" />
                新增阶段
              </button>
            </div>
            <div className="space-y-5">
              {stages.map((stage, index) => {
                const variableHintId = `template-variables-${stage.id}`;
                const promptTemplateId = `prompt-template-${stage.id}`;
                const variableHintOpen = expandedVariableStageIds.has(stage.id);

                return (
                  <div
                    key={stage.id}
                    className="rounded-[22px] border border-line bg-panel px-4 py-4"
                  >
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <input
                          className={cn(inputClassName, "font-display text-xl")}
                          value={stage.name}
                          onChange={(event) =>
                            onUpdateStage(stage.id, { name: event.target.value })
                          }
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink disabled:opacity-35"
                          onClick={() => onMoveStage(stage.id, "up")}
                          disabled={index === 0}
                          title="上移阶段"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink disabled:opacity-35"
                          onClick={() => onMoveStage(stage.id, "down")}
                          disabled={index === stages.length - 1}
                          title="下移阶段"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink disabled:opacity-35"
                          aria-label={`删除阶段：${stage.name}`}
                          onClick={() => onRemoveStage(stage.id)}
                          disabled={stages.length <= 1}
                          title="删除阶段"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mb-4">
                      <label className="space-y-2">
                        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                          Provider
                        </span>
                        <div className="relative">
                          <select
                            className={selectClassName}
                            value={stage.defaultProviderId}
                            onChange={(event) =>
                              onUpdateStage(stage.id, {
                                defaultProviderId: event.target.value,
                              })
                            }
                          >
                            {providers.map((provider) => (
                              <option key={provider.id} value={provider.id}>
                                {provider.name}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className={selectChevronClassName} />
                        </div>
                      </label>
                    </div>

                    <div className="grid gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted"
                            htmlFor={promptTemplateId}
                          >
                            Prompt Template
                          </label>
                          <button
                            type="button"
                            className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-paper-muted px-3 text-xs text-muted transition hover:border-line-strong hover:text-ink"
                            aria-controls={variableHintId}
                            aria-expanded={variableHintOpen}
                            aria-label={`${stage.name} 模板变量`}
                            onClick={() => toggleVariableHint(stage.id)}
                          >
                            <Braces className="h-3.5 w-3.5" />
                            变量
                            <ChevronDown
                              className={cn(
                                "h-3.5 w-3.5 transition",
                                variableHintOpen && "rotate-180",
                              )}
                            />
                          </button>
                        </div>
                        {variableHintOpen ? (
                          <div
                            id={variableHintId}
                            className="rounded-2xl border border-line bg-paper-muted px-3 py-3"
                          >
                            <p className="mb-2 text-sm text-muted">
                              Prompt Template 可用变量
                            </p>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {PROMPT_TEMPLATE_VARIABLES.map((variable) => (
                                <div
                                  key={variable.key}
                                  className="rounded-xl border border-line bg-panel px-3 py-2"
                                >
                                  <code className="font-mono text-xs text-ink">
                                    {variable.token}
                                  </code>
                                  <p className="mt-1 text-xs leading-5 text-muted">
                                    {variable.description}
                                  </p>
                                </div>
                              ))}
                            </div>
                            <div className="mt-3 rounded-xl border border-dashed border-line px-3 py-2">
                              <p className="text-xs leading-5 text-muted">
                                URL Override / Provider URL 额外可用：
                                {URL_TEMPLATE_EXTRA_VARIABLES.map((variable) => (
                                  <span key={variable.key}>
                                    {" "}
                                    <code className="font-mono text-ink">
                                      {variable.token}
                                    </code>
                                    （{variable.description}）
                                  </span>
                                ))}
                              </p>
                            </div>
                          </div>
                        ) : null}
                        <textarea
                          id={promptTemplateId}
                          className="min-h-[180px] w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-line-strong"
                          value={stage.promptTemplate}
                          onChange={(event) =>
                            onUpdateStage(stage.id, {
                              promptTemplate: event.target.value,
                            })
                          }
                        />
                      </div>
                      <label className="space-y-2">
                        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                          URL Override
                        </span>
                        <textarea
                          className="min-h-[96px] w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-line-strong"
                          value={stage.urlTemplate}
                          placeholder="留空时回退到 provider 的默认链接；也可以写带 {{prompt}} 的 URL。"
                          onChange={(event) =>
                            onUpdateStage(stage.id, {
                              urlTemplate: event.target.value,
                            })
                          }
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mb-8 rounded-[24px] border border-line bg-paper-muted px-4 py-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-2xl text-ink">AI Providers</p>
                <p className="mt-1 text-sm text-muted">
                  复用常用工具入口；阶段可以覆盖这里的 URL 模板。
                </p>
              </div>
              <button
                type="button"
                className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-panel px-4 text-sm text-ink transition hover:border-line-strong"
                onClick={onAddProvider}
              >
                <Plus className="h-4 w-4" />
                新增 provider
              </button>
            </div>
            <div className="space-y-5">
              {providers.map((provider) => (
                <div
                  key={provider.id}
                  className="rounded-[22px] border border-line bg-panel px-4 py-4"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="grid min-w-0 flex-1 gap-4 md:grid-cols-2">
                      <input
                        className={inputClassName}
                        value={provider.name}
                        placeholder="Provider 名称"
                        onChange={(event) =>
                          onUpdateProvider(provider.id, { name: event.target.value })
                        }
                      />
                      <input
                        className={inputClassName}
                        value={provider.description}
                        placeholder="描述，例如 'Claude 首页 / 自定义 URL'"
                        onChange={(event) =>
                          onUpdateProvider(provider.id, {
                            description: event.target.value,
                          })
                        }
                      />
                    </div>
                    <button
                      type="button"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink"
                      title="删除 provider"
                      onClick={() => onRemoveProvider(provider.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    className="min-h-[96px] w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-line-strong"
                    value={provider.urlTemplate}
                    placeholder="例如 https://example.com/new?prompt={{prompt}}"
                    onChange={(event) =>
                      onUpdateProvider(provider.id, {
                        urlTemplate: event.target.value,
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[24px] border border-line bg-paper-muted px-4 py-4">
            <div className="mb-4">
              <p className="font-display text-2xl text-ink">导入 / 导出</p>
              <p className="mt-1 text-sm text-muted">
                导入成功后会直接覆盖本地浏览器数据。
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-panel px-4 text-sm text-ink transition hover:border-line-strong"
                onClick={onExport}
              >
                <Download className="h-4 w-4" />
                导出 JSON
              </button>
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-line bg-panel px-4 text-sm text-ink transition hover:border-line-strong"
                onClick={onImportClick}
              >
                <Upload className="h-4 w-4" />
                导入 JSON
              </button>
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm text-paper transition hover:opacity-90"
                onClick={onReset}
              >
                <RotateCcw className="h-4 w-4" />
                恢复示例数据
              </button>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
