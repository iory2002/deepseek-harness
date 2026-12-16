# PCSW

PCSW（Agent workbench）是一个装进 DeepSeek Harness profile 的本地协作工作台 bundle：整页看板、主脑工具、四个角色 preset、Host 托管心跳，以及五张假 Jira 工单。面向单人本机使用，不包含多人身份、权限或共享写入。界面按 Apple Human Interface Guidelines 设计，支持 375 / 768 / 1440 宽度和浅色、深色外观。

## 装了什么

| 部分 | 内容 |
|---|---|
| Host 半 | `workbench_item_set` / `workbench_item_list` 的投影、宿主读数和心跳调度 |
| 主脑 preset | `workbench-lead`：挂工作台工具、团队工具（由 profile 的 Team 模式开启）、`interrupt_agent` 和固定的 `allowedAgentPresets` |
| 角色 preset | `wb-design` / `wb-code` / `wb-docs` / `wb-review` |
| 派单卡 | `roles/wb-*.md`，由 `list_roles` 工具按文件扫描后交给主脑 |
| 看板 | 侧栏「PCSW」入口 + 四列泳道 / 列表视图、详情 sheet、子智能体与主机读数 |
| 假 Jira | `jira-fixture.json` 中 5 张工单，以及同源演示看板 |

## 安装

在 DSH 的 **Plugins** 页面用 **Add plugin** 选择本目录，或使用当前 profile：

```sh
pnpm dsh plugin --profile <name> add ./my-dev/agent-workbench
```

本 bundle 没有 npm 依赖。Host 服务只使用 Node 内置模块，`client.js` 只通过浏览器模块表读取 React。

## 使用

1. 新建会话并选择 `Workbench lead` preset。bundle 同时把新根会话的 Team 模式默认打开；团队任务工具会随 Team 模式挂给主脑和子智能体。
2. 打开左侧的「PCSW」。
3. 对主脑说：「把 Jira 里我的 P1 收进来」。主脑会调用 `workbench_jira_list` 读取本地假工单，用 `workbench_item_set` 收下决定要做的工单，再拆成 `team_task` 派给角色。
4. 子智能体完成后，主脑在会话里收到完成通知；Host 在有 `in_progress` 执行单时维护每 10 分钟一次的 `Workbench heartbeat` schedule，没有在跑执行单时删除它。

角色卡由 `list_roles` 按 `roles/*.md` 动态读取。增加一个角色只需要：新增 `roles/<preset-id>.md`、新增对应 preset 行、把 id 加进主脑 `tool-subagent` 的 `allowedAgentPresets`，不需要改工具代码。

## 假 Jira 数据

Jira 目前没有真实连接。`jira-fixture.json` 里是 5 张合成工单（SSO-142、API-87、OPS-9、SSO-150、PAY-23），只带 `example.com` 链接。来源字段：

- `workbench_jira_list` 把工单作为工具结果交给主脑；
- 看板在没有真实工作项索引时显示同一份数据的演示卡片，并明确标「演示数据」；
- 主脑收下第一条真实索引后，看板自动改用索引，不再显示演示卡片。

以后接入现成 Jira MCP 时，替换 `jira.js` 的读取路径即可；工作项工具和看板不需要改。

## 工作项索引

索引是 `agentWorkbench` 会话投影，只折叠**成功**的 `workbench_item_set` `tool/result`。`tool/call` 先用于按 `callId` 配对参数，失败或参数非法的调用不会进入索引。写入语义：

- `id` 是 `source:key`；创建时省略 `expected_revision`，更新时必须带当前 `revision`；
- 版本过期返回 `WB_STALE_REVISION`，索引满且没有可淘汰的已完成或失败项时返回 `WB_INDEX_FULL`；
- 默认最多保留 200 项；超过时淘汰最旧的 `done` / `failed` 项；
- 投影状态版本变更时提升 `stateVersion`，旧 checkpoint 会从日志重放。

`workbench_item_list` 让主脑在上下文压缩或会话恢复后重新找回索引。执行单始终读原生 `agentTeam` 投影，不折进工作项状态；两者不一致时看板标黄，不自动改状态。

看板读取 `useSessions` 列表摘要和当前根的完整投影，沿 `parentId` 上溯到根后取 `agentTeam`、`subagentCatalog`、`subagentTiming`、`usage` 和 `contextPressure`。它不调用 `refreshProjections`；冷会话没有实时推送时可能只拿到摘要或空值。

## 配置

`cordis.patch.yml` 的 `agent-workbench` 行：

| 键 | 默认 | 含义 |
|---|---|---|
| `indexCap` | `200` | 工作项索引上限 |
| `concurrency` | `3` | 主脑派单时的并发上限，写入主脑 prompt |
| `heartbeatPeriodSeconds` | `600` | Host 心跳 schedule 周期，最小 60 |
| `stuckThresholdSeconds` | `900` | 子智能体最后活动超过该值标「疑似卡住」 |
| `retryLimit` | `1` | 失败子代在同一执行单上可重试的次数，写入主脑 prompt |

当前 bundle 把 `agent-team.defaultEnabled` 设为 `true`，新根会话默认开启 Team 模式。

## Host 路由与读数

`GET /api/agent-workbench/state` 返回：

- 假 Jira 工单与演示看板；
- 当前 Host 的 CPU、内存、磁盘读数（整机口径，单独标注）；
- `workbench` 心跳 schedule 的状态与最近投递时间；
- 当前解析后的配置。

这些读数与工作项投影分开：Host 数据读取失败时看板保留索引和任务板，并显示错误条。

## 已知限制

- Jira 只有本地假数据，没有真实 MCP 连接。
- 并发控制、失败后重试一次、中断后的 release/reassign 由主脑按 prompt 和团队工具执行，Host 不复制这些决策；`retryLimit` 不会自动限制子智能体调用。
- 工作项索引不折叠 `tool/ptc-dispatch`；主脑 preset 目前挂的是原生工具，不走 PTC。
- 删除或禁用本 bundle 不会自动删除已经由 Host 创建的 `Workbench heartbeat` schedule；需要在自动化任务里手动删除。
- 子智能体的角色来自 `agentPreset` 投影；没有该投影的旧会话会显示通用「子智能体」标签。
- 看板不读取未打开会话的完整投影，也不调用 `refreshProjections`。
- 演示看板中的子智能体是本地 fixture，不是运行中的 Agent。

## 验证

```sh
node verify.mjs
node --check index.js
node --check tools.js
node --check projection.js
node --check jira.js
node --check client.js
```

`verify.mjs` 覆盖投影的成功/失败配对、版本 CAS、索引上限、非法参数忽略和角色卡读取。
