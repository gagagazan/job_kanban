import type { JobCard, StageConfig } from "@/lib/types";
import { nowIso } from "@/lib/utils";

export function sortStages(stages: StageConfig[]) {
  return [...stages].sort((left, right) => left.order - right.order);
}

export function groupCardsByStage(cards: JobCard[], orderedStageIds: string[]) {
  const map = new Map<string, JobCard[]>();

  orderedStageIds.forEach((stageId) => {
    map.set(stageId, []);
  });

  cards.forEach((card) => {
    const current = map.get(card.currentStageId);
    if (current) {
      current.push(card);
    } else {
      map.set(card.currentStageId, [card]);
    }
  });

  return map;
}

export function reorderCards(
  cards: JobCard[],
  {
    activeCardId,
    overCardId,
    overStageId,
    orderedStageIds,
  }: {
    activeCardId: string;
    overCardId?: string;
    overStageId: string;
    orderedStageIds: string[];
  },
) {
  const stageIds = Array.from(
    new Set([...orderedStageIds, ...cards.map((card) => card.currentStageId), overStageId]),
  );
  const grouped = groupCardsByStage(cards, stageIds);
  let activeCard: JobCard | undefined;

  stageIds.forEach((stageId) => {
    const stageCards = grouped.get(stageId) ?? [];
    const activeIndex = stageCards.findIndex((card) => card.id === activeCardId);

    if (activeIndex >= 0) {
      activeCard = stageCards[activeIndex];
      stageCards.splice(activeIndex, 1);
      grouped.set(stageId, stageCards);
    }
  });

  if (!activeCard) {
    return cards;
  }

  const targetCards = [...(grouped.get(overStageId) ?? [])];
  const overIndex = overCardId
    ? targetCards.findIndex((card) => card.id === overCardId)
    : targetCards.length;

  const nextCard =
    activeCard.currentStageId === overStageId
      ? activeCard
      : {
          ...activeCard,
          currentStageId: overStageId,
          updatedAt: nowIso(),
        };

  if (overIndex < 0) {
    targetCards.push(nextCard);
  } else {
    targetCards.splice(overIndex, 0, nextCard);
  }

  grouped.set(overStageId, targetCards);

  return stageIds.flatMap((stageId) => grouped.get(stageId) ?? []);
}
