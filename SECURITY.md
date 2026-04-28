# Security Policy

## Supported Versions

当前仓库只维护 `main` 分支上的最新版本。

## Reporting a Vulnerability

如果你发现安全问题，请不要在公开 issue 中贴出可利用细节。

推荐方式：

1. 使用 GitHub 的私有安全报告功能（如果仓库已启用）。
2. 如果私有安全报告不可用，请先创建一个不含利用细节的 issue，说明你希望私下报告安全问题，维护者会继续沟通。

请尽量提供：

- 受影响版本或 commit
- 复现步骤
- 影响范围
- 建议修复方向

## Security Scope

这个项目是纯前端、local-first 应用，没有后端服务和账号系统。重点关注：

- 导入 JSON 中的恶意数据
- AI Provider URL 和阶段 URL Override
- AI 会话链接
- Markdown 粘贴、预览和导出
- 依赖供应链安全

外部链接只允许以下协议：

- `http:`
- `https:`
- `mailto:`

其他协议应该被忽略或拒绝。
