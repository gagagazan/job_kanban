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

    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));
    expect(screen.getByDisplayValue("NovaWorks")).toBeInTheDocument();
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
      const card = parsed.find((item) => item.id === "card-nova-datasci");

      expect(card?.stageRecords.jd?.lastCopiedAt).not.toBeNull();
    });
    const toast = await screen.findByText(/已复制 JD解读 Prompt/);
    expect(toast).toBeInTheDocument();
    expect(toast.closest('[role="status"]')).toHaveClass("pointer-events-none", "bottom-24");
  });

  it("shows prompt preview before stage result fields in the card drawer", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    const promptHeading = screen.getByText("Prompt预览");
    const conversationLabel = screen.getByText("会话链接");
    const takeawayLabel = screen.getByText("关键结论");

    expect(promptHeading).toBeInTheDocument();
    expect(screen.queryByText("Prompt Preview")).not.toBeInTheDocument();
    expect(screen.queryByText("复制前先预览当前阶段会发给 AI 的内容。")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("阶段备注")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "阶段备注删除线" })).not.toBeInTheDocument();
    expect(
      promptHeading.compareDocumentPosition(conversationLabel) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      conversationLabel.compareDocumentPosition(takeawayLabel) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("writes stage takeaways back to localStorage", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    const takeawayField = screen.getByRole("textbox", { name: "关键结论" });
    takeawayField.innerHTML = "新的阶段总结";
    fireEvent.input(takeawayField);

    expect(takeawayField).toHaveTextContent("新的阶段总结");

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.cards");
      const parsed = raw ? (JSON.parse(raw) as Array<{ id: string; stageRecords: Record<string, { takeaways: string }> }>) : [];
      const card = parsed.find((item) => item.id === "card-nova-datasci");
      expect(card?.stageRecords.jd?.takeaways).toContain("新的阶段总结");
    });
  });

  it("does not show manual formatting controls for stage takeaways", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    expect(screen.getAllByTitle("已有阶段记录").length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "关键结论加粗" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "关键结论斜体" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "关键结论删除线" })).not.toBeInTheDocument();
  });

  it("shows the takeaway placeholder outside the editable content", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    const takeawayField = screen.getByRole("textbox", { name: "关键结论" });
    takeawayField.innerHTML = "";
    fireEvent.input(takeawayField);

    const placeholder = screen.getByText("把这一阶段最值得保留的结论写回来。");

    expect(takeawayField).toHaveAttribute(
      "aria-placeholder",
      "把这一阶段最值得保留的结论写回来。",
    );
    expect(takeawayField).not.toContainElement(placeholder);
    expect(takeawayField).toHaveTextContent("");
  });

  it("pastes rich takeaways as markdown and exports the converted content", async () => {
    const user = userEvent.setup();
    let exportedBlob: Blob | null = null;

    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn((blob: Blob) => {
        exportedBlob = blob;
        return "blob:job-card";
      }),
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      configurable: true,
      value: vi.fn(),
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    const takeawayField = screen.getByRole("textbox", { name: "关键结论" });
    takeawayField.innerHTML = "";
    fireEvent.input(takeawayField);

    await user.click(takeawayField);
    fireEvent.paste(takeawayField, {
      clipboardData: {
        getData: (type: string) => {
          if (type === "text/html") {
            return '<p><strong>重点</strong> <em>补充</em> <a href="https://example.com">链接</a></p><ul><li>条目</li></ul>';
          }

          if (type === "text/plain") {
            return "重点 补充 链接\n条目";
          }

          return "";
        },
      },
    });

    expect(takeawayField.querySelector("strong")).toHaveTextContent("重点");
    expect(takeawayField.querySelector("em")).toHaveTextContent("补充");
    expect(takeawayField.querySelector("a")).toHaveAttribute("href", "https://example.com");
    expect(takeawayField.querySelector("li")).toHaveTextContent("条目");

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.cards");
      const parsed = raw
        ? (JSON.parse(raw) as Array<{
            id: string;
            stageRecords: Record<string, { takeaways: string }>;
          }>)
        : [];
      const card = parsed.find((item) => item.id === "card-nova-datasci");

      expect(card?.stageRecords.jd?.takeaways).toBe(
        "**重点** *补充* [链接](https://example.com)\n\n- 条目",
      );
    });

    await user.click(screen.getByRole("button", { name: "导出 Markdown" }));

    expect(exportedBlob).not.toBeNull();
    await expect((exportedBlob as Blob).text()).resolves.toContain(
      "**重点** *补充* [链接](https://example.com)\n\n- 条目",
    );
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
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));
    await user.click(screen.getByRole("button", { name: "导出 Markdown" }));

    expect(createObjectUrlMock).toHaveBeenCalledWith(expect.any(Blob));
    expect(anchorClickMock).toHaveBeenCalled();
    expect(revokeObjectUrlMock).toHaveBeenCalledWith("blob:job-card");
    expect(await screen.findByText("已导出 Markdown。")).toBeInTheDocument();
  });

  it("does not render or open unsafe imported URLs", async () => {
    const user = userEvent.setup();
    const defaults = getDefaultState();
    const openMock = vi.spyOn(window, "open").mockImplementation(() => null);
    const cards = defaults.cards.map((card) =>
      card.id === "card-nova-datasci"
        ? {
            ...card,
            stageRecords: {
              ...card.stageRecords,
              jd: {
                ...card.stageRecords.jd,
                conversationUrl: "javascript:alert(1)",
              },
            },
          }
        : card,
    );
    const stages = defaults.stages.map((stage) =>
      stage.id === "jd"
        ? {
            ...stage,
            urlTemplate: "data:text/html,{{prompt}}",
          }
        : stage,
    );

    window.localStorage.setItem("job-kanban.providers", JSON.stringify(defaults.providers));
    window.localStorage.setItem("job-kanban.stages", JSON.stringify(stages));
    window.localStorage.setItem("job-kanban.cards", JSON.stringify(cards));
    window.localStorage.setItem("job-kanban.preferences", JSON.stringify(defaults.preferences));

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    expect(screen.queryByRole("link", { name: /查看会话/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /打开 AI 页面/i }));

    expect(openMock).not.toHaveBeenCalled();
    expect(await screen.findByText("当前阶段还没有安全可用的 AI 链接模板。")).toBeInTheDocument();
  });

  it("closes the card drawer with Escape or backdrop clicks, but not inside clicks", async () => {
    const user = userEvent.setup();
    const { container } = render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));
    expect(screen.getByDisplayValue("NovaWorks")).toBeInTheDocument();

    await user.click(screen.getByDisplayValue("NovaWorks"));
    expect(screen.getByDisplayValue("NovaWorks")).toBeInTheDocument();

    const cardDrawerBackdrop = container.querySelector(".fixed.inset-0.z-50");
    expect(cardDrawerBackdrop).not.toBeNull();
    fireEvent.click(cardDrawerBackdrop as Element);

    await waitFor(() => {
      expect(screen.queryByDisplayValue("NovaWorks")).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));
    expect(screen.getByDisplayValue("NovaWorks")).toBeInTheDocument();

    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByDisplayValue("NovaWorks")).not.toBeInTheDocument();
    });
  });

  it("closes settings with Escape or backdrop clicks, but not inside clicks", async () => {
    const user = userEvent.setup();
    const { container } = render(<JobKanbanApp />);

    expect(screen.queryByText("Active stages")).not.toBeInTheDocument();
    expect(screen.getByText("机会总数")).toBeInTheDocument();
    expect(screen.getAllByText("高优先级").length).toBeGreaterThan(0);
    expect(screen.getByText("推进中")).toBeInTheDocument();
    expect(screen.queryByText("Providers")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "设置" }));
    expect(screen.getByRole("heading", { name: "配置与模板" })).toBeInTheDocument();
    expect(screen.queryByText("Enabled")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/启用状态/)).not.toBeInTheDocument();

    await user.click(screen.getByLabelText("主题"));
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

  it("uses simplified home and settings copy", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);

    expect(
      screen.getByText("用一张看板跟进岗位机会，沉淀每个阶段的判断、素材和 AI 对话。"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/把公司调查/)).not.toBeInTheDocument();
    expect(screen.queryByText("所有岗位机会都保存在浏览器本地。")).not.toBeInTheDocument();
    expect(screen.queryByText("需要优先花时间推进或复盘的卡片。")).not.toBeInTheDocument();
    expect(screen.queryByText("已经离开机会池，进入实质准备流程的岗位。")).not.toBeInTheDocument();
    expect(screen.queryByText("可复用的 AI 工具入口数量。")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "设置" }));

    expect(screen.getByText("主题")).toBeInTheDocument();
    expect(screen.queryByText("板面偏好")).not.toBeInTheDocument();
    expect(screen.queryByText("Theme")).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "纸面" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "夜色" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Paper" })).not.toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Night" })).not.toBeInTheDocument();
    expect(screen.queryByText("主题会同步进导出文件。")).not.toBeInTheDocument();
    expect(screen.getByText("导入成功后会直接覆盖本地浏览器数据。")).toBeInTheDocument();
    expect(screen.queryByText(/v1 采用整包替换导入/)).not.toBeInTheDocument();
    expect(
      screen.getAllByPlaceholderText(
        "留空时回退到 provider 的默认链接；也可以写带 {{prompt}} 的 URL。",
      ).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByPlaceholderText("描述，例如 'Claude 首页 / 自定义 URL'").length,
    ).toBeGreaterThan(0);
    expect(screen.queryByPlaceholderText(/deeplink/)).not.toBeInTheDocument();
  });

  it("shows a themed horizontal scrollbar for the stage list", () => {
    const { container } = render(<JobKanbanApp />);

    const stageScroller = container.querySelector(".scroll-x-board");

    expect(stageScroller).not.toBeNull();
    expect(stageScroller).toHaveClass("overflow-x-auto", "pb-7");
    expect(stageScroller).not.toHaveClass("scroll-hidden");
  });

  it("adds a blank custom stage from settings", async () => {
    const user = userEvent.setup();
    const defaults = getDefaultState();

    render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    await user.click(screen.getByRole("button", { name: "新增阶段" }));

    expect(screen.getByDisplayValue("自定义阶段")).toBeInTheDocument();

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.stages");
      const parsed = raw
        ? (JSON.parse(raw) as Array<{
            defaultProviderId: string;
            name: string;
            order: number;
            promptTemplate: string;
            urlTemplate: string;
          }>)
        : [];
      const customStage = parsed.at(-1);

      expect(parsed).toHaveLength(defaults.stages.length + 1);
      expect(customStage).toMatchObject({
        defaultProviderId: defaults.providers[0]?.id,
        name: "自定义阶段",
        order: defaults.stages.length,
        promptTemplate: "",
        urlTemplate: "",
      });
    });

    expect(screen.getAllByText("自定义阶段").length).toBeGreaterThan(0);

    await user.click(screen.getByTitle("关闭设置"));
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    expect(screen.getByRole("button", { name: "自定义阶段" })).toBeInTheDocument();
  });

  it("removes a newly added stage from settings", async () => {
    const user = userEvent.setup();
    const defaults = getDefaultState();
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    await user.click(screen.getByRole("button", { name: "新增阶段" }));
    await user.click(screen.getByRole("button", { name: "删除阶段：自定义阶段" }));

    expect(confirmMock).toHaveBeenCalledWith(expect.stringContaining("自定义阶段"));

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.stages");
      const parsed = raw
        ? (JSON.parse(raw) as Array<{
            name: string;
            order: number;
          }>)
        : [];

      expect(parsed).toHaveLength(defaults.stages.length);
      expect(parsed.some((stage) => stage.name === "自定义阶段")).toBe(false);
      expect(parsed.map((stage) => stage.order)).toEqual(
        defaults.stages.map((_, index) => index),
      );
    });

    expect(screen.queryByDisplayValue("自定义阶段")).not.toBeInTheDocument();
  });

  it("removes a default stage and migrates its cards to the previous stage", async () => {
    const user = userEvent.setup();
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);

    render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    await user.click(screen.getByRole("button", { name: "删除阶段：JD解读" }));

    expect(confirmMock).toHaveBeenCalledWith(expect.stringContaining("公司调研"));

    await waitFor(() => {
      const rawStages = window.localStorage.getItem("job-kanban.stages");
      const stages = rawStages
        ? (JSON.parse(rawStages) as Array<{
            id: string;
            order: number;
          }>)
        : [];
      const rawCards = window.localStorage.getItem("job-kanban.cards");
      const cards = rawCards
        ? (JSON.parse(rawCards) as Array<{
            currentStageId: string;
            id: string;
            stageRecords: Record<string, unknown>;
          }>)
        : [];
      const novaWorksCard = cards.find((card) => card.id === "card-nova-datasci");

      expect(stages.some((stage) => stage.id === "jd")).toBe(false);
      expect(stages.map((stage) => stage.order)).toEqual(
        stages.map((_, index) => index),
      );
      expect(novaWorksCard?.currentStageId).toBe("research");
      expect(novaWorksCard?.stageRecords.jd).toBeUndefined();
    });

    expect(screen.queryByDisplayValue("JD解读")).not.toBeInTheDocument();
  });

  it("keeps the stage and cards unchanged when stage deletion is cancelled", async () => {
    const user = userEvent.setup();
    const confirmMock = vi.spyOn(window, "confirm").mockReturnValue(false);

    render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: "设置" }));
    await user.click(screen.getByRole("button", { name: "删除阶段：JD解读" }));

    expect(confirmMock).toHaveBeenCalled();

    await waitFor(() => {
      const rawStages = window.localStorage.getItem("job-kanban.stages");
      const stages = rawStages
        ? (JSON.parse(rawStages) as Array<{
            id: string;
          }>)
        : [];
      const rawCards = window.localStorage.getItem("job-kanban.cards");
      const cards = rawCards
        ? (JSON.parse(rawCards) as Array<{
            currentStageId: string;
            id: string;
            stageRecords: Record<string, unknown>;
          }>)
        : [];
      const novaWorksCard = cards.find((card) => card.id === "card-nova-datasci");

      expect(stages.some((stage) => stage.id === "jd")).toBe(true);
      expect(novaWorksCard?.currentStageId).toBe("jd");
      expect(novaWorksCard?.stageRecords.jd).toBeTruthy();
    });
    expect(screen.getByDisplayValue("JD解读")).toBeInTheDocument();
  });

  it("disables stage deletion when only one stage remains", async () => {
    const user = userEvent.setup();
    const defaults = getDefaultState();
    const firstStage = defaults.stages[0]!;

    window.localStorage.setItem("job-kanban.providers", JSON.stringify(defaults.providers));
    window.localStorage.setItem("job-kanban.stages", JSON.stringify([firstStage]));
    window.localStorage.setItem(
      "job-kanban.cards",
      JSON.stringify(
        defaults.cards.map((card) => ({
          ...card,
          currentStageId: firstStage.id,
        })),
      ),
    );
    window.localStorage.setItem("job-kanban.preferences", JSON.stringify(defaults.preferences));

    render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: "设置" }));

    expect(screen.getByRole("button", { name: "删除阶段：机会池" })).toBeDisabled();
  });

  it("shows the full template variable list after a prompt template is cleared", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);

    await user.click(screen.getByRole("button", { name: "设置" }));

    const promptFields = screen.getAllByLabelText("Prompt Template");
    await user.clear(promptFields[0]);
    await user.click(screen.getByRole("button", { name: "机会池 模板变量" }));

    expect(promptFields[0]).toHaveValue("");
    expect(screen.getByText("Prompt Template 可用变量")).toBeInTheDocument();
    expect(screen.getByText("{{company}}")).toBeInTheDocument();
    expect(screen.getByText("{{role}}")).toBeInTheDocument();
    expect(screen.queryByText("{{takeaways}}")).not.toBeInTheDocument();
    expect(screen.getByText("{{prompt}}")).toBeInTheDocument();
    expect(screen.getByText(/完整渲染后的 Prompt/)).toBeInTheDocument();
  });

  it("uses the stage buttons as the only current stage control", async () => {
    const user = userEvent.setup();

    render(<JobKanbanApp />);
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    expect(screen.queryByLabelText("当前阶段")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "公司调研" }));

    await waitFor(() => {
      const raw = window.localStorage.getItem("job-kanban.cards");
      const parsed = raw
        ? (JSON.parse(raw) as Array<{ id: string; currentStageId: string }>)
        : [];
      const card = parsed.find((item) => item.id === "card-nova-datasci");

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
    await user.click(screen.getByRole("button", { name: /高优先级Open Roles/i }));

    expect(screen.queryByText("可执行")).not.toBeInTheDocument();
    expect(screen.queryByText("已暂停")).not.toBeInTheDocument();

    const copyButton = screen.getByRole("button", { name: /复制 Prompt/i });
    const openButton = screen.getByRole("button", { name: /打开 AI 页面/i });
    expect(copyButton).toBeEnabled();
    expect(openButton).toBeEnabled();
  });
});
