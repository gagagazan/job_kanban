# Job Kanban

[![Live Demo](https://img.shields.io/badge/demo-job--kanban.a--zan.xyz-235d63)](https://job-kanban.a-zan.xyz/)
[![CI](https://github.com/gagagazan/job_kanban/actions/workflows/ci.yml/badge.svg)](https://github.com/gagagazan/job_kanban/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black)](https://nextjs.org/)

一个 local-first 的求职 AI Kanban，用一张看板跟进岗位机会，沉淀每个阶段的判断、素材和 AI 对话。

- Live Demo: [https://job-kanban.a-zan.xyz/](https://job-kanban.a-zan.xyz/)
- 数据只保存在当前浏览器的 `localStorage`
- 不需要登录、没有后端服务、不会上传求职数据

![Job Kanban screenshot](./docs/screenshot.jpeg)

## 功能

- 用卡片管理岗位机会，并在不同求职阶段之间拖拽流转
- 内置「机会池 / 公司调研 / JD 解读 / 简历要点 / 套磁策略 / 面试复盘 / 定向练习」等默认阶段
- 每个阶段都有可编辑的 Prompt 模板，并支持一键复制
- 可配置 ChatGPT、Gemini、Claude 或自定义 AI 工具入口
- 在卡片抽屉中记录 AI 会话链接、关键结论、JD 摘要和全局备注
- 支持 JSON 整包导入 / 导出，方便迁移浏览器数据
- 支持单张岗位卡片 Markdown 导出
- 纯静态部署，适合 Cloudflare Pages、GitHub Pages 或任意静态站点服务

## 技术栈

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- `@dnd-kit` 拖拽
- `zod` 导入校验
- Vitest + Testing Library

## 本地开发

需要 Node.js `>=20.19.0`，推荐使用 Node 22。

```bash
npm ci
npm run dev
```

默认开发地址：

- [http://localhost:3000](http://localhost:3000)

## 常用脚本

```bash
npm run dev       # 本地开发
npm run build     # 静态导出到 out/
npm run preview   # 用静态服务器预览 out/
npm run start     # 等同于 npm run preview
npm run lint      # ESLint
npm run test      # Vitest 监听模式
npm run test:run  # Vitest 单次执行
npm run coverage  # 覆盖率
npm audit --omit=dev  # 检查生产依赖安全告警
```

## 数据与隐私

Job Kanban 是 local-first 工具。默认情况下：

- 岗位卡片、阶段配置、Provider 配置和偏好都保存在浏览器 `localStorage`
- 应用不包含账号体系，不会把卡片、JD、备注或 AI 会话链接上传到服务器
- 导出文件是一个带版本号的 JSON 快照
- 导入策略是整包替换，不做 merge

本地存储键名：

- `job-kanban.cards`
- `job-kanban.stages`
- `job-kanban.providers`
- `job-kanban.preferences`

导出结构：

```ts
type ExportBundleV1 = {
  meta: { version: "1"; exportedAt: string };
  providers: AiProvider[];
  stages: StageConfig[];
  cards: JobCard[];
  preferences: {
    theme: "paper" | "night";
    compactMode: boolean;
    lastOpenedCardId: string | null;
  };
};
```

## URL 安全策略

用户可以导入 JSON、配置 AI Provider URL、填写阶段 URL Override 和 AI 会话链接。应用只会打开安全协议链接：

- `http:`
- `https:`
- `mailto:`

其他协议会被忽略，避免不可信导入数据生成可执行链接。

## 部署

项目已配置为 Next.js 静态导出。构建成功后会生成 `out/` 目录，可以部署到 Cloudflare Pages 或任意静态站点服务。

Cloudflare Pages 推荐配置：

- Framework preset: `Next.js (Static HTML Export)`
- Build command: `npm run build`
- Build output directory: `out`

手动部署示例：

```bash
npm run build
npx wrangler pages deploy out --project-name <your-project-name>
```

## CI

仓库内置 GitHub Actions，会在 push 和 pull request 时执行：

- `npm ci`
- `npm run lint`
- `npm run test:run`
- `npm run build`
- `npm audit --omit=dev`

## 当前范围

已包含：

- 单看板
- 默认求职阶段，可重命名和排序
- 阶段 Prompt 模板配置
- Provider 配置与阶段 URL 覆盖
- 卡片拖拽换列
- 卡片详情抽屉
- 浏览器本地存储
- JSON 导入 / 导出
- 单卡片 Markdown 导出

暂不包含：

- 后端存储
- 多人协作
- 登录体系
- AI 自动回写
- 附件上传

## Contributing

欢迎 issue 和 pull request。开始前请先阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。

如果你发现安全问题，请阅读 [SECURITY.md](./SECURITY.md)，不要直接在公开 issue 里贴出可利用细节。

## License

[MIT](./LICENSE)
