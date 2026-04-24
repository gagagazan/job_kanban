# Job Kanban

一个为求职流程设计的纯前端 AI Kanban。

你可以把每个岗位机会当成一张卡片，在「公司调研 / JD 解读 / 简历要点 / 套磁策略 / 面试复盘 / 定向练习」这些阶段里流转。点开卡片后，会在右侧抽屉里看到该阶段的 Prompt 预览，并且可以：

- 复制当前阶段 Prompt
- 打开对应 AI 工具页面或 deeplink
- 手动回填 AI 对话链接
- 手动记录关键结论和阶段备注

所有数据都保存在浏览器 `localStorage`，并支持整包导入 / 导出。

## 技术栈

- Next.js 16 App Router
- TypeScript
- Tailwind CSS 4
- `@dnd-kit` 拖拽
- `zod` 导入校验
- Vitest + Testing Library

## 本地开发

```bash
npm install
npm run dev
```

默认地址：

- 开发模式: [http://localhost:3000](http://localhost:3000)

## 可用脚本

```bash
npm run dev       # 本地开发
npm run lint      # ESLint
npm run test      # Vitest 监听模式
npm run test:run  # Vitest 单次执行
npm run coverage  # 覆盖率
npm run build     # 静态导出到 out/
```

## 数据说明

本地存储拆成四份：

- `job-kanban.cards`
- `job-kanban.stages`
- `job-kanban.providers`
- `job-kanban.preferences`

导出文件是一个带版本号的 JSON 快照，结构如下：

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

当前导入策略是整包替换，不做 merge。

## Cloudflare Pages 部署

这个项目已经配置成 Next.js 静态导出，构建成功后会生成 `out/` 目录，可以直接部署到 Cloudflare Pages。

### 推荐方式：连 GitHub 自动部署

1. 把仓库推到 GitHub
2. 登录 Cloudflare Dashboard
3. 进入 `Workers & Pages`
4. 选择 `Create application` -> `Pages` -> `Import an existing Git repository`
5. 选择这个仓库
6. 构建配置填写：

- Framework preset: `Next.js (Static HTML Export)`
- Build command: `npx next build`
- Build output directory: `out`

### 可选：本地构建后手动上传

```bash
npm run build
npx wrangler pages deploy out --project-name <your-project-name>
```

## 推到 GitHub

如果你准备把当前目录发布到 GitHub：

```bash
git add .
git commit -m "Build job AI kanban"
git branch -M main
git remote add origin https://github.com/<your-name>/<repo>.git
git push -u origin main
```

## 当前实现范围

- 单看板
- 默认求职阶段，可重命名和排序
- 阶段 Prompt 模板配置
- Provider 配置与阶段 URL 覆盖
- 卡片拖拽换列
- 卡片详情抽屉
- 浏览器本地存储
- JSON 导入 / 导出

暂不包含：

- 后端存储
- 多人协作
- 登录体系
- AI 自动回写
- 附件上传
