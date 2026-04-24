import type {
  AiProvider,
  AppState,
  JobCard,
  Preferences,
  Priority,
  StageConfig,
  StageRecord,
} from "@/lib/types";
import { clone, createId, nowIso } from "@/lib/utils";

export const EXPORT_BUNDLE_VERSION = "1" as const;

export const DEFAULT_PROVIDERS: AiProvider[] = [
  {
    id: "claude",
    name: "Claude",
    description: "默认打开 Claude 首页，后续可替换成你的 deeplink。",
    urlTemplate: "https://claude.ai/",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    description: "默认打开 ChatGPT 首页；如果你有参数格式，可以改成带 {{prompt}} 的链接。",
    urlTemplate: "https://chatgpt.com/",
  },
  {
    id: "gemini",
    name: "Gemini",
    description: "默认打开 Gemini 首页。",
    urlTemplate: "https://gemini.google.com/",
  },
];

export const DEFAULT_STAGES: StageConfig[] = [
  {
    id: "opportunity",
    name: "机会池",
    order: 0,
    defaultProviderId: "claude",
    enabled: true,
    urlTemplate: "",
    promptTemplate:
      "你是我的求职助理。请基于下面的岗位机会，先帮我判断是否值得投入时间。\n\n公司：{{company}}\n岗位：{{role}}\n地点：{{location}}\n来源：{{source}}\nJD 链接：{{jdUrl}}\nJD 摘要：{{jdText}}\n我当前备注：{{notes}}\n\n请输出：\n1. 值不值得投\n2. 风险点\n3. 需要补的背景信息\n4. 下一步建议",
  },
  {
    id: "research",
    name: "公司调研",
    order: 1,
    defaultProviderId: "claude",
    enabled: true,
    urlTemplate: "",
    promptTemplate:
      "请帮我做一份求职前的公司调研备忘。\n\n公司：{{company}}\n岗位：{{role}}\n地点：{{location}}\n来源：{{source}}\nJD 摘要：{{jdText}}\n已有结论：{{takeaways}}\n\n请从业务、团队、技术栈、近期口碑、岗位真实吸引力、潜在雷点六个维度输出，并告诉我面试时值得反问什么。",
  },
  {
    id: "jd",
    name: "JD解读",
    order: 2,
    defaultProviderId: "chatgpt",
    enabled: true,
    urlTemplate: "",
    promptTemplate:
      "请把这份 JD 拆成“显性要求 / 隐性要求 / 真正看重的能力 / 风险项”。\n\n公司：{{company}}\n岗位：{{role}}\nJD 链接：{{jdUrl}}\nJD 全文或摘要：{{jdText}}\n我的补充备注：{{notes}}\n\n最后请给我一个“命中率判断”，并列出最需要在简历里对齐的 5 个点。",
  },
  {
    id: "resume",
    name: "简历要点",
    order: 3,
    defaultProviderId: "chatgpt",
    enabled: true,
    urlTemplate: "",
    promptTemplate:
      "请把我的经历改写成更贴合该岗位的简历要点。\n\n目标公司：{{company}}\n目标岗位：{{role}}\nJD 摘要：{{jdText}}\n我当前备注：{{notes}}\n前序结论：{{takeaways}}\n\n请输出：\n1. 必须强化的经历点\n2. 可删减的无关信息\n3. 适合放在简历前半部分的 bullet\n4. 一段 60-80 字的求职摘要",
  },
  {
    id: "outreach",
    name: "套磁策略",
    order: 4,
    defaultProviderId: "claude",
    enabled: true,
    urlTemplate: "",
    promptTemplate:
      "请基于这个岗位，帮我准备更自然的套磁策略。\n\n公司：{{company}}\n岗位：{{role}}\n来源：{{source}}\n地点：{{location}}\nJD 摘要：{{jdText}}\n可用备注：{{notes}}\n关键结论：{{takeaways}}\n\n请分别给我：\n1. 熟人内推话术\n2. 陌生人冷启动私信\n3. 邮件标题建议\n4. 一句不卑不亢的 closing",
  },
  {
    id: "interview",
    name: "面试复盘",
    order: 5,
    defaultProviderId: "claude",
    enabled: true,
    urlTemplate: "",
    promptTemplate:
      "请帮我做一份结构化面试复盘。\n\n公司：{{company}}\n岗位：{{role}}\n本轮阶段：{{stageName}}\n我记录下来的内容：{{notes}}\n关键结论：{{takeaways}}\n\n请输出：\n1. 面试官最关注什么\n2. 我答得好的地方\n3. 暴露出的短板\n4. 下轮需要补什么\n5. 一段 100 字内复盘摘要",
  },
  {
    id: "practice",
    name: "定向练习",
    order: 6,
    defaultProviderId: "gemini",
    enabled: true,
    urlTemplate: "",
    promptTemplate:
      "请根据下面这条求职机会，给我做一份定向练习清单。\n\n公司：{{company}}\n岗位：{{role}}\nJD 摘要：{{jdText}}\n我当前短板或备注：{{notes}}\n之前结论：{{takeaways}}\n\n请按高优先级到低优先级输出：\n1. 应补的知识点\n2. 应练的面试题\n3. 建议准备的项目案例\n4. 48 小时内可执行的冲刺计划",
  },
  {
    id: "done",
    name: "已完成",
    order: 7,
    defaultProviderId: "claude",
    enabled: true,
    urlTemplate: "",
    promptTemplate:
      "请帮我给这条求职机会做一个结案总结。\n\n公司：{{company}}\n岗位：{{role}}\n最终结论：{{takeaways}}\n完整备注：{{notes}}\n\n请输出：\n1. 这次流程最有价值的经验\n2. 以后遇到类似岗位时的提醒\n3. 是否值得继续保持联系",
  },
];

export function createStageRecord(overrides: Partial<StageRecord> = {}): StageRecord {
  return {
    conversationUrl: "",
    takeaways: "",
    notes: "",
    lastCopiedAt: null,
    lastOpenedAt: null,
    ...overrides,
  };
}

function createSampleCard(args: {
  id: string;
  company: string;
  role: string;
  priority: Priority;
  currentStageId: string;
  source: string;
  location: string;
  jdUrl: string;
  jdText: string;
  notes: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  stageRecords: Record<string, StageRecord>;
}): JobCard {
  return args;
}

export const DEFAULT_CARDS: JobCard[] = [
  createSampleCard({
    id: "card-byte-datasci",
    company: "ByteDance",
    role: "数据产品分析师",
    priority: "high",
    currentStageId: "jd",
    source: "Boss直聘",
    location: "上海",
    jdUrl: "https://jobs.example.com/bytedance-data",
    jdText:
      "负责增长分析、实验评估、指标体系建设，与产品和研发协作，推动业务增长项目落地。",
    notes:
      "我更想突出实验设计、增长分析和跨团队推动经历。担心简历里平台化经验写得太散。",
    tags: ["增长", "数据分析", "实验"],
    createdAt: "2026-04-20T09:15:00.000Z",
    updatedAt: "2026-04-23T13:45:00.000Z",
    stageRecords: {
      opportunity: createStageRecord({
        takeaways: "值得投。更偏增长方向，需要把实验设计和指标体系讲扎实。",
      }),
      research: createStageRecord({
        takeaways: "团队节奏快，业务牵引强，技术栈偏 A/B 实验和数据平台协同。",
      }),
      jd: createStageRecord({
        notes: "需要再判断是否要求 SQL 深挖到数仓层。",
      }),
    },
  }),
  createSampleCard({
    id: "card-aws-pm",
    company: "AWS",
    role: "Senior Product Manager",
    priority: "medium",
    currentStageId: "research",
    source: "LinkedIn",
    location: "Singapore",
    jdUrl: "https://jobs.example.com/aws-pm",
    jdText:
      "Own regional product strategy, work with engineering and GTM teams, define roadmap, and drive adoption metrics.",
    notes:
      "需要先确认这个岗位是平台 PM 还是偏商业化 PM。如果偏 GTM，会降低优先级。",
    tags: ["PM", "出海", "英文面试"],
    createdAt: "2026-04-18T11:20:00.000Z",
    updatedAt: "2026-04-22T16:05:00.000Z",
    stageRecords: {
      opportunity: createStageRecord({
        takeaways: "值得先调研，但要确认 scope，不然容易准备发散。",
      }),
      research: createStageRecord({
        notes: "重点查团队组织结构和 KPI ownership。",
      }),
    },
  }),
  createSampleCard({
    id: "card-startup-fe",
    company: "某 AI 创业公司",
    role: "高级前端工程师",
    priority: "low",
    currentStageId: "practice",
    source: "朋友内推",
    location: "杭州",
    jdUrl: "https://jobs.example.com/ai-frontend",
    jdText:
      "搭建面向增长团队的营销工作台，负责可视化、低代码和数据洞察相关前端能力。",
    notes:
      "如果要继续推进，需要把可视化工程化、编辑器设计和性能优化案例准备完整。",
    tags: ["前端", "可视化", "低代码"],
    createdAt: "2026-04-16T08:00:00.000Z",
    updatedAt: "2026-04-23T21:30:00.000Z",
    stageRecords: {
      jd: createStageRecord({
        takeaways: "岗位看重工作台型产品、前端架构和复杂交互经验。",
      }),
      resume: createStageRecord({
        takeaways: "需要把复杂表单引擎和编辑器相关经历提前。",
      }),
      practice: createStageRecord({
        notes: "准备 3 个复杂交互性能优化案例。",
      }),
    },
  }),
];

export const DEFAULT_PREFERENCES: Preferences = {
  theme: "paper",
  compactMode: false,
  lastOpenedCardId: DEFAULT_CARDS[0]?.id ?? null,
};

export function createBlankCard(initialStageId: string): JobCard {
  const now = nowIso();

  return {
    id: createId(),
    company: "",
    role: "",
    jdUrl: "",
    jdText: "",
    source: "",
    location: "",
    priority: "medium",
    tags: [],
    notes: "",
    currentStageId: initialStageId,
    createdAt: now,
    updatedAt: now,
    stageRecords: {
      [initialStageId]: createStageRecord(),
    },
  };
}

export function getDefaultState(): AppState {
  return {
    providers: clone(DEFAULT_PROVIDERS),
    stages: clone(DEFAULT_STAGES),
    cards: clone(DEFAULT_CARDS),
    preferences: clone(DEFAULT_PREFERENCES),
  };
}
