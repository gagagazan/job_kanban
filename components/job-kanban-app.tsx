"use client";

import {
  closestCorners,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import {
  Download,
  MoonStar,
  Plus,
  Settings2,
  SunMedium,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ZanSiteFooter } from "@/components/zan-site-footer";
import { BoardColumn } from "@/components/board-column";
import { CardDrawer } from "@/components/card-drawer";
import { JobCardPreview } from "@/components/job-card-tile";
import { SettingsPanel } from "@/components/settings-panel";
import { ToastBanner } from "@/components/toast-banner";
import {
  createBlankCard,
  createStageRecord,
  getDefaultState,
} from "@/lib/defaults";
import { reorderCards, sortStages } from "@/lib/board";
import {
  createExportBundle,
  loadAppState,
  parseImportText,
  persistCards,
  persistPreferences,
  persistProviders,
  persistStages,
  replacePersistedState,
} from "@/lib/storage";
import {
  buildCardMarkdown,
  createMarkdownFilename,
  downloadMarkdown,
} from "@/lib/markdown";
import { renderAiUrl, renderPrompt } from "@/lib/templates";
import type {
  AiProvider,
  JobCard,
  StageConfig,
  StageRecord,
  ThemeMode,
} from "@/lib/types";
import { clone, createId, nowIso, resequenceStages } from "@/lib/utils";

type ToastState = {
  kind: "success" | "error" | "info";
  message: string;
};

const toolbarButtonClassName =
  "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-line bg-panel px-4 text-sm text-ink transition hover:border-line-strong";

export function JobKanbanApp() {
  const initialState = useMemo(() => loadAppState(), []);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [providers, setProviders] = useState(initialState.providers);
  const [stages, setStages] = useState(initialState.stages);
  const [cards, setCards] = useState(initialState.cards);
  const [preferences, setPreferences] = useState(initialState.preferences);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    if (!toast) {
      return undefined;
    }

    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    persistProviders(providers);
  }, [providers]);

  useEffect(() => {
    persistStages(stages);
  }, [stages]);

  useEffect(() => {
    persistCards(cards);
  }, [cards]);

  useEffect(() => {
    persistPreferences(preferences);
  }, [preferences]);

  const orderedStages = useMemo(() => sortStages(stages), [stages]);
  const orderedStageIds = useMemo(
    () => orderedStages.map((stage) => stage.id),
    [orderedStages],
  );
  const cardsByStage = useMemo(() => {
    const map = new Map<string, JobCard[]>();
    orderedStageIds.forEach((stageId) => map.set(stageId, []));

    cards.forEach((card) => {
      const stageCards = map.get(card.currentStageId) ?? [];
      stageCards.push(card);
      map.set(card.currentStageId, stageCards);
    });

    return map;
  }, [cards, orderedStageIds]);
  const stageMap = useMemo(
    () => new Map(orderedStages.map((stage) => [stage.id, stage])),
    [orderedStages],
  );
  const providerMap = useMemo(
    () => new Map(providers.map((provider) => [provider.id, provider])),
    [providers],
  );
  const selectedCard = useMemo(
    () => cards.find((card) => card.id === selectedCardId) ?? null,
    [cards, selectedCardId],
  );
  const activeCard = useMemo(
    () => cards.find((card) => card.id === activeCardId) ?? null,
    [activeCardId, cards],
  );
  const activeStage = activeCard
    ? stageMap.get(activeCard.currentStageId) ?? null
    : null;
  const selectedStage = selectedCard
    ? stageMap.get(selectedStageId ?? selectedCard.currentStageId) ?? null
    : null;
  const selectedStageRecord =
    selectedCard && selectedStage
      ? selectedCard.stageRecords[selectedStage.id] ?? createStageRecord()
      : null;
  const selectedProvider =
    selectedStage && providerMap.get(selectedStage.defaultProviderId)
      ? (providerMap.get(selectedStage.defaultProviderId) as AiProvider)
      : null;
  const promptPreview =
    selectedCard && selectedStage && selectedStageRecord
      ? renderPrompt(selectedStage, selectedCard, selectedStageRecord)
      : "";

  const totalHighPriority = cards.filter((card) => card.priority === "high").length;
  const progressedCards = cards.filter((card) => card.currentStageId !== orderedStageIds[0]).length;

  function showToast(message: string, kind: ToastState["kind"] = "info") {
    setToast({ kind, message });
  }

  function updateCard(
    cardId: string,
    updater: (card: JobCard) => JobCard,
    options?: { touchUpdatedAt?: boolean },
  ) {
    setCards((currentCards) =>
      currentCards.map((card) => {
        if (card.id !== cardId) {
          return card;
        }

        const nextCard = updater(card);
        if (options?.touchUpdatedAt === false) {
          return nextCard;
        }

        return {
          ...nextCard,
          updatedAt: nowIso(),
        };
      }),
    );
  }

  function handleCardChange(
    cardId: string,
    patch: Partial<Omit<JobCard, "id" | "createdAt" | "updatedAt" | "stageRecords">>,
  ) {
    updateCard(cardId, (card) => ({
      ...card,
      ...patch,
    }));
  }

  function handleStageRecordChange(
    cardId: string,
    stageId: string,
    patch: Partial<StageRecord>,
  ) {
    updateCard(cardId, (card) => ({
      ...card,
      stageRecords: {
        ...card.stageRecords,
        [stageId]: {
          ...createStageRecord(),
          ...card.stageRecords[stageId],
          ...patch,
        },
      },
    }));
  }

  function openCard(cardId: string) {
    const card = cards.find((item) => item.id === cardId);
    if (!card) {
      return;
    }

    setSelectedCardId(card.id);
    setSelectedStageId(card.currentStageId);
    setPreferences((current) => ({
      ...current,
      lastOpenedCardId: card.id,
    }));
  }

  function createCard() {
    const firstStageId = orderedStageIds[0] ?? "opportunity";
    const nextCard = createBlankCard(firstStageId);

    setCards((currentCards) => [nextCard, ...currentCards]);
    setSelectedCardId(nextCard.id);
    setSelectedStageId(firstStageId);
    setPreferences((current) => ({
      ...current,
      lastOpenedCardId: nextCard.id,
    }));
    showToast("已创建新卡片。", "success");
  }

  function handleDeleteCard(cardId: string) {
    const card = cards.find((item) => item.id === cardId);
    if (!card) {
      return;
    }

    if (!window.confirm(`确认删除 ${card.company || "这条岗位"} / ${card.role || "未命名岗位"} 吗？`)) {
      return;
    }

    setCards((currentCards) => currentCards.filter((item) => item.id !== cardId));
    setSelectedCardId(null);
    setSelectedStageId(null);
    showToast("卡片已删除。", "success");
  }

  async function handleCopyPrompt(cardId: string, stageId: string) {
    const card = cards.find((item) => item.id === cardId);
    const stage = stageMap.get(stageId);
    const stageRecord = card?.stageRecords[stageId] ?? createStageRecord();

    if (!card || !stage) {
      return;
    }

    try {
      await navigator.clipboard.writeText(renderPrompt(stage, card, stageRecord));
      handleStageRecordChange(cardId, stageId, {
        lastCopiedAt: nowIso(),
      });
      showToast(`已复制 ${stage.name} Prompt。`, "success");
    } catch {
      showToast("剪贴板写入失败，请确认浏览器权限。", "error");
    }
  }

  function resolveStageUrlTemplate(stage: StageConfig) {
    if (stage.urlTemplate.trim()) {
      return stage.urlTemplate;
    }

    return providerMap.get(stage.defaultProviderId)?.urlTemplate ?? "";
  }

  function handleOpenAi(cardId: string, stageId: string) {
    const card = cards.find((item) => item.id === cardId);
    const stage = stageMap.get(stageId);
    const stageRecord = card?.stageRecords[stageId] ?? createStageRecord();

    if (!card || !stage) {
      return;
    }

    const url = renderAiUrl(resolveStageUrlTemplate(stage), stage, card, stageRecord);
    if (!url) {
      showToast("当前阶段还没有安全可用的 AI 链接模板。", "error");
      return;
    }

    window.open(url, "_blank", "noopener,noreferrer");
    handleStageRecordChange(cardId, stageId, {
      lastOpenedAt: nowIso(),
    });
    showToast(`已打开 ${providerMap.get(stage.defaultProviderId)?.name ?? "AI 页面"}。`, "success");
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveCardId(String(event.active.id));
  }

  function handleDragCancel() {
    setActiveCardId(null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveCardId(null);

    if (!over) {
      return;
    }

    const draggedCardId = String(active.id);
    const overData = over.data.current as
      | { type?: "card" | "stage"; stageId?: string }
      | undefined;
    const overStageId =
      overData?.type === "stage"
        ? overData.stageId
        : overData?.stageId;

    if (!overStageId) {
      return;
    }

    setCards((currentCards) =>
      reorderCards(currentCards, {
        activeCardId: draggedCardId,
        overCardId: overData?.type === "card" ? String(over.id) : undefined,
        overStageId,
        orderedStageIds,
      }),
    );
  }

  function handleMoveStage(stageId: string, direction: "up" | "down") {
    setStages((currentStages) => {
      const sortedStages = sortStages(currentStages);
      const stageIndex = sortedStages.findIndex((stage) => stage.id === stageId);
      const nextIndex = direction === "up" ? stageIndex - 1 : stageIndex + 1;

      if (stageIndex < 0 || nextIndex < 0 || nextIndex >= sortedStages.length) {
        return currentStages;
      }

      const reordered = [...sortedStages];
      const [moved] = reordered.splice(stageIndex, 1);
      reordered.splice(nextIndex, 0, moved);
      return resequenceStages(reordered);
    });
  }

  function handleUpdateStage(stageId: string, patch: Partial<StageConfig>) {
    setStages((currentStages) =>
      currentStages.map((stage) =>
        stage.id === stageId
          ? {
              ...stage,
              ...patch,
            }
          : stage,
      ),
    );
  }

  function handleAddStage() {
    setStages((currentStages) => {
      const sortedStages = sortStages(currentStages);
      const nextStage: StageConfig = {
        id: createId(),
        name: "自定义阶段",
        order: sortedStages.length,
        defaultProviderId: providers[0]?.id ?? "",
        promptTemplate: "",
        urlTemplate: "",
      };

      return resequenceStages([...sortedStages, nextStage]);
    });
    showToast("已新增阶段。", "success");
  }

  function handleRemoveStage(stageId: string) {
    const sortedStages = orderedStages;

    if (sortedStages.length <= 1) {
      showToast("至少保留一个阶段。", "error");
      return;
    }

    const stageIndex = sortedStages.findIndex((stage) => stage.id === stageId);
    const stage = sortedStages[stageIndex];
    const fallbackStage = sortedStages[stageIndex - 1] ?? sortedStages[stageIndex + 1];

    if (!stage || !fallbackStage) {
      return;
    }

    if (
      !window.confirm(
        `确认删除阶段「${stage.name}」吗？该阶段里的卡片会移动到「${fallbackStage.name}」，并删除这些卡片在该阶段的记录。`,
      )
    ) {
      return;
    }

    setStages((currentStages) =>
      resequenceStages(sortStages(currentStages).filter((item) => item.id !== stageId)),
    );
    setCards((currentCards) =>
      currentCards.map((card) => {
        const stageRecords = { ...card.stageRecords };
        const moved = card.currentStageId === stageId;

        delete stageRecords[stageId];

        return {
          ...card,
          currentStageId: moved ? fallbackStage.id : card.currentStageId,
          stageRecords,
          updatedAt: moved ? nowIso() : card.updatedAt,
        };
      }),
    );
    setSelectedStageId((currentStageId) =>
      currentStageId === stageId ? fallbackStage.id : currentStageId,
    );
    showToast("阶段已删除。", "success");
  }

  function handleAddProvider() {
    const nextProvider: AiProvider = {
      id: createId(),
      name: "Custom Provider",
      description: "填写你自己的 URL 或网页链接。",
      urlTemplate: "",
    };

    setProviders((currentProviders) => [...currentProviders, nextProvider]);
    showToast("已新增 provider。", "success");
  }

  function handleUpdateProvider(providerId: string, patch: Partial<AiProvider>) {
    setProviders((currentProviders) =>
      currentProviders.map((provider) =>
        provider.id === providerId
          ? {
              ...provider,
              ...patch,
            }
          : provider,
      ),
    );
  }

  function handleRemoveProvider(providerId: string) {
    if (providers.length <= 1) {
      showToast("至少保留一个 provider。", "error");
      return;
    }

    const fallbackProviderId = providers.find((provider) => provider.id !== providerId)?.id;
    if (!fallbackProviderId) {
      return;
    }

    setProviders((currentProviders) =>
      currentProviders.filter((provider) => provider.id !== providerId),
    );
    setStages((currentStages) =>
      currentStages.map((stage) =>
        stage.defaultProviderId === providerId
          ? {
              ...stage,
              defaultProviderId: fallbackProviderId,
            }
          : stage,
      ),
    );
    showToast("provider 已移除。", "success");
  }

  function handleExport() {
    const bundle = createExportBundle({
      providers,
      stages,
      cards,
      preferences,
    });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `job-kanban-${bundle.meta.exportedAt.slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    showToast("已导出当前配置。", "success");
  }

  function handleExportCardMarkdown(cardId: string) {
    const card = cards.find((item) => item.id === cardId);
    if (!card) {
      return;
    }

    downloadMarkdown(createMarkdownFilename(card), buildCardMarkdown(card, orderedStages));
    showToast("已导出 Markdown。", "success");
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const bundle = parseImportText(await file.text());
      setProviders(clone(bundle.providers));
      setStages(clone(bundle.stages));
      setCards(clone(bundle.cards));
      setPreferences(clone(bundle.preferences));
      setSelectedCardId(bundle.preferences.lastOpenedCardId);
      setSelectedStageId(
        bundle.preferences.lastOpenedCardId
          ? bundle.cards.find((card) => card.id === bundle.preferences.lastOpenedCardId)
              ?.currentStageId ?? null
          : null,
      );
      replacePersistedState(bundle);
      setSettingsOpen(false);
      showToast("导入成功，已替换本地数据。", "success");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "导入失败，请检查 JSON 格式。";
      showToast(`导入失败：${message}`, "error");
    } finally {
      event.target.value = "";
    }
  }

  function handleReset() {
    if (!window.confirm("确认恢复示例数据吗？当前浏览器里的所有卡片和配置都会被替换。")) {
      return;
    }

    const nextState = getDefaultState();
    setProviders(nextState.providers);
    setStages(nextState.stages);
    setCards(nextState.cards);
    setPreferences(nextState.preferences);
    setSelectedCardId(null);
    setSelectedStageId(null);
    replacePersistedState(createExportBundle(nextState));
    showToast("已恢复示例数据。", "success");
  }

  function setTheme(theme: ThemeMode) {
    setPreferences((currentPreferences) => ({
      ...currentPreferences,
      theme,
    }));
  }

  return (
    <div
      className="flex min-h-screen flex-col"
      data-theme={preferences.theme}
      style={{
        background:
          "linear-gradient(180deg, rgba(255,255,255,0.1), transparent 28%), var(--paper)",
        color: "var(--ink)",
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImport}
      />

      <main className="mx-auto flex w-full max-w-[1800px] flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8">
        <section className="mb-6 border-b border-line pb-6">
          <div className="mb-6 flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-4xl">
              <h1 className="font-display text-5xl leading-none text-ink">
                求职 AI Kanban
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-8 text-muted">
                用一张看板跟进岗位机会，沉淀每个阶段的判断、素材和 AI 对话。
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                className={toolbarButtonClassName}
                href="https://github.com/gagagazan/job_kanban"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="在 GitHub 上查看源码"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.73.083-.73 1.205.085 1.84 1.237 1.84 1.237 1.07 1.835 2.807 1.305 3.492.998.108-.776.42-1.305.763-1.605-2.665-.305-5.467-1.334-5.467-5.93 0-1.31.468-2.382 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.838 1.23 1.91 1.23 3.22 0 4.61-2.807 5.625-5.48 5.92.43.372.81 1.102.81 2.222 0 1.606-.015 2.898-.015 3.293 0 .32.21.694.825.577C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
              <button
                type="button"
                className={toolbarButtonClassName}
                title="切换主题"
                onClick={() =>
                  setTheme(preferences.theme === "paper" ? "night" : "paper")
                }
              >
                {preferences.theme === "paper" ? (
                  <MoonStar className="h-4 w-4" />
                ) : (
                  <SunMedium className="h-4 w-4" />
                )}
                {preferences.theme === "paper" ? "夜色" : "纸面"}
              </button>
              <button
                type="button"
                className={toolbarButtonClassName}
                onClick={handleExport}
              >
                <Download className="h-4 w-4" />
                导出
              </button>
              <button
                type="button"
                className={toolbarButtonClassName}
                onClick={() => setSettingsOpen(true)}
              >
                <Settings2 className="h-4 w-4" />
                设置
              </button>
              <button
                type="button"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-ink px-4 text-sm text-paper transition hover:opacity-90"
                onClick={createCard}
              >
                <Plus className="h-4 w-4" />
                新建机会
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <article className="rounded-[24px] border border-line bg-panel px-4 py-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                机会总数
              </p>
              <p className="mt-3 font-display text-4xl text-ink">{cards.length}</p>
            </article>
            <article className="rounded-[24px] border border-line bg-panel px-4 py-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                高优先级
              </p>
              <p className="mt-3 font-display text-4xl text-ink">{totalHighPriority}</p>
            </article>
            <article className="rounded-[24px] border border-line bg-panel px-4 py-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                推进中
              </p>
              <p className="mt-3 font-display text-4xl text-ink">{progressedCards}</p>
            </article>
          </div>
        </section>

        <section className="min-h-0 flex-1">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragCancel={handleDragCancel}
            onDragEnd={handleDragEnd}
          >
            <div className="scroll-x-board flex gap-4 overflow-x-auto pb-7">
              {orderedStages.map((stage) => (
                <BoardColumn
                  key={stage.id}
                  compact
                  stage={stage}
                  providerLabel={
                    providerMap.get(stage.defaultProviderId)?.name ?? "未配置 provider"
                  }
                  cards={cardsByStage.get(stage.id) ?? []}
                  onOpenCard={openCard}
                />
              ))}
            </div>
            <DragOverlay adjustScale={false}>
              {activeCard && activeStage ? (
                <JobCardPreview card={activeCard} compact stage={activeStage} />
              ) : null}
            </DragOverlay>
          </DndContext>
        </section>
      </main>

      <CardDrawer
        card={selectedCard}
        currentStage={selectedStage}
        provider={selectedProvider}
        promptPreview={promptPreview}
        selectedStageId={selectedStageId}
        stages={orderedStages}
        stageRecord={selectedStageRecord}
        onClose={() => {
          setSelectedCardId(null);
          setSelectedStageId(null);
        }}
        onDelete={handleDeleteCard}
        onCardChange={handleCardChange}
        onStageSelect={(stageId) => {
          if (selectedCard && selectedCard.currentStageId !== stageId) {
            handleCardChange(selectedCard.id, { currentStageId: stageId });
          }
          setSelectedStageId(stageId);
        }}
        onStageRecordChange={handleStageRecordChange}
        onCopyPrompt={handleCopyPrompt}
        onExportMarkdown={handleExportCardMarkdown}
        onOpenAi={handleOpenAi}
      />

      <SettingsPanel
        open={settingsOpen}
        preferences={preferences}
        providers={providers}
        stages={orderedStages}
        onAddProvider={handleAddProvider}
        onAddStage={handleAddStage}
        onClose={() => setSettingsOpen(false)}
        onExport={handleExport}
        onImportClick={() => fileInputRef.current?.click()}
        onMoveStage={handleMoveStage}
        onRemoveProvider={handleRemoveProvider}
        onRemoveStage={handleRemoveStage}
        onReset={handleReset}
        onSetTheme={setTheme}
        onUpdateProvider={handleUpdateProvider}
        onUpdateStage={handleUpdateStage}
      />

      {toast ? <ToastBanner kind={toast.kind} message={toast.message} /> : null}
      <ZanSiteFooter theme={preferences.theme === "night" ? "dark" : "light"} />
    </div>
  );
}
