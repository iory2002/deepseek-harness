# 设计规格 — 多智能体协作工作台（DSH 内，单人本机）

> 状态：可评审 · 依据本图 12 张票与决策记录（[map.md](map.md)）。
> 一句话：在 DeepSeek Harness 里用**一个 bundle** 搭一张工作台 —— 主脑从内网平台（经现成 MCP）取任务、按优先级派给只做一件事的子智能体，看板让这一切可见。

## 1. 目标与非目标

**目标**

- 单人本机使用：主脑（root Session）+ 子智能体（子 Session）+ 一张整页「工作台」看板。
- 主脑负责取单、拆单、派单、验收、交接；子智能体每次只做一件事（设计 / 代码 / 文档 / 审查），完成后回到主脑。
- 看板同时呈现：工作项（来自内网平台的任务）+ 执行单（`team_task`）+ 子智能体状态与可测执行信号。
- 关键结论持久化在会话日志里，可回放、可重建、重启后可恢复。

**非目标**

- 多人共享、身份、权限、可见性（那是另一张图 `team-shared-workspace`）。
- 本规格**不**包含实现代码；实现交后续会话。
- 内网平台适配层（任务源就是现成 MCP，不另设计）。
- 修复 DSH 上游缺口：跨进程共享任务板、worktree 隔离、owner 自动释放、多人同看一条会话。
- 子代派生孙代（`maxDepth` 保持 1）。
- 按子智能体归属 CPU / 内存 / 磁盘（已证伪并删除，见 §7）。

**结构硬约束（不变量）**

1. 双实体 1:N：工作项 → 执行单；执行单就是 `team_task`，不改 DSH 包。
2. 主脑接力交接，`maxDepth = 1`。
3. 监控 = 事件驱动为主 + Host 托管的定时心跳；心跳只在有在跑执行单时存在。
4. 索引是折叠自家工具调用的投影；单写者（只有 lead 的工具挂载）。
5. 看板锚定：默认唯一工作台；将来多棵树时跟随当前视图，沿 `parentId` 上溯到根再读 `agentTeam`。
6. 角色 = preset（执行面）+ 派单卡（认知面）；工具面是真裁。
7. 只显示测得准的信号；不用宿主读数冒充子代。
8. 主脑上下文不设硬停，靠 DSH 自动压缩 + 状态外置 + 主脑自律。

## 2. 产品形态与装配

一个 **my-dev 风格的自定义 bundle**（`private: true`，`dsh.bundle.patch` 指向 patch 文件），装进 profile（`dsh plugin --profile <name> add ./my-dev/agent-workbench`）。三块内容：

| 部分 | 内容 |
|---|---|
| **presets/** | 四份角色 preset（` @deepseek-ai/dsh-agent-preset` 行），加一个 `lead` preset（挂工作台工具、开启 team 工具与 `interrupt`、固定 `allowedAgentPresets`） |
| **roles/** | 四张派单卡 `.md`，由 Host 半的 `list_roles` 工具交给主脑 |
| **Host 半** | `workbench_item_set` / `workbench_item_list` / `list_roles` 工具；工作项索引投影；心跳生命周期管理；整机读数采集（可选） |
| **Client 半** | 整页「工作台」：`main` keyed 槽 + `sidebar.panellist` 侧栏入口 |

**装配前提**

- 把 preset id 加进 lead 的 `tool-subagent` 的 `allowedAgentPresets`（patch 整行替换 config，要连 `provider` / `toolName` / `modelSelection` 一起重述）。
- 打开 lead 的 `tool-subagent-control` 的 `interrupt: true`（shipped preset 默认关，不开则主脑没有中断手段）。
- 打开 team 模式：`team/mode` 按根 Session 保存、新 Session 默认关；lead preset / profile 设 `defaultEnabled: true`，或首轮显式开启。
- 挂 `schedule` 服务（web-app profile 默认有）；Host 半用它托管心跳。

## 3. 数据模型

### 3.1 工作项（work item）——主脑的意图

| 字段 | 说明 |
|---|---|
| `id` | `source:key`（如 `jira:SSO-142`），天然幂等，同一条平台单据不会被收两次 |
| `source` | 系统 + key + url |
| `title` | 标题 |
| `priority` | 主脑收下时落的 `P0–P3`（P0 最高）；Jira priority 只作建议输入 |
| `status` | `captured` / `split` / `running` / `awaiting` / `done` / `failed` / `held` |
| `teamTaskIds[]` | 名下的执行单 |
| `snapshot` | 建项时的一份快照：标题、优先级、状态 |
| `snapshotAt` | 快照时间（看板标新鲜度） |
| `capturedAt` | 收下时间（同优先级排序用） |
| `note` | 主脑为什么收它，一句话 |
| `revision` | CAS 用；每次修改递增 |

- **准入**：只收主脑决定要做的。Jira 里派给我但没被收下的不进看板 —— 看板是工作队列，不是平台镜像。
- **快照**：心跳只重拉那些**名下还有未完成执行单**的工作项；行上标"快照于 X 前"，不假装新鲜。
- **状态是意图**：主脑写，允许与执行单不一致。

### 3.2 执行单（`team_task`）——子智能体的事实

沿用 `packages/team/agent-team` 的 `TeamTaskSnapshot` 原样：`subject`、`description`、`status`（`pending` / `in_progress` / `completed` / `deleted`）、`ownerId`、`ownerName`、`blockedBy`、`writeScopes`、`revision`。工作台**不改**它。

- 子代可 `claim`，只有 root 可 `reassign` / `reopen`，owner 或 root 可 `release` / `complete`。
- owner **不会自动释放**：owner 指向被中断但仍存在的子会话时，任务会停在 `in_progress`，必须显式 `release` / `reassign`。
- 没有"任务变更唤醒"：`team_task` 的变更不触发任何 turn。

### 3.3 双态并列

- 工作项状态由主脑写（意图）；执行单走原生四态（事实）。看板并排显示。
- **不一致标黄**：工作项 `running` 而名下无 `in_progress` 单 → 标黄（"主脑以为在跑，实际空转"）；执行单在跑而工作项没标 → 也标黄。标黄只是提示，**不自动改状态**。

### 3.4 工作项索引的存储

索引 = bundle 的 Host 半写工具调用、再由自定义投影折叠出的状态（可回放、刷新可重建、自动进 `sessions.list`）：

- **写**：`workbench_item_set` 一次一项，更新必须带 `expectedRevision`（不符报 `WB_STALE_REVISION`）。主脑可在同一 turn 连发多次批量改。
- **读**：`workbench_item_list` 返回 id / 标题 / 优先级 / 状态 / 执行单 id。上下文被压缩或会话重启后，主脑靠它找回"我收过哪些单"。
- **折叠**：只认**成功的 `tool/result`**（`message.isError !== true`），用 `callId` 配对 `tool/call` 取参数（`arguments` 是原始 JSON 字符串，要解析 + 校验；非法参数忽略、**不抛错**）。`tool/call` 在策略/校验/执行前就写入 —— 只折它会把失败调用算进去。若 lead 将来拿到 `run_code`，还要同时折 `tool/ptc-dispatch`。
- **保留**：已完成/已失败保留（看板折叠）；上限 200，超了在折叠里自动淘汰最旧的已完成；没有可淘汰项时创建被工具拒绝。
- **只有 lead 挂这两个工具**（四份角色不挂），子代不能改索引。
- **wire**：`summary`（进 `sessions.list` 行）= id、title、priority、status、执行单计数；`view` = 全量。
- **折叠边界**：只折自家工具调用；`team/task` **不**折进工作项状态（不一致只标黄，看板读 `agentTeam` 并排合成）。
- **版本**：折叠语义/字段变更必须 bump `stateVersion`，旧 checkpoint 丢弃并从 `init` 重放历史。
- 第三方 bundle **不能新增会话事件**（未知事件会让日志下次冷开被拒），但**能注册投影**。这是索引只能"折叠已有事件"的原因。

## 4. 流程

### 4.1 取单

主脑用现成 MCP（Jira / Jenkins / GitLab / Confluence / Figma）取任务；判断是否值得做；收下则 `workbench_item_set` 建工作项（捕获快照、落优先级）。

### 4.2 拆单

主脑建 `team_task`（`blockedBy`、`writeScopes`），串行链一次写全 `blockedBy`（设计 → 代码 → 审查）。同一工作项可并行拆多单，但**代码单串行**（同工作区无文件锁，`writeScopes` 只警告）。依赖边是**计划**，主脑接力是**执行**；改道必须显式改边。

### 4.3 派单循环（所有唤醒共用一个幂等循环）

触发：完成通知 / 心跳 schedule / 用户消息。每次：

1. 读任务板（`agentTeam`）与工作项索引；
2. 重拉"名下仍有未完成执行单"的工作项快照（MCP）；
3. 找 `ready` 且无 owner 的执行单，按工作项 `P0–P3` 排序（同级按收下时间），派到并发上限；
4. 有在跑的执行单时，确保心跳 schedule 存在；没有则删除；
5. 超时 / 卡住 / 失败的执行单 → 失败回收（§4.6）。

- **去重**：不建额外去重状态。通知与心跳可能同时到；每轮先读板子真相，只派 `ready` 且无 owner 的单；`expectedRevision` CAS 防并发写，在跑名单是第二道闸。
- **并发上限可配、默认 3**（≠ DSH 的 8 槽硬上限）。超出的执行单 `pending` 无 owner，看板标"排队中"。**绝不拿 `ACTIVATION_LIMIT_REACHED` 做流控**。
- **派错角色**：`agent_preset` 不在 allowlist → `PRESET_NOT_ALLOWED`；id 不存在 → `agent-preset/not-found`（带 available 列表）。child 不启动，工具返回 errored result。**不设兜底 preset**。

### 4.4 完成与交接

子代完成 → 运行时向主脑会话投完成通知（含结果）→ 主脑收下、更新工作项状态、派下一单（把上一单结论作为下一单 prompt 前置）。**子代只返回结果，交接由主脑接力**；`maxDepth = 1`，子代不派生孙代。

注意：完成通知**只在主脑在线时投递**，离线不补投 → 由心跳读板发现。

### 4.5 监控与心跳

- **事件驱动为主**：子代完成自动给主脑一轮。
- **Host 托管心跳**：有在跑执行单 → 确保一条 `schedule`（RRULE 每 10 分钟，target = 主脑 session）存在；没有 → 删除。主脑不负责排/删。
- 为什么是 `schedule`：`goal` 不是定时（idle 就连续续轮，且 session-start/resume/fork/插件重载会 disarm）；`wait_agent` 只能在已有 turn 内阻塞、看不到 `followup`（它进 nextTurn）。`schedule` 持久在 Host、跨重启保留、到点 resolve/resume 目标 Agent 再投递。
- 代价：每次心跳是一条 `source.kind='schedule'` 的 **user 消息**，进会话日志与模型输入，开真实 turn 烧 token。投递与回执非原子，崩溃可重复投递 → 循环必须幂等。
- 重启后 recurring 只补**最新一次漏掉的触发**（无重试循环、不补积压）；主脑上线读一次板就补齐。

### 4.6 卡住、失败与回收

- **"在跑" vs "疑似卡住"**：Host 读子会话 `subagentTiming.active.through`（最后活动时间），超过 **15 分钟**无新事件（≈ 两个心跳周期）→ 标"疑似卡住"。**不以总墙钟超时判定**。`list_agents` 的 `running`/`inactive` 不区分完成/失败/中断，主脑工具也拿不到活动时间 → 判定只能由 Host 做。
- **处置者是主脑**：心跳唤醒时在板上看到标记，自己决定 interrupt → `release`（回 `pending`）→ reassign 重派或改派，或标失败交人。Host 只标黄 + 唤醒，不自动中断。
- **失败重试**：`stopReason=error` 时同一执行单 `reassign` 给新子代**自动重试 1 次**（同 preset 同模型）；仍失败 → 标 `failed`、看板转红、工作项落 `failed`。重试次数记在执行单上。
- **中断 = 取消**：`interrupt_agent` 后 `release` 回 `pending`，**不消耗重试次数**；只有 error 才计数。`stopReason='aborted'` 与其他 abort 来源无法区分 → "取消"由主脑自己记，不能靠解析通知。
- **激活失败**（start 就抛错）是工具内报错、无通知，主脑当轮就知道。

### 4.7 重启恢复

- 心跳 schedule 持久在 Host；主脑会话 inactive 时到点会先 resume 再投提醒。
- 主脑上线后先读板（`agentTeam` + 索引）补齐状态；子代结果若不补投，靠板子发现。
- 看板对冷会话**不补**（见 §5）。

### 4.8 上下文与预算

- 压缩交给 DSH 的 `compaction-basic`（`auto` 默认开）：`agent/pre-step` 到阈值（`thresholdRatio` 默认 0.8、headroom 65536、保留尾部 `retainRatio` 0.16）就压缩：先剪枝过大的工具结果，再把旧跨度换成一条 `<compacted-summary>`；被遮住的事件仍在日志里，只是不再进模型请求；`CONTEXT_WINDOW_EXCEEDED` 时强制压缩并重试一次。没有模型可调的压缩工具（只有人类 `/compact`）。
- **不设硬停**：预算耗尽不阻止派单。**状态外置** —— 关键结论写进工作项索引 / 任务板，主脑每轮从板子重建"现在有什么"，不靠上下文记忆；压缩只保证摘要文本，子代结果细节落在被压段就只剩摘要。
- **看板显示占用**：顶栏显示 `contextPressure` 的 `projectedTokens / contextWindow`（标"约"）。不用 `sessionStats`（没有输入 token / 剩余量）。Host 读 live 投影；冷会话只有可能滞后的缓存。
- **自律**：主脑 prompt 写明"接近压缩阈值就先收尾尾部、别新开单"。
- **不做**：阈值 `steer` 提醒、`tools/pre-execute` deny 派单硬停、会话级暂停（DSH 没有该 API，只有 `agent.cancel` 中止当前 turn）。

## 5. 看板（Client 半）

**位置**：整页，`main` keyed 槽（不绑 Session）+ `sidebar.panellist` 侧栏入口；**默认唯一工作台**。

**布局（选 C：泳道 + 抽屉）**

- **顶栏**：标题「工作台」；团队 = 当前会话的根；心跳状态（上次 / 周期）；"主脑正在想"状态 chip + 一句当前计划；`contextPressure` 占用（约）。
- **主视图 = 四列泳道，带计数**：待开工（`captured`/`split`）/ 进行中（`running`）/ 待审（`awaiting`）/ 已完成·失败（`done`/`failed`/`held`）。卡片 = 优先级、标题、执行单 chips（角色 + 状态）、不一致/卡住/失败标记。列头计数 + 卡片直接回答"现在几单在跑、卡在哪"。
- **任务详情 = 右侧抽屉**（点卡片打开，未选中不占版面）：标题、优先级、来源链接、状态、快照时间、收下原因、名下执行单（角色 + owner + 状态 + 最后活动）。
- **底栏**：子智能体 chips（名字 + 角色 + 状态 + 墙钟 / 轮次 / token）；整机读数（宿主口径，显式标注）放末尾；**不做**每子代的 CPU / 内存 / 磁盘。
- **状态**：空（引导句：去主会话说"把 Jira 里我的 P1 收进来"）；索引失败（错误 banner、任务板照常显示、不静默）；主脑正在想（顶栏 chip）；正常。
- **窄窗口**：泳道降 2 列，底栏换行；桌面端（Electron）不单独设计。
- **原型整改项**：抽屉会盖住最右一列（实现时让出泳道右侧宽度或加遮罩）、× 贴屏幕边、底栏与原型浮条重叠（原型自身问题）。

**锚定（读哪棵树）**

- 当前会话 → 从 `sessions.list` 中 `retainedBy.mainView > 0` 的行取当前会话 → 沿 `parentId` 上溯到根 → 读根的 `agentTeam`。在子智能体会话里打开看板，显示它所属的那棵树，不是空白。没有当前会话取最近活跃的一棵。
- `main` 是 `keyed` + `scope:'root'`，拿不到 `useSession` / `useProjection`；用 `useSessions` + 自行上溯。
- **冷会话不补，只靠推送**：打开看板不对锚定会话调 `refreshProjections`；冷会话没有实时推送，看板可能先空，直到那条根会话被打开/激活。不为此加刷新按钮或轮询。
- 不做工作台选择器、不同时列出所有树。

**数据来源与订阅**

| 数据 | 来源 |
|---|---|
| 工作项列表与详情 | 自定义投影（折叠 `workbench_item_set` 的成功调用） |
| 执行单 | `agentTeam` 投影（per-Session、以根会话为 key；Host 每个改动事件后整块广播；子会话为空） |
| 子智能体状态 | 子代 catalog / `list_agents` 的读法（`useSessions` + `refreshProjections` 补读）；`ui-agent-team` / `ui-subagent` 的**代码不能外借**（feature 插件禁止运行时互相 import） |
| 执行信号 | `subagentTiming`（墙钟、最后活动）、`sessionStats`（轮次/步骤/工具墙钟/decode token） |
| 上下文占用 | `contextPressure`（`projectedTokens / contextWindow`） |
| 主脑计划 | 顶栏一个 chip；`todos` 与 `plan` 已有投影（`todos` 是 summary-excluded，必须按会话读/补读；`plan` 只有开关态），不做独立面板 |
| 整机读数（可选） | Host 半采集 `node:os` 的宿主级 CPU / 内存 / 磁盘（经 Fetch 路由），**必须标宿主口径** |

- 实时推送只覆盖 live 会话；冷会话只有可能过期的 cache 快照；投影 cache 不是权威。

## 6. 角色与 preset

**标准化定义 = 双件套**

- `presets/roles/<id>.patch.yml` —— `@deepseek-ai/dsh-agent-preset` 行：`id` / `name` / `description` / `order` / `plugins`。`plugins` 决定**工具面、人格、技能、能否再派子代**。不挂的行真的不在工具表里（模型连 schema 都看不到）。
- `roles/<id>.md` —— **派单卡**：一句话职责、什么时候派、需要什么输入、交回什么、不做什么。由 bundle 的 `list_roles` 工具喂给主脑（`agent_preset` 的 schema 只有 id 枚举、没有描述，不能省略这张卡）。

**新增一个角色**：preset 文件 + 派单卡 + 一行 `allowedAgentPresets`（整行重述 config）。三步，不碰代码。

**四份角色（今天的刀口）**

| 角色 | 工具面 | 边界 |
|---|---|---|
| 设计 | 读 + 写文档类文件 | 写方案与设计文档，不改代码 |
| 代码 | 读 + 写/改 + shell（跑测试） | 可 `commit` 到自己的 `feat/<工作项>` 分支，**不能 push / 开 PR** |
| 文档 | 读 + 写 docs 类文件 | 只写 docs 类文件，不改代码 |
| 审查 | **纯读**（`tool-fs` 只留 read + search），**不挂 shell** | 不碰文件、不跑测试；只出问题列表 |

- 模型档位：四份默认同档，配置保留但不默认差异化（保住 fork 的 KV 前缀复用）。preset 本身**没有模型字段**；模型由 `tool-subagent` 的 `modelSelection` / `agentOptions` 或继承父 Agent 决定。
- **preset 不是安全沙箱**：YAML 与插件能执行 Host 代码；Host 平面注册的工具会到达所有 preset 的 Agent，preset 排不掉。它锁的是工具面，不是权限。
- 测试角色（第五份）**本次不做**，定义机制为它留位。

## 7. 可观测性与边界

- **已删除**：按子智能体归属的 CPU / 内存 / 磁盘。同进程 `spawn` / `fork` 子代根本不是 OS 进程；`SubprocessHandle` 不发布 pid；默认配置下可归属性为零。**不补假估计值，不拿宿主读数冒充子代**。
- **保留**：`subagentTiming` 墙钟 / 最后活动、`sessionStats` 轮次/步骤/工具墙钟/decode token、状态与树路径、`contextPressure` 占用。
- 整机读数（宿主口径）只在**显式标注**时可选显示；它是宿主，不是子代。
- 磁盘三口径（工作区增长 / tmp / `$DSH_HOME`）互不替代；工作区增长**显式跳过子智能体会话**，不用于按子代归属。

## 8. 可调参数

| 参数 | 默认 | 说明 |
|---|---|---|
| `concurrency` | 3 | 并发上限；DSH 的 `maxActiveSubagents` 默认 8 是硬上限，不是目标 |
| `heartbeatPeriod` | 10 分钟 | schedule 周期，最小 60s；只在有在跑执行单时存在 |
| `stuckThreshold` | 15 分钟 | 最后活动超过它标"疑似卡住" |
| `indexCap` | 200 | 工作项索引上限，超了淘汰最旧已完成 |
| `priorityLevels` | P0–P3 | 0 最高 |
| `retryLimit` | 1 | `stopReason=error` 自动重试次数 |
| `maxDepth` | 1（硬约束） | 子代不派生孙代 |

## 9. 验收标准

**场景验收（每条必须可判定）**

1. **取单**：主脑经 MCP 取回一条任务、收下后建工作项（`source:key` 幂等）；未收下的不进看板。
2. **拆单**：一条工作项拆出多张执行单，依赖边写全；代码单串行，其余并行。
3. **派单**：只派 `ready` 且无 owner 的单，按优先级排，并发上限内；超出的 `pending` 无 owner。
4. **完成与交接**：子代完成 → 主脑收到通知 → 派下一单；`blockedBy` 未满足的不派。
5. **看板**：四列计数、卡住 chip、底栏信号真实反映当前状态；不一致标黄；锚定跟随当前根会话。
6. **卡住回收**：>15 分钟无活动标"疑似卡住"；主脑 interrupt → release → 重派；中断不消耗重试。
7. **失败重试**：error 自动重试 1 次，再失败标红。
8. **重启恢复**：Host 重启后心跳 schedule 唤醒主脑、读板补齐；冷会话不补（看板先空是预期）。
9. **索引失败**：索引投影失败时任务板照常显示，错误显式可见，不静默。

**观察值（不作门槛）**：真实任务完成量、主脑误派率、人介入次数、看板从事件到显示的延迟、token 消耗。

**评审者拿它做什么**：据此实现（能开工）或据此否决（指出哪条不成立）。

**硬 vs 可调**：结构与不变量是硬约束（§1 末 + §3–§7 里标注"不"的）；§8 的数字是可调参数。

## 10. 已知限制与留白

- 同进程子代无 OS 资源归属；冷会话无推送；`schedule` 心跳是进日志的 user 消息、耗时耗 token、崩溃可重复；`interrupt_agent` 默认关（须在 lead preset 打开）；owner 不自动释放；主脑离线失败不补投；无会话级暂停 API；`projectedTokens` 是估算且系统提示重写有滞后；`agentTeam` 在子会话为空。
- 测试角色边界（跑什么、能不能改代码、要不要人批）本次不做，机制已留位。
- **待评审的取舍**：整机读数是否真的要看（默认不占版面，只是底栏末尾一行）；`todos` 是否升级为独立面板（今天只要顶栏 chip）。

## 11. 决策出处

本规格由 [map.md](map.md) 与 12 张票综合；每条结论的细节与依据在票的 `## Answer` 里：

- [01 任务模型与状态机](issues/01-task-model.md) · [02 派单与优先级](issues/02-dispatch.md) · [03 监控契约](issues/03-watch-contract.md) · [04 资源采样的可行边界](issues/04-resource-attribution.md)
- [05 看板的数据来源与订阅](issues/05-board-data.md) · [06 看板的信息架构](issues/06-board-layout.md) · [07 四份角色 preset 的边界](issues/07-preset-bounds.md) · [08 失败与回收](issues/08-failure-recovery.md)
- [09 验收标准](issues/09-acceptance.md) · [10 看板锚定哪条根会话](issues/10-board-anchor.md) · [11 工作项索引怎么落地](issues/11-index-plumbing.md) · [12 主脑的上下文与 token 预算](issues/12-lead-budget.md)

调研笔记：[notes/04-resource-attribution.md](notes/04-resource-attribution.md)、[notes/05-board-data.md](notes/05-board-data.md)。原型：[prototype/board.html](prototype/board.html)。
