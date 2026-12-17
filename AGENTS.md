# AGENTS.md

## 项目概览

DSH Code Review（`@michengai/dsh-code-review`）是 DeepSeek Harness 社区代码审查插件。用户通过 `/review` 选择范围或输入要求，独立子 Agent 自行读取 Git、源码、调用方和测试，再把报告交回主会话。它是原生插件，不是 `SKILL.md` 技能包，也不要求安装 Codex。

实现使用 TypeScript ESM、Cordis 与 DSH 原生服务。核心链路：`src/index.ts` 注册命令并交付报告；`src/selection.ts` 选择范围；`src/runtime.ts` 运行独立审查 Agent；`src/report.ts` 解析并渲染结果；`src/journal.ts` 持久化报告；`src/i18n.ts` 管理宿主与输出语言。

## 开发约定

- 修改 `src/` 中的实现。`lib/` 是随仓库和 npm 包发布的构建产物；源码改动后运行 `npm run build` 并同步 `lib/`，不要手改生成文件。
- `src/client.ts` 由 `scripts/build-client.mjs` 单独打包，不在 `tsconfig.json` 的 `tsc` 构建范围内。
- 保持审查由独立子 Agent 取证。交付时保留报告原文，不在主会话二次审查、改写发现或自动修复。

## 验证

- 常规改动运行 `npm run check`：构建、Node 测试与文档链接检查。
- 影响打包、依赖、安装或宿主链路的改动，再运行 `npm run verify:package`。
- 离线检查不替代真实模型、交互和审查质量验收；未执行在线验收时，明确保留这项验证缺口。

## 按需文档

- 使用方式、配置、宿主兼容性和完整入口表：读 `README.zh-CN.md`；面向用户的改动同步检查其他语言 README。
- 历史决策、交接背景与待办：读 `docs/00-交接入口/00-阅读导航.md`，按导航继续读取相关文档。

## Agent skills

### Issue tracker

GitHub Issues：议题与规格使用 `gh` CLI 读写。See `docs/agents/issue-tracker.md`.

### Triage labels

默认五角色：`needs-triage` / `needs-info` / `ready-for-agent` / `ready-for-human` / `wontfix`。See `docs/agents/triage-labels.md`.

### Domain docs

single-context：一个仓库共用一份根目录的 `GLOSSARY.md`，架构决定放 `docs/adr/`。See `docs/agents/domain.md`.
