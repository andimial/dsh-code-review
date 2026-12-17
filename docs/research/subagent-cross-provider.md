# 子 Agent 跨 LLM provider 路由调查

## 范围

- 当前插件：`src/runtime.ts`、`src/index.ts`、`README.zh-CN.md`、I004/I006 既有迭代笔记。
- 当前宿主一手源码：DeepSeek Harness 内 `@deepseek-ai/dsh-subagent`、`dsh-subagent-spawn-in-process`、`dsh-agent`、`dsh-llm`、`dsh-tool-subagent`，均为 `0.3.0-rc.3`。
- 最低支持版一手发布包：npm `@deepseek-ai/dsh-subagent@0.2.2-rc.1`、`dsh-agent@0.2.2-rc.1`、`dsh-subagent-spawn-in-process@0.2.2-rc.1`。
- 既有笔记只记录同 provider 的可选 `reviewModel`，无法回答跨 provider 的字段、继承、授权和失败语义，因此新查。

## 已证实事实

1. **两个 provider 不是同一概念。** `startActivation({ provider: 'spawn' })` 选择子 Agent 执行后端；`agentOptions.provider` 选择 LLM provider。当前需求针对后者。当前插件只传 `agentOptions.model`，所以 LLM provider 继续继承父 Agent。依据：`src/runtime.ts:131-147`；宿主 `dsh-tool-subagent/src/index.ts:50-52,58-62`。
2. **最低版已具备跨 LLM provider API。** `0.2.2-rc.1` 的 `AgentOptions` 已含独立可选 `provider`、`model`、`reasoningEffort`；`SubagentStartRequest.agentOptions` 已存在；spawn 后端声明 `agentOptions: true` 且 `inheritsParentContext = false`。依据：npm 发布包内 `lib/types/runtime-types.d.ts:27-36`、`lib/types/types.d.ts:153-160`、`lib/index.js:22-27`。
3. **当前版保持同一能力。** `0.3.0-rc.3` 的 `AgentOptions.provider` 要求调用时有注册 adapter，`model` 由所选 provider 解释；spawn 同样支持 `agentOptions`。依据：宿主 `dsh-agent/src/runtime-types.ts:32-40`、`dsh-subagent-spawn-in-process/src/index.ts:28-43`。
4. **覆盖按字段合并。** 两版均先取父 Agent 的 provider/model/reasoningEffort/maxTokens，再展开请求覆盖；provider 或 model 改变且未显式给 reasoningEffort 时，删除继承的 effort，让新路由使用自己的默认值。依据：`0.2.2-rc.1` 包内 `lib/types/child-agent.js:74-91`；宿主 `dsh-subagent/src/child-agent.ts:91-111`。
5. **底层合并允许只给 provider，但官方模型工具不允许显式路由只给一半。** 官方 `subagent` 工具要求显式选择时 `provider` 与 `model` 同时提供，并对完整路由做 allowlist 校验。依据：宿主 `dsh-tool-subagent/src/model-selection.ts:126-150`。只给 provider 的底层合并会保留父 model，不构成可靠的跨 provider 默认模型发现机制。
6. **当前版会在子 Agent 物化前校验显式路由。** `0.3.0-rc.3` 在任一 provider/model/reasoningEffort 覆盖存在时调用 `llm.resolveCallConfig`；未注册 provider 报 `NO_ADAPTER`。模型 catalog 对核心路由是 advisory，不是核心路由白名单。依据：宿主 `dsh-subagent/src/manager.ts:354-374,726-738`、`dsh-llm/src/index.ts:693-700,746-760,1015-1018`。
7. **Host 的模型选择 allowlist 位于官方 tool 层，不是已查 direct service 路径的通用校验。** 官方 tool 在 `requestedAgentOptions` 中调用 `assertAllowedModelSelection`；插件当前直接调用 `ctx.subagents.startActivation`。插件配置是否应受该 allowlist 约束，是产品/安全边界决策，不能从 API 能力自动推出。依据：宿主 `dsh-tool-subagent/src/index.ts:288-318`、`dsh-tool-subagent/src/model-selection.ts:143-158`；插件 `src/runtime.ts:131-151`。
8. **不需要为跨 provider 新增 spawn 协议。** 插件已分别适配 `0.2.2-rc.1` 的嵌套 `request.agentOptions` 与后续扁平 `agentOptions`；两种形状都能携带 `provider`。依据：`src/runtime.ts:130-150`；上述两版类型与实现。

## 版本与验证边界

- 源码核对覆盖最低版 `0.2.2-rc.1` 与当前版 `0.3.0-rc.3`；未逐版核对中间 RC。
- `0.2.2-rc.1` 的 `startLocal` 已合并并持久化 provider/model，但所查段落没有当前版的启动前 `validateModelSelection`；旧版非法路由的精确失败阶段未做在线实测，不能宣称与当前版完全一致。
- 未执行真实模型调用、跨 provider 在线验收或 UI 验收；本笔记只证明 API 与源码语义。

## 留给讨论的决策

- 配置形态及旧 `reviewModel` 兼容规则。
- 显式跨 provider 时是否强制同时配置 model。
- 是否遵守 Host 的 Subagents allowlist。
- 路由失败是否允许回退父模型，以及报告是否展示实际路由。

## 一手来源

- 当前宿主根：`E:\Program Files\DeepSeek Harness\resources\app.asar\dsh\node_modules\@deepseek-ai\`，上文路径均相对于此根。
- https://registry.npmjs.org/@deepseek-ai/dsh-subagent/-/dsh-subagent-0.2.2-rc.1.tgz
- https://registry.npmjs.org/@deepseek-ai/dsh-agent/-/dsh-agent-0.2.2-rc.1.tgz
- https://registry.npmjs.org/@deepseek-ai/dsh-subagent-spawn-in-process/-/dsh-subagent-spawn-in-process-0.2.2-rc.1.tgz
