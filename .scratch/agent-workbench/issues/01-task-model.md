# 01 — 任务模型与状态机

Type: grilling
Status: resolved

## Question

看板上的**一单**到底是什么？

需要定下：

- **实体**：复用 `team_task`（版本化快照、`expectedRevision` CAS、依赖 DAG、owner、`maxTasks` 默认 256），还是引入新实体？若复用，工作台专有的字段（原始链接、资源快照、派单历史）往哪放？
- **状态机**：有哪些态，谁写、什么时候写。候选：待派 / 已派 / 在跑 / 阻塞 / 待审 / 完成 / 失败 / 取消。哪些态由子代写、哪些只能由主脑写？
- **原始 issue 与任务单的关系**：Jira 取来的一条 issue 是 1:1 对应一单，还是 1:N（拆成设计/代码/审查多单），还是只存链接 + 一份快照？改了 Jira 之后快照过期怎么办？
- **详情字段**：任务详情面板至少要有哪些字段，才能同时支撑"看板详情"和"主脑交接给下一单"？

## Answer

**两张单，各写各的状态，都能被看板看见。**

- **实体**：`工作项`（work item）— 1:N → `执行单`（`team_task`）。
  - 工作项 = 内网平台取回的一条原始任务，看板左栏一行。**id 用 `source:key`**（如 `jira:SSO-142`），天然幂等——同一条 Jira 单不会被收两次。
  - 执行单 = `team_task`，子代能 claim / reassign / complete，依赖走 `blockedBy`。工作台**不改**它。
- **准入**：只收主脑决定要做的。看板是工作队列，不是 Jira 镜像。
- **状态分两套，并排显示**：
  - 工作项（主脑写）：`captured` 取回 / `split` 已拆单 / `running` 进行中 / `awaiting` 待审 / `done` 完成 / `failed` 失败 / `held` 搁置。
  - 执行单（原生四态）：`pending` / `in_progress` / `completed` / `deleted`。
  - **不一致就是信号**：工作项 `running` 而名下无 `in_progress` 单 → 标黄（主脑以为在跑，实际空转）；执行单在跑而工作项没标 → 也标黄。
- **快照**：建工作项时存一份（标题、优先级、状态、链接、取回时间）。心跳只重拉**名下还有未完成执行单**的工作项；行上标"快照于 X 前"，不假装新鲜。
- **工作项字段**：`id`、`source`（系统 + key + url）、`title`、`priority`、`status`、`teamTaskIds[]`、`snapshot{title,priority,status}`、`snapshotAt`、`note`（主脑为什么收它，一句话）。详情面板 = 这些 + 名下执行单的 owner 与状态。
- **落地机制**（proj-feasibility 核实）：第三方 bundle **不能新增会话事件**，但**能注册投影**。索引由主脑通过 bundle 自带的工具写，参数落在 `tool/call`，投影只折叠这些调用。因此索引可回放、刷新后能重建、自动进 `sessions.list`，不需要 HTTP 路由，也不需要额外存储层。
