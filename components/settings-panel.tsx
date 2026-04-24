"use client";

import {
  ArrowDown,
  ArrowUp,
  Download,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from "lucide-react";

import type { AiProvider, Preferences, StageConfig, ThemeMode } from "@/lib/types";
import { cn } from "@/lib/utils";

type SettingsPanelProps = {
  compactMode: boolean;
  open: boolean;
  preferences: Preferences;
  providers: AiProvider[];
  stages: StageConfig[];
  onAddProvider: () => void;
  onClose: () => void;
  onExport: () => void;
  onImportClick: () => void;
  onMoveStage: (stageId: string, direction: "up" | "down") => void;
  onRemoveProvider: (providerId: string) => void;
  onReset: () => void;
  onSetCompactMode: (compactMode: boolean) => void;
  onSetTheme: (theme: ThemeMode) => void;
  onUpdateProvider: (providerId: string, patch: Partial<AiProvider>) => void;
  onUpdateStage: (stageId: string, patch: Partial<StageConfig>) => void;
};

const inputClassName =
  "w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-line-strong";

export function SettingsPanel({
  compactMode,
  open,
  preferences,
  providers,
  stages,
  onAddProvider,
  onClose,
  onExport,
  onImportClick,
  onMoveStage,
  onRemoveProvider,
  onReset,
  onSetCompactMode,
  onSetTheme,
  onUpdateProvider,
  onUpdateStage,
}: SettingsPanelProps) {
  return (
    <div
      className={cn(
        "fixed inset-0 z-40 transition",
        open ? "pointer-events-auto bg-black/15" : "pointer-events-none bg-transparent",
      )}
    >
      <aside
        className={cn(
          "absolute inset-y-0 left-0 flex h-full w-full max-w-[820px] flex-col border-r border-line bg-panel-strong shadow-editorial backdrop-blur transition duration-300",
          open ? "translate-x-0" : "-translate-x-full",
        )}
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
                <p className="mt-1 text-sm text-muted">主题和密度会同步进导出文件。</p>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                  Theme
                </span>
                <select
                  className={inputClassName}
                  value={preferences.theme}
                  onChange={(event) => onSetTheme(event.target.value as ThemeMode)}
                >
                  <option value="paper">Paper</option>
                  <option value="night">Night</option>
                </select>
              </label>
              <label className="flex items-center justify-between rounded-2xl border border-line bg-panel px-4 py-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                    Compact Mode
                  </p>
                  <p className="mt-1 text-sm text-muted">让卡片更紧凑，适合同时看更多岗位。</p>
                </div>
                <button
                  type="button"
                  className={cn(
                    "relative inline-flex h-7 w-14 items-center rounded-full transition",
                    compactMode ? "bg-ink" : "bg-paper-strong",
                  )}
                  onClick={() => onSetCompactMode(!compactMode)}
                  aria-label="切换紧凑模式"
                >
                  <span
                    className={cn(
                      "absolute h-5 w-5 rounded-full bg-white transition",
                      compactMode ? "left-8" : "left-1",
                    )}
                  />
                </button>
              </label>
            </div>
          </section>

          <section className="mb-8 rounded-[24px] border border-line bg-paper-muted px-4 py-4">
            <div className="mb-4">
              <p className="font-display text-2xl text-ink">阶段模板</p>
              <p className="mt-1 text-sm text-muted">
                这里决定每一列的名字、顺序、Prompt 模板和打开哪个 AI 工具。
              </p>
            </div>
            <div className="space-y-5">
              {stages.map((stage, index) => (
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
                    </div>
                  </div>

                  <div className="mb-4 grid gap-4 md:grid-cols-[1fr_160px]">
                    <label className="space-y-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                        Provider
                      </span>
                      <select
                        className={inputClassName}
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
                    </label>
                    <label className="flex items-center justify-between rounded-2xl border border-line bg-panel px-4 py-4">
                      <div>
                        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                          Enabled
                        </p>
                        <p className="mt-1 text-sm text-muted">控制该阶段是否允许执行 AI 按钮。</p>
                      </div>
                      <button
                        type="button"
                        className={cn(
                          "relative inline-flex h-7 w-14 items-center rounded-full transition",
                          stage.enabled ? "bg-ink" : "bg-paper-strong",
                        )}
                        onClick={() =>
                          onUpdateStage(stage.id, { enabled: !stage.enabled })
                        }
                        aria-label={`切换 ${stage.name} 启用状态`}
                      >
                        <span
                          className={cn(
                            "absolute h-5 w-5 rounded-full bg-white transition",
                            stage.enabled ? "left-8" : "left-1",
                          )}
                        />
                      </button>
                    </label>
                  </div>

                  <div className="grid gap-4">
                    <label className="space-y-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                        Prompt Template
                      </span>
                      <textarea
                        className="min-h-[180px] w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-line-strong"
                        value={stage.promptTemplate}
                        onChange={(event) =>
                          onUpdateStage(stage.id, {
                            promptTemplate: event.target.value,
                          })
                        }
                      />
                    </label>
                    <label className="space-y-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                        URL Override
                      </span>
                      <textarea
                        className="min-h-[96px] w-full rounded-2xl border border-line bg-paper-muted px-4 py-3 text-sm leading-6 text-ink outline-none transition placeholder:text-muted focus:border-line-strong"
                        value={stage.urlTemplate}
                        placeholder="留空时回退到 provider 的默认链接；也可以写带 {{prompt}} 的 deeplink。"
                        onChange={(event) =>
                          onUpdateStage(stage.id, {
                            urlTemplate: event.target.value,
                          })
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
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
                        placeholder="描述，例如 'Claude 首页 / Raycast deeplink'"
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
                v1 采用整包替换导入。导入成功后会直接覆盖本地浏览器数据。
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
