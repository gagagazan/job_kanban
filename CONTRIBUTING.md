# Contributing

感谢你愿意改进 Job Kanban。这个项目是一个 local-first 的静态 Web 应用，维护重点是：不要上传用户求职数据、保持导入导出稳定、避免引入不必要的服务端依赖。

## 本地开发

需要 Node.js `>=20.19.0`，推荐 Node 22。

```bash
npm ci
npm run dev
```

默认开发地址：

- [http://localhost:3000](http://localhost:3000)

## 提交前检查

常规代码改动请运行：

```bash
npm run lint
npm run test:run
npm run build
npm audit --omit=dev
```

只修改文档时，至少运行：

```bash
npm run lint
```

## Pull Request Checklist

提交 PR 前请确认：

- 改动范围聚焦，没有混入无关重构。
- 已为行为变化补充或更新测试。
- 如果修改导入 / 导出数据结构，已同步 `lib/types.ts`、`lib/schema.ts`、`lib/storage.ts` 和 README。
- 如果修改 URL 模板、会话链接或 Markdown 渲染，已保留安全协议白名单。
- 如果修改依赖或脚本，已确认 `npm ci` 和 CI workflow 仍可运行。

## 产品边界

默认不要在 PR 中加入：

- 后端存储
- 登录体系
- 多人协作
- 附件上传
- 自动把用户数据发送给第三方 AI 服务

这些能力可能以后会讨论，但需要先明确隐私模型和迁移策略。

## 安全注意事项

应用允许用户导入 JSON、配置 URL 模板、记录 AI 会话链接。相关改动必须保持以下规则：

- 只允许打开 `http:`、`https:`、`mailto:` 链接。
- 拒绝 `javascript:`、`data:` 等可执行或高风险协议。
- 不要把用户输入直接写入 `dangerouslySetInnerHTML`。
- Markdown 渲染和导出都必须过滤不安全链接。
