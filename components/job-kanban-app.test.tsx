import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { JobKanbanApp } from "@/components/job-kanban-app";
import { getDefaultState } from "@/lib/defaults";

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
    expect(screen.queryByText(/最近复制/)).not.toBeInTheDocument();
    expect(screen.queryByText(/最近打开/)).not.toBeInTheDocument();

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
    const toast = await screen.findByText(/已复制 JD解读 Prompt/);
    expect(toast).toBeInTheDocument();
    expect(toast.closest('[role="status"]')).toHaveClass("pointer-events-none", "bottom-24");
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

  it("formats stage notes with markdown controls and marks stages with saved content", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Boss直聘/i }));

    expect(screen.getAllByTitle("已有阶段记录").length).toBeGreaterThan(0);

    const takeawayField = screen.getByLabelText("关键结论") as HTMLTextAreaElement;
    await user.clear(takeawayField);
    await user.type(takeawayField, "阶段总结");
    takeawayField.setSelectionRange(0, "阶段总结".length);
    await user.click(screen.getByRole("button", { name: "关键结论加粗" }));

    expect(takeawayField).toHaveValue("**阶段总结**");

    const notesField = screen.getByLabelText("阶段备注") as HTMLTextAreaElement;
    await user.clear(notesField);
    await user.type(notesField, "需要删除");
    notesField.setSelectionRange(0, "需要删除".length);
    await user.click(screen.getByRole("button", { name: "阶段备注删除线" }));

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.cards");
      const parsed = raw
        ? (JSON.parse(raw) as Array<{
            id: string;
            stageRecords: Record<string, { notes: string; takeaways: string }>;
          }>)
        : [];
      const card = parsed.find((item) => item.id === "card-byte-datasci");

      expect(card?.stageRecords.jd?.takeaways).toBe("**阶段总结**");
      expect(card?.stageRecords.jd?.notes).toBe("~~需要删除~~");
    });
  });

  it("downloads a markdown export for the selected card", async () => {
    const user = userEvent.setup();
    const createObjectUrlMock = vi.fn(() => "blob:job-card");
    const revokeObjectUrlMock = vi.fn();
    const anchorClickMock = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: createObjectUrlMock,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: revokeObjectUrlMock,
    });

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Boss直聘/i }));
    await user.click(screen.getByRole("button", { name: "导出 Markdown" }));

    expect(createObjectUrlMock).toHaveBeenCalledWith(expect.any(Blob));
    expect(anchorClickMock).toHaveBeenCalled();
    expect(revokeObjectUrlMock).toHaveBeenCalledWith("blob:job-card");
    expect(await screen.findByText("已导出 Markdown。")).toBeInTheDocument();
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

    expect(screen.queryByText("Active stages")).not.toBeInTheDocument();
    expect(screen.getByText("Providers")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "设置" }));
    expect(screen.getByRole("heading", { name: "配置与模板" })).toBeInTheDocument();
    expect(screen.queryByText("Enabled")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/启用状态/)).not.toBeInTheDocument();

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

  it("ignores legacy disabled stages and keeps AI actions available", async () => {
    const user = userEvent.setup();
    const defaults = getDefaultState();

    window.localStorage.setItem("job-kanban.providers", JSON.stringify(defaults.providers));
    window.localStorage.setItem(
      "job-kanban.stages",
      JSON.stringify(
        defaults.stages.map((stage) => ({
          ...stage,
          enabled: false,
        })),
      ),
    );
    window.localStorage.setItem("job-kanban.cards", JSON.stringify(defaults.cards));
    window.localStorage.setItem("job-kanban.preferences", JSON.stringify(defaults.preferences));

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Boss直聘/i }));

    expect(screen.queryByText("可执行")).not.toBeInTheDocument();
    expect(screen.queryByText("已暂停")).not.toBeInTheDocument();

    const copyButton = screen.getByRole("button", { name: /复制 Prompt/i });
    const openButton = screen.getByRole("button", { name: /打开 AI 页面/i });
    expect(copyButton).toBeEnabled();
    expect(openButton).toBeEnabled();
  });
});
