"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import { JobCardTile } from "@/components/job-card-tile";
import type { JobCard, StageConfig } from "@/lib/types";
import { cn, getStageTone } from "@/lib/utils";

type BoardColumnProps = {
  compact: boolean;
  providerLabel: string;
  stage: StageConfig;
  cards: JobCard[];
  onOpenCard: (cardId: string) => void;
};

export function BoardColumn({
  compact,
  providerLabel,
  stage,
  cards,
  onOpenCard,
}: BoardColumnProps) {
  const tone = getStageTone(stage.id);
  const { setNodeRef, isOver } = useDroppable({
    id: `stage:${stage.id}`,
    data: {
      type: "stage",
      stageId: stage.id,
    },
  });

  return (
    <section
      className="editorial-noise flex min-h-[68vh] w-[320px] min-w-[320px] flex-col rounded-[24px] border px-4 py-4 shadow-[0_18px_38px_rgba(43,32,21,0.08)] md:w-[340px] md:min-w-[340px]"
      style={{
        borderColor: tone.line,
        backgroundColor: "var(--panel)",
      }}
    >
      <header className="mb-4 flex items-start justify-between gap-3 border-b border-dashed border-line pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: tone.accent }}
            />
            <p className="truncate font-display text-[22px] leading-7 text-ink">
              {stage.name}
            </p>
          </div>
          <p className="mt-1 text-sm text-muted">
            {stage.enabled ? providerLabel : "当前阶段已暂停 AI 动作"}
          </p>
        </div>
        <div className="rounded-full bg-paper-muted px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          {cards.length.toString().padStart(2, "0")}
        </div>
      </header>

      <div
        ref={setNodeRef}
        className={cn(
          "scroll-y-thin flex min-h-[240px] flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto rounded-2xl border border-dashed border-transparent transition",
          isOver && "border-line-strong bg-paper-muted/50",
        )}
      >
        <SortableContext items={cards.map((card) => card.id)} strategy={verticalListSortingStrategy}>
          {cards.map((card) => (
            <JobCardTile
              key={card.id}
              compact={compact}
              card={card}
              stage={stage}
              onOpen={() => onOpenCard(card.id)}
            />
          ))}
        </SortableContext>

        {cards.length === 0 ? (
          <div className="flex min-h-[160px] flex-1 items-center justify-center rounded-2xl border border-dashed border-line px-6 text-center text-sm leading-6 text-muted">
            把岗位卡片拖到这里，或者在顶部新建一条机会。
          </div>
        ) : null}
      </div>
    </section>
  );
}
