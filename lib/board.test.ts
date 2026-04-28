import { describe, expect, it } from "vitest";

import { DEFAULT_CARDS, getDefaultState } from "@/lib/defaults";
import { reorderCards, sortStages } from "@/lib/board";

describe("board helpers", () => {
  it("sorts stages by configured order", () => {
    const stages = sortStages(getDefaultState().stages);

    expect(stages[0]?.id).toBe("opportunity");
    expect(stages.at(-1)?.id).toBe("done");
  });

  it("moves a card across columns and updates its current stage", () => {
    const cards = reorderCards(DEFAULT_CARDS, {
      activeCardId: "card-atlas-pm",
      overStageId: "resume",
      orderedStageIds: getDefaultState().stages.map((stage) => stage.id),
    });

    const moved = cards.find((card) => card.id === "card-atlas-pm");
    expect(moved?.currentStageId).toBe("resume");
  });

  it("reorders cards within the same stage", () => {
    const defaults = getDefaultState();
    const cards = [
      {
        ...defaults.cards[0],
        id: "card-a",
        currentStageId: "jd",
      },
      {
        ...defaults.cards[0],
        id: "card-b",
        currentStageId: "jd",
      },
      {
        ...defaults.cards[1],
        id: "card-c",
        currentStageId: "research",
      },
    ];

    const reordered = reorderCards(cards, {
      activeCardId: "card-b",
      overCardId: "card-a",
      overStageId: "jd",
      orderedStageIds: defaults.stages.map((stage) => stage.id),
    });

    expect(reordered.findIndex((card) => card.id === "card-b")).toBeLessThan(
      reordered.findIndex((card) => card.id === "card-a"),
    );
  });
});
