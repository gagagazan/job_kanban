import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

  it("closes the card drawer with Escape or backdrop clicks, but not inside clicks", async () => {
    const user = userEvent.setup();
    const { container } = render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: /高优先级Boss直聘/i }));
    expect(screen.getByDisplayValue("ByteDance")).toBeInTheDocument();

    await user.click(screen.getByDisplayValue("ByteDance"));
    expect(screen.getByDisplayValue("ByteDance")).toBeInTheDocument();

    const cardDrawerBackdrop = container.querySelector(".fixed.inset-0.z-50");
    expect(cardDrawerBackdrop).not.toBeNull();
    fireEvent.click(cardDrawerBackdrop as Element);

    await waitFor(() => {
      expect(screen.queryByDisplayValue("ByteDance")).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /高优先级Boss直聘/i }));
    expect(screen.getByDisplayValue("ByteDance")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByDisplayValue("ByteDance")).not.toBeInTheDocument();
    });
  });

  it("closes settings with Escape or backdrop clicks, but not inside clicks", async () => {
    const user = userEvent.setup();
    const { container } = render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    expect(screen.getByRole("heading", { name: "配置与模板" })).toBeInTheDocument();

    await user.click(screen.getByLabelText("Theme"));
    expect(screen.getByRole("heading", { name: "配置与模板" })).toBeInTheDocument();

    const settingsBackdrop = container.querySelector(".fixed.inset-0.z-40");
    expect(settingsBackdrop).not.toBeNull();
    fireEvent.click(settingsBackdrop as Element);

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "配置与模板" })).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "设置" }));
    expect(screen.getByRole("heading", { name: "配置与模板" })).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "配置与模板" })).not.toBeInTheDocument();
    });
  });

  it("uses the stage buttons as the only current stage control", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Boss直聘/i }));

    expect(screen.queryByLabelText("当前阶段")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "公司调研" }));

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.cards");
      const parsed = raw
        ? (JSON.parse(raw) as Array<{ id: string; currentStageId: string }>)
        : [];
      const card = parsed.find((item) => item.id === "card-byte-datasci");

      expect(card?.currentStageId).toBe("research");
    });
  });
});
