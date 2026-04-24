"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react";

import type { JobCard, StageConfig } from "@/lib/types";
import { cn, formatTimestamp, getStageTone } from "@/lib/utils";

type JobCardTileProps = {
  card: JobCard;
  compact: boolean;
  stage: StageConfig;
  onOpen: () => void;
};

const priorityLabel = {
  high: "高优先级",
  medium: "中优先级",
  low: "低优先级",
};

type JobCardShellProps = {
  card: JobCard;
  compact: boolean;
  dragHandle: ReactNode;
  isDragging?: boolean;
  stage: StageConfig;
} & ComponentPropsWithoutRef<"article">;

const JobCardShell = forwardRef<HTMLElement, JobCardShellProps>(function JobCardShell(
  {
    card,
    className,
    compact,
    dragHandle,
    isDragging = false,
    stage,
    style,
    ...articleProps
  },
  ref,
) {
  const tone = getStageTone(stage.id);

  return (
    <article
      ref={ref}
      {...articleProps}
      style={{
        ...style,
        borderColor: tone.line,
        backgroundColor: "var(--panel-strong)",
      }}
      className={cn(
        "group relative rounded-2xl border shadow-[0_12px_24px_rgba(44,32,20,0.06)] transition-all duration-200",
        compact ? "p-3" : "p-4",
        isDragging && "opacity-40 shadow-none",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="truncate font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            {card.company || "未命名机会"}
          </p>
          <h3 className="line-clamp-2 font-display text-lg leading-6 text-ink">
            {card.role || "填写岗位名称"}
          </h3>
        </div>
        {dragHandle}
      </div>

      <div className="mt-3 space-y-3">
        <div className="flex flex-wrap gap-2">
          <span
            className="rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.16em]"
            style={{
              backgroundColor: tone.chip,
              color: tone.accent,
            }}
          >
            {priorityLabel[card.priority]}
          </span>
          {card.source ? (
            <span className="rounded-full border border-line px-2.5 py-1 text-xs text-muted">
              {card.source}
            </span>
          ) : null}
        </div>

        {card.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {card.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-paper-muted px-2.5 py-1 text-xs text-muted"
              >
                #{tag}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm leading-6 text-muted">
            这张卡片还没有标签，适合补充方向、来源或面试关注点。
          </p>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-dashed border-line pt-3">
          <span className="text-sm text-muted">{card.location || "地点待补充"}</span>
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            更新于 {formatTimestamp(card.updatedAt)}
          </span>
        </div>
      </div>
    </article>
  );
});

export function JobCardPreview({
  card,
  compact,
  stage,
}: Omit<JobCardTileProps, "onOpen">) {
  return (
    <JobCardShell
      card={card}
      compact={compact}
      stage={stage}
      className="w-[288px] md:w-[308px] shadow-editorial"
      dragHandle={
        <span
          aria-hidden="true"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted"
        >
          <GripVertical className="h-4 w-4" />
        </span>
      }
    />
  );
}

export function JobCardTile({ card, compact, stage, onOpen }: JobCardTileProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: card.id,
      data: {
        type: "card",
        cardId: card.id,
        stageId: stage.id,
      },
    });

  return (
    <JobCardShell
      card={card}
      compact={compact}
      stage={stage}
      isDragging={isDragging}
      dragHandle={
        <button
          type="button"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-muted transition hover:border-line-strong hover:text-ink"
          title="拖拽卡片"
          {...attributes}
          {...listeners}
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => {
            event.stopPropagation();
            listeners?.onKeyDown?.(event);
          }}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      }
      ref={setNodeRef}
      style={{
        transform: isDragging ? undefined : CSS.Transform.toString(transform),
        transition: isDragging ? undefined : transition,
      }}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen();
        }
      }}
      role="button"
      tabIndex={0}
      className={cn(
        "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-strong focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
        isDragging && "pointer-events-none",
      )}
    />
  );
}
