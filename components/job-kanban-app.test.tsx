import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { JobKanbanApp } from "@/components/job-kanban-app";

describe("JobKanbanApp", () => {
  let clipboardWriteTextMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
    clipboardWriteTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: clipboardWriteTextMock,
      },
    });
  });

  it("opens the drawer and copies the prompt for the selected stage", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: /高优先级Boss直聘/i }));
    expect(screen.getByDisplayValue("ByteDance")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /复制 Prompt/i }));

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.cards");
      const parsed = raw
        ? (JSON.parse(raw) as Array<{
            id: string;
            stageRecords: Record<string, { lastCopiedAt: string | null }>;
          }>)
        : [];
      const card = parsed.find((item) => item.id === "card-byte-datasci");

      expect(card?.stageRecords.jd?.lastCopiedAt).not.toBeNull();
    });
    expect(await screen.findByText(/已复制 JD解读 Prompt/)).toBeInTheDocument();
  });

  it("writes stage takeaways back to localStorage", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Boss直聘/i }));

    const takeawayField = screen.getByLabelText("关键结论");
    await user.clear(takeawayField);
    await user.type(takeawayField, "新的阶段总结");

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.cards");
      const parsed = raw ? (JSON.parse(raw) as Array<{ id: string; stageRecords: Record<string, { takeaways: string }> }>) : [];
      const card = parsed.find((item) => item.id === "card-byte-datasci");
      expect(card?.stageRecords.jd?.takeaways).toContain("新的阶段总结");
    });
  });
});
