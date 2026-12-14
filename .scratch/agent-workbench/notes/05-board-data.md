# 05 — 看板的数据来源与订阅（research）

**问题**：客户端整页看板要读四类数据——任务列表与详情、子智能体状态、资源占用、主脑当前计划——今天各自从哪个面拿。

本文只回答"今天有什么、代价是什么"，不含实现建议。引证写作 `相对路径:行号`，行号以写作时的仓库状态为准。

口径：本文把"面"分四种——**投影**（Session Controller 推送的 per-Session 只读值）、**客户端 API**（Session Controller / Remote 的一次性调用）、**会话事件**（client 侧自己对 `ctx.sessions` 的订阅）、**Host 路由**（`/api/*` 精确 Fetch 路由或 `ctx.webServer` 路由）。票面四类数据里，"主脑当前计划"今天已有投影（`todos` / `plan`），补在第 1 节末尾，避免把"没有专用看板"误写成"没有投影"。

---

## 1. `agentTeam` 投影是什么、怎么订阅；catalog 与 `list_agents` 的差别

### 结论

1. **`agentTeam` 是一个 per-Session、以 Team 根会话身份为 key 的整块值**，内容只有三样：`enabled`、非删除任务的 `TeamTaskView[]`、可选的 `failure`。
2. 它由 **根会话日志里的 `team/mode` / `team/task` 事件**折叠而来；**任务只写根会话日志**，子会话自己的 `agentTeam` 为空（`enabled:false`、`tasks:[]`）。
3. 订阅有两条路：**推送**（Host 全量控制流：每个改动事件后把整块 view 广播到每个浏览器；客户端折进 per-Session projection store，再并进 session list 快照）与**按需精确读**（`ctx.sessions.refreshProjections(sessionId)` → Remote `session.projections`）。列表行本身还带一份 summary 块，所以未打开的会话也有一份（来自 projection cache）的值。
4. **变化粒度是整块**，不是增量：一次任务改动就把完整任务板发给所有已连接浏览器。
5. **子智能体状态不在 `agentTeam` 里**：Team 的值只有任务；成员/树来自 `subagentCatalog` 投影（另一份 per-Session 值）。
6. **catalog 与 `list_agents` 不是同一种东西**：前者是"父会话的直接子代目录"（durable、含所有 mode、无状态、可给浏览器看）；后者是"从根开始的整棵树"的模型工具（只列可继续的、带 running/inactive 与诊断、带容量，必要时读冷会话）。见下方对照表。
7. **"主脑当前计划"今天有两份投影**（`plan` 只在组合了 `plan-mode` 时存在，缺组合是 key 缺席而不是空值），但都不是"整页看板"形态：
   - `todos`：agent 最近一次 `todo_write` 的**整张清单**（`content` + 三态 status），首写前为 `null`，下一次 `turn/start` 清空；**summary-excluded**，所以**不随会话列表行下发**，只有拿到该会话的全量投影（打开会话或 `refreshProjections`）才看得到。
   - `plan`：只有"计划模式是否开启 / 是否有未落地的切换"两个布尔，**不含计划正文**。

**catalog vs `list_agents`**

| | `subagentCatalog` 投影 | `list_agents` 工具 |
| --- | --- | --- |
| 读谁 | 一个父会话的直接子代 | 调用者所在树的**根**及全部可达后代 |
| 来源 | 父日志里的 `subagent/catalog` 事件折叠 | `ctx.subagents.listDescendants(root)`；每个父会话先读投影，读不到再 `sessionQuery.observeSession` 读冷日志 |
| 包含哪些 mode | `one-shot` / `continuable` / `external` / `unknown`（历史版本） | 只输出 `continuable`（one-shot 与 external 被 `project` 丢掉），诊断行单独输出 |
| 状态 | 无。client 自己用会话列表行 + `uiSession.sessionStatus` 推 running/inactive | `running` / `inactive` + `corrupt` / `unsupported` / `unavailable` 诊断 |
| 容量 | 无 | `running` / `limit` |
| 命名 | 每个条目有 `name`（祖先唯一）与 `label`、`createdAt` | 名字是相对根的全路径（如 `reviewer/checker`），根行固定 `ROOT_AGENT_NAME` |
| 谁在看 | 浏览器（wire）+ Host 侧列表逻辑 | 模型（tool result） |
| 成本 | 纯折叠，不加载子 Agent | 递归读目录；冷分支会 observe 会话 |

### 依据

**投影定义与内容**

- key、`stateVersion: 7`、`wire` 声明在 `packages/team/agent-team/src/projection.ts:207-214`；`wire.view` 是 `teamProjectionView`，把状态转成浏览器值。
- 浏览器值 = `enabled` + 过滤掉 `deleted` 的任务 + 可选 `failure`：`packages/team/agent-team/src/projection.ts:175-183`。
- 任务视图在 Host 侧补 `ready` 与 `writeScopeWarnings`：`packages/team/agent-team/src/projection.ts:152-164`；`ready` 定义为"pending 且所有 blocker 都 completed"，写域警告只在 pending/in_progress 时对其它 in_progress 任务计算：`packages/team/agent-team/src/task-view.ts:22-24,36-58`。
- wire 值整体入 `SessionProjectionMap`：`packages/team/agent-team/src/types.ts:93-109`。
- 这块值**没有被标成 summary-excluded**（`types.ts:104-109` 没有 `SessionProjectionSummaryExcluded` 包装），所以 Session list 行会带它：`packages/api/session-controller/src/list.ts:270-301`（用 `sessionProjections.summaryKeys()` 只取 summary 键）。

**只属于根会话**

- `TeamId` 就是根 SessionId 的别名：`packages/team/agent-team/src/types.ts:7-17`。
- 投影的 `init` 用"被投影会话自己的 id"当 TeamId：`packages/team/agent-team/src/projection.ts:69-76,211`。
- 所有任务写操作先 `rootOf(caller)`，再写根：`packages/team/agent-team/src/index.ts:94-97,128-161`；追加只发生在根会话日志（`await this.journal.appendAndFlush(root, task)`）：`packages/team/agent-team/src/task-board.ts:56-82`。
- `team/task` 的 JSDoc 写明"stored only in the Team Lead Session"：`packages/team/agent-team/src/types.ts:180-181`。
- 因此子会话的投影 `id` 是子会话 id、日志里没有对应 `teamId` 的事件，折叠结果为空：`packages/team/agent-team/src/projection.ts:104-121`（`selector.teamId !== state.id` 直接返回原状态）。
- 这也解释了 UI 侧的表述："board reads the current Session's `agentTeam` projection, so it appears only in a Session whose own projection is enabled"：`packages/client/ui-agent-team/README.md:28`。

**推送链**

- Host 侧：`SessionProjectionRegistry.onEventChanged` 对每个 commit 事件、每个 raw view 变化的 key 回调一次：`docs/subsystems/session-projection.md:401-402`；`SessionControlController` 在该回调里把 `{type:'projection', sessionId, seq, changes}` 推进所有打开的流：`packages/api/session-controller/src/control.ts:22-34`。
- 基线覆盖 Host 上**所有 live 会话**（`ctx.sessions.list()` 的语义是 "All live sessions"：`packages/core/session/src/store.ts:84-88`），并对每个会话取 `getProjections(session)` 全量值：`packages/api/session-controller/src/control.ts:55-77`。
- 浏览器侧：`apply` 打开 `remote.session.control(signal)` 这条 Host-wide 控制流，把帧交给 `sessions.handleControlFrame`：`packages/api/session-controller/src/client/index.ts:137-148`；帧处理把变化写进 per-Session store 并标脏 list：`packages/api/session-controller/src/client/sessions/manager.ts:627-636`。
- list 快照把每个驻留 store 的 `values` 摊成 `projectionsBySession`：`packages/api/session-controller/src/client/sessions/manager.ts:795-803`。
- 整块而非增量的成本写在包 README 的已知限制里："each task change sends the complete non-deleted board to connected browsers"：`packages/team/agent-team/README.md:195`。
- 面板侧"没有刷新按钮"正是这条推送链的结果：`packages/client/ui-agent-team/README.md:12`。

**冷会话与列表行**

- Host 的 list 走 `sessionQuery.listSessions()`（全部可见持久会话），live 的算实时 summary，冷的使用 projection cache：`packages/api/session-controller/src/list.ts:110-159`。
- 冷行的投影块是 `cached` 语义（watermark 与本次连接 seq 不可比，只填 sequenced 行没有的键）：`packages/api/session-controller/src/client/sessions/manager.ts:663-683`。
- 列表块会为每个会话建立 per-Session value store，所以**未打开的会话也能在 `projectionsBySession` 里读到 summary 值**：`packages/api/session-controller/src/client/sessions/manager.ts:435-441,669-683`。
- 按需精确读：client 契约 `refreshProjections(sessionId)`：`packages/api/session-controller/src/client/contract/sessions.ts:124`；实现走 Remote `session.projections`：`packages/api/session-controller/src/client/sessions/manager.ts:340-374`；Host 端返回 `getProjections(live)` 的全量值或冷读：`packages/api/session-controller/src/history/controller.ts:69-105`。

**catalog 与 `list_agents`**

- catalog 投影定义（key `subagentCatalog`，`stateVersion: 6`，视图就是条目数组）：`packages/subagent/subagent/src/catalog.ts:130-140`；事件类型 `subagent/catalog`：`packages/subagent/subagent/src/catalog.ts:46-54`；条目直接来自事件、按父目录顺序：`packages/subagent/subagent/src/catalog.ts:120-127`；历史模式 `unknown`/`external` 的形态见 `:32-44`。
- catalog 的完整成员语义（"存下的目录，包括空目录，就是父的完整成员关系"）：`packages/subagent/subagent/src/list-children.ts:1-4`；读法：先 live 投影、再 `sessionQuery.observeSession` 读冷日志：`packages/subagent/subagent/src/list-children.ts:35-62`。
- `list_agents` 从根开始遍历整棵树：`packages/subagent/tool-subagent-control/src/list-agents.ts:91-108`（`rootOf(parent)` + `listDescendants` + `capacityOf`）；投影为模型视图时丢掉非 `continuable` 子代、保留诊断行：`packages/subagent/tool-subagent-control/src/list-agents.ts:27-37`；工具 schema/描述：`:44-58`。
- 遍历本身（含冷读、诊断、路径）：`packages/subagent/subagent/src/list-children.ts:83-148`。
- 任务板服务**不知道**成员是谁，成员发现完全由 subagent runtime 拥有：`packages/team/agent-team/README.md:103,122-126`。

**`todos` / `plan` 的现状**

- `todos` 的 key、整表 fold、`turn/start` 清空、`stateVersion: 2`：`packages/todo/tool-todo/src/index.ts:148-172`；wire 类型与 `SessionProjectionSummaryExcluded` 标记：`packages/todo/tool-todo/src/types.ts:37-47`。
- `todos` 只由 `useProjection('todos')` 在会话内读取（TodoDock → TodoPanel）：`packages/client/ui-conversation/src/client/skeleton/TodoPanel.tsx:106-108`；dock 注册在 `apply.ts` 里：`packages/client/ui-conversation/src/client/apply.ts:604`。
- `plan` 的 key 与 wire 值：`packages/plan/plan-mode/src/index.ts:139-169`；类型注释明确 `active`/`pending` 的语义：`packages/plan/plan-mode/src/types.ts:13-24`。
- 因为 `todos` 声明了 `summary: false`（`packages/todo/tool-todo/src/index.ts:170`），列表行的 summary 读取键集里没有它（`packages/api/session-controller/src/list.ts:275-279`），冷会话的 `projectionValues.todos` 就为空；要看必须按需 `refreshProjections`。

---

## 2. `TeamBoard.tsx` 与 `ui-subagent` 各自怎么拿数据；新页面能不能外借

### 结论

1. **两者都不调 Host 路由、不读资源、不自己拉接口**。它们读的是同一份客户端对象层数据：`ctx.sessions.list` 快照里的 `projectionsBySession`（以及 `byId` 行上的 summary 投影）。
2. `TeamBoard.tsx` 的读法有两种：
   - **活动源**（per-Session）：在 `sessionPanelActivities.observe(sessionId)` 里读 `projectionsBySession[sessionId].values.agentTeam`，并订阅 `sessions.list` + `locale`；这是 Session panel 持有的会话才有的观察。
   - **展开详情**：`TeamTaskContent` 用标准席位 `useProjection('agentTeam')`——它只存在于 `session` / `session-maybe` 作用域。
3. `ui-subagent` 的读法更多是"列表快照 + 现算"：活动源读 `projectionsBySession` + `byId` + `useSessionStatus`；目录树组件用 `useSessions(state => state.projectionsBySession)` / `byId` 再 `deriveCatalogs`；需要补读时调 `ctx.sessions.refreshProjections(sessionId)`（先把父会话、再逐个子会话，跳过 external/迁移/错误）。
4. **新页面不能直接外借这套代码**：两个插件的 `/client` 入口只导出 `apply` / `inject`（和 locale 类型），`teamActivities`、`subagentActivities`、`deriveCatalogs` 都是包内 helper；而且客户端规则明确禁止 feature 插件运行时 import 另一个 feature 插件的值。
5. **能外借的是"读法"**：`useSessions` 在**任何作用域**都可用，配合 `refreshProjections` 就能在任何页面读出任意 Session 的 `agentTeam`；`useProjection` 只属于 session 作用域，根级整页拿不到。
6. `sessionPanelActivities` 的 `observe` 是**按单个 Session 调用的**，且只在有 toggle/panel 持有该会话时订阅，不能当成整页看板的跨会话数据源。

### 依据

**`ui-agent-team`**

- 活动源：`observe(sessionId)` 里 `scope.sessions.list.getSnapshot().projectionsBySession[sessionId]?.values.agentTeam`，并把 `teamActivities(...)` 缓存；`subscribe` 同时挂 `sessions.list.subscribe` 与 `locale.subscribe`：`packages/client/ui-agent-team/src/client/mount.ts:72-103`。
- 纯函数把投影行转成活动项（pending/blocked → waiting，in_progress → running，completed → done，`failure` → attention 行）：`packages/client/ui-agent-team/src/client/TeamBoard.tsx:23-69`。
- 展开详情用 `useProjection('agentTeam')`：`packages/client/ui-agent-team/src/client/TeamBoard.tsx:81-98`；它注册在 `conversation.session.panel.activity.item.content`：`packages/client/ui-agent-team/src/client/mount.ts:104-108`。
- 唯一用到的 Remote 是团队开关（`remote.agentTeams.setEnabled`），不是读：`packages/client/ui-agent-team/src/client/mount.ts:40-46`。
- 入口只导出 `apply` 与 `inject`（以及 `TeamKey` 类型）：`packages/client/ui-agent-team/src/client/index.ts:5-15`。
- `teamActivities` / `TeamTaskContent` 是在模块里导出的 helper/组件，但没有从 `/client` 入口再导出：`packages/client/ui-agent-team/src/client/TeamBoard.tsx:40,81`。

**`ui-subagent`**

- 活动源读 `projectionsBySession` + `byId` + `uiSession.sessionStatus`，订阅三者：`packages/client/ui-subagent/src/client/index.ts:72-113`。
- 活动项生成：按目录前序遍历、计算 running/done/inactive 与耗时/token：`packages/client/ui-subagent/src/client/SubagentCatalog.tsx:475-548`。
- 目录树：`useSessions(state => state.projectionsBySession)`、`useSessions(state => state.byId)`、`useSessionStatus`，再 `deriveCatalogs`：`packages/client/ui-subagent/src/client/SubagentHeaderLineage.tsx:70-75`；纯函数 `deriveCatalogs`（idle/loading/ready/migration-required/error → catalog）：`packages/client/ui-subagent/src/client/SubagentCatalog.tsx:550-576`。
- 补读：`prepareCatalog` 先 `sessions.refreshProjections(parentSessionId)`，再对每个非 external、非迁移/错误的子会话逐个 refresh：`packages/client/ui-subagent/src/client/index.ts:128-144`；重试用 `refreshProjection` fire-and-forget：`:141-143`。
- catalog 的注入面作为 slot 的 `inject` 交给组件，而不是服务：`packages/client/ui-subagent/src/client/index.ts:145-159`。
- 该插件的 `inject` 面里没有 `remote`，目录数据不经过 Remote 读取：`packages/client/ui-subagent/src/client/index.ts:42`；`ui-agent-team` 也明确自己"mounts no Remote namespace"：`packages/client/ui-agent-team/README.md:50`。

**为什么不能外借**

- `/client` 入口的导出纪律：只导出 cordis 加载所需值与类型：`packages/client/AGENTS.md:38`。
- feature 插件之间禁止运行时 import/再导出值：`packages/client/AGENTS.md:40`。
- `useProjection` 的可见范围：只有 `session` / `session-maybe` 作用域有 `sessionId`、`useSession`、`useProjection`；`main` 是 root 作用域：`docs/subsystems/slots.md:154-170`。
- 活动服务的契约：`observe(sessionId)` 由服务为"它持有的某个 Session（toggle/panel 挂载）"调用并订阅，生命周期随持有关系结束：`packages/client/ui-session-panel/src/client/activities.ts:146-155`；注册与独占 id：`:158-168`。

---

## 3. 跨会话：看板怎么知道该读哪条会话

### 结论

1. **`main` 槽的 key 只是"哪个整页面板"的标识，完全不带 Session**：`main` 声明为 `{ kind: 'keyed', scope: 'root' }`，keyed 槽一个 key 一个格子、同 key 重复注册直接抛错；渲染时 `entryKey = activePanelId ?? 'conversation'`。
2. **key 允许做的事**：注册/替换一个整页面板、与 `sidebar.panellist` 用同一个 `MainPanelId` 做入口、声明自己的子槽、在插件自己的 store 里保存面板内视图状态。**不允许**：把 Session 绑到 key 上、从 key 推出 sessionId、用 key 做跨会话寻址。
3. **Conversation 的 Session 不是从 key 来的**：`conversation` 这个 key 只有意义是"默认面板"；真正的 Session 来自 `main.conversation`（`session-maybe`）在**没有显式 `session` prop 时继承外层绑定**，而根级外层绑定就是 ui-session 发布的"mainView 当前会话"。
4. **mainView 当前会话 = 用户最后打开、且被布局以 `mainView` 名义持有的那条会话**。切换整页面板**不改变**当前会话（`ctx.layout.selectPanel` 的契约如此写），所以看板打开时，主会话仍然可以从 `useSessions` 里按 `retainedBy.mainView` 找到。
5. **但"当前会话"不等于"任务板所在会话"**：看板数据在 **Team 根会话**的日志里。若用户正在看一个子智能体会话（很常见：点目录树进子会话），mainView 指向子会话，而子会话的 `agentTeam` 是空的。页必须顺 `parentId` 链走到根。
6. **同一 profile 有多条会话时，今天没有任何"当前 Team/当前看板"的服务端指针**。可选做法只有三类：
   - 跟随 mainView（一个看板，且需要处理"当前会话是子会话"与"当前没有会话"两种空态）；
   - 扫会话列表里所有 **根会话**（`parentId === undefined`）并按 `projectionValues.agentTeam.enabled` 过滤/聚合（多看板）；
   - Host 侧另开一条路，自己枚举（例如按 projection cache 文件 mtime 选候选，whale-pet 的做法）。
7. **实时性是有边界的**：Host 控制流只对 **live 会话** 发基线/增量；冷会话只有列表里的 `cached` 块，下一次列表读之前不会变。所以"看板跟随哪条会话"还决定了它是不是实时的。

### 依据

**`main` 槽机制**

- `main` 的类型与注释："Central panel selected by sidebar entry id. The reserved `conversation` key hosts the Conversation; other keys receive no Session binding."：`packages/client/ui-layout/src/client/index.ts:73-77`。
- keyed 槽的注册语义（必须有 key；同 key 冲突抛错）：`packages/client/ui-slots/src/client/index.ts:1286-1290`。
- 渲染分派：`renderSlot('main', {}, { entryKey: panelId ?? 'conversation' })`：`packages/client/ui-layout/src/client/AppFrame.tsx:58-63`。
- 选中不存在的 key 会抛错："selectPanel: main panel ... is not registered"：`packages/client/ui-layout/src/client/service.ts:72-78`；契约同时写明"Select a global central panel **without changing the current Session**"：`packages/client/ui-layout/src/client/service.ts:31-36`。
- 面板选择只存在内存里；只有侧栏/右栏宽度跨刷新保存：`packages/client/ui-layout/src/client/stores.ts:16-27`；`activePanelId` 初始为 null、`selectPanel` 只写该字段：`:112-129`；注册表变化时把失效的选中项清空：`:130-134`。
- 侧栏入口与 main key 的对应是**约定**：`sidebar.panellist` 只按自己的 `id` 列表，不做 main 注册校验：`packages/client/ui-sidebar/src/client/index.ts:57-70`；点击时 `ctx.layout.selectPanel(id)` 才可能抛错：`:83`。
- key 的作用域是 root：`main` 是 `{kind:'keyed'; scope:'root'}`：`packages/client/ui-layout/src/client/index.ts:77`、`AppFrame` 的 children 声明：`:208-215`；root 作用域没有 `useProjection`/`useSession`（见 `docs/subsystems/slots.md:154-170`）。
- 面板可以自己声明子槽（做整页工作台的合法方式）：`ui-plugin-manager` 的 `main` 注册带 `children`：`packages/client/ui-plugin-manager/src/client/index.ts:133-158`。

**Conversation 的会话绑定**

- `main.conversation` 以 `session-maybe` 声明、不带显式 session：`packages/client/ui-conversation/src/client/apply.ts:585-590`；面板本身只是 `renderSlot('main.conversation', {})`：`packages/client/ui-conversation/src/client/skeleton/ConversationPanel.tsx:10-11`。
- 没有显式 `session` 时继承外层绑定：`docs/subsystems/slots.md:146`。
- "外层绑定"（root adapter 的 `current`）由 ui-session 发布：`packages/client/ui-session/src/client/index.ts:295-313`；`publishMain()` 选出"当前若仍在 mainView 保留则用它，否则取列表里任一被 mainView 保留的会话"：`:442-457`。
- mainView 保留由 workspace navigation 建立/迁移，切换面板不释放：`packages/client/ui-workspace/src/client/navigation.ts:567-599`；只有清空主视图时才 release 并 `selectPanel(null)`：`:558-565`。
- 页面可在任意作用域用 `useSessions` 读会话（含 `retainedBy`）：`docs/subsystems/slots.md:158-168`；现成用法（按 `retainedBy.mainView` 找当前会话）：`packages/client/ui-settings-general/src/client/SettingsRoot.tsx:150`、`packages/client/ui-open-in-app/src/client/index.ts:81`、`packages/client/ui-layout/src/client/DocumentTitle.tsx:21`。

**"当前会话"与"任务板所在会话"的错位**

- 团队 = 根会话：`packages/team/agent-team/src/types.ts:7-17`；所有读写先 `rootOf`：`packages/team/agent-team/src/index.ts:94-97,128-161`。
- 子会话的投影以自己为 TeamId、无事件可折：`packages/team/agent-team/src/projection.ts:69-76,104-121`。
- 子会话会作为 mainView 目标被保留：`openChild` 调 `uiWorkspace.openSession(address)`（`packages/client/ui-subagent/src/client/index.ts:119-121`），而 `openSession` 就落在 `replaceMain(..., 'reveal')`：`packages/client/ui-workspace/src/client/navigation.ts:309-310`。
- 客户端的父子关系在列表行上：`parentId` / `origin`：`packages/api/session-controller/src/list.ts:343-352`、`packages/api/session-controller/src/client/sessions/service.ts:663-680`；子会话行由父目录注入：`service.ts:682-707`；现成的祖先推导：`packages/client/ui-conversation/src/client/skeleton/ConversationSession.tsx:76-118`。

**多会话**

- 列表 = 全部可见持久会话（`sessionQuery.listSessions()` 无 limit 参数：`packages/session-query/session-query/src/corpus.ts:62`）+ live summary：`packages/api/session-controller/src/list.ts:105-143`；冷行要求 `cwd !== undefined`：`:122`。
- 每个根会话各自有 TeamId、各自有 `agentTeam`：`packages/team/agent-team/src/types.ts:7-17`；不存在聚合所有 Team 的投影/服务（投影 unit 是 per-Session 的：`docs/subsystems/session-projection.md:288`）。
- 列表行带 summary `agentTeam`（未排除）：`packages/api/session-controller/src/list.ts:270-301` + `packages/team/agent-team/src/types.ts:104-109`；冷行来自投影缓存：`packages/api/session-controller/src/list.ts:145-159`。
- 实时边界：控制流基线只遍历 live 会话：`packages/api/session-controller/src/control.ts:55-77`（`sessions.list()` 定义见 `packages/core/session/src/store.ts:84-88`）；增量也只来自 live 会话的事件：`control.ts:22-34`。
- Host 侧另一条已知做法：枚举 `$DSH_HOME/storages/session_projcache/sessions/*.json`、按 mtime 选候选、逐文件 fold，并在 payload 里如实给出 `staleMs`：`my-dev/whale-pet/index.js:143-166,179-239,251-268`；作者注释说明为什么不用 live 事件（要 inject 会话/Agent 服务，"更侵入"）：`:16-24`。

---

## 4. Host 半自定义 HTTP 路由 vs 投影：实时性、权限、可测试性

### 结论

| | 投影（Session Controller） | Host 精确 Fetch 路由（account-balance 写法） |
| --- | --- | --- |
| 实时性 | **推**。每个改动事件后整块广播；client 端无需刷新按钮。但只覆盖 live 会话；冷会话只有 cache 快照。 | **拉**。没有推送通道。浏览器必须自己在"进入视图 / 回合结束 / 某状态变化"时 fetch；account-balance 明确"没有 timer"。要"实时"就得自己写轮询。 |
| 权限 | 走 Session Controller Remote（`session.projections` 与控制流），受 Remote 的 Access 与 Session 资源授权约束；控制流的基线与增量都逐 Session 过 `remoteAccess.allows({kind:'session'})`；不是裸 HTTP。 | 必须在 `/api` 前缀下（否则注册直接抛错），整条 `/api` 前缀 `auth:'required'`，精确路由只对 `principal.kind === 'owner'` 放行；另有 Host/Origin 源检查。 |
| 可测试性 | 单元可测：`apply`/`view` 是纯函数，wire 值在离开 Host 前过 schema；client 组件可用假数据直测。 | 要自己校验/归一化（没有 schema），要起 HTTP 或直接调用 handler；profile bundle 不能 import Harness 包，因此不能复用类型与 schema；好的一面是可以导出 `__testing__` 直接测 fold。 |
| 依赖面 | 需要一个 `ProjectionDefinition`（含 `stateVersion` 与 checkpoint 兼容责任）注册在某个包/插件里；一个 unit 只能看一条 Session，做不了跨会话聚合。 | 一个函数插件 + `inject: ['connection']`，只用 `node:*` 内建；但拿不到 Harness 类型，且"跨会话"要自己枚举。 |
| 数据位置 | 必须在会话日志里（能被 `apply` 折叠的事件）。 | 任意 Host 侧数据；也可以按服务名 inject Harness 服务读 live 状态。 |

补充两条既有 API 事实：
- Host 侧有**两套**路由注册 API：通用的 `ctx.webServer.register`（exact/prefix、`auth: anonymous|required|deny`）与 `ctx.connection.fetch.register`（`/api` 下的精确 Fetch 路由）。account-balance 用的是后者。
- `ctx.connection.fetch.register` 与投影一样是"registered effect"：注册即 `ctx.effect`，dispose 即移除；重复 path 直接抛错。

### 依据

**account-balance 真实写法**

- 路由常量与"必须在 `/api/` 认证围栏内"的注释：`my-dev/account-balance/index.js:21-22`；`no-store` 头：`:41-42`。
- 注册：`ctx.effect(() => ctx.connection.fetch.register({ path, methods:['GET'], requestBody:'buffered', fetch }))`：`my-dev/account-balance/index.js:283-295`。
- 只 import `node:*`，profile bundle 里没有 Harness 包的 `node_modules`，所以不能写 `@deepseek-ai/...` specifier：`my-dev/account-balance/index.js:10-14`。
- 但**可以按服务名**读 Host 服务：`ctx.get('settings')`、`ctx.get('credentials')`：`my-dev/account-balance/index.js:76-106`。
- 一个 bundle 的组成（Host 入口 + `/client` + patch）：`my-dev/account-balance/package.json:6-13`、`my-dev/account-balance/cordis.patch.yml:1-5`。
- 浏览器侧用文档相对路径 fetch（`/api/...` 直接写不可取）：`my-dev/account-balance/client.js:26-27`；一次往返同时拿价目与余额：`:260-282`。
- 刷新时机：进视图、回合结束、切模型、token 总量变化；注释明确 "There is no timer, so an idle page makes no requests"：`my-dev/account-balance/client.js:299-314`。

**投影的实时性**

- 服务端整块广播：`packages/team/agent-team/README.md:195`；控制流实现：`packages/api/session-controller/src/control.ts:22-34,42-53`。
- 客户端控制流接线：`packages/api/session-controller/src/client/index.ts:137-148`；面板"无需刷新控件"：`packages/client/ui-agent-team/README.md:12`。
- 冷会话只到 cache：`packages/api/session-controller/src/list.ts:145-159`、`packages/api/session-controller/src/client/sessions/manager.ts:663-683`。

**权限**

- `/api` 前缀路由的 `auth:'required'`：`packages/client/connection/src/index.ts:124-135`。
- 精确路由只放行 owner principal（否则 403）：`packages/client/connection/src/rpc-host.ts:151-158`。
- 路径/方法校验：`assertFetchRoute` 要求路径能被 `/api` 解析、方法非空且不重复：`packages/client/connection/src/rpc-host.ts:334-345`；重复注册抛错：`:170-187`。
- 源检查（Host/Origin/DNS rebinding）在 `/api` 请求上先于凭据校验：`packages/client/connection/README.md:49`。
- 投影不是 HTTP：读端是 Remote `session.projections`：`packages/api/session-controller/src/index.ts:434-436`；控制流是 `@Remote({ mode: 'stream' })`：`:444-446`，且基线与每帧都按 Session 过 `ctx.remoteAccess.allows`（`:449-455`）；模型的授权门在 `ctx.remoteAccess`（client 侧同款用法见 `packages/client/ui-session/src/client/index.ts:355-361`）。

**可测试性**

- 投影：unit `apply`/`view` 纯函数并有针对投影事件/检查点的 spec：`packages/team/agent-team/tests/projection-events.spec.ts:505-541`；wire 值离开 Host 前过 `viewSchema`：`packages/team/agent-team/src/projection.ts:213`，契约见 `docs/subsystems/session-projection.md:208`。
- 路由：`account-balance` 没有 schema，用手写 `normalizeBalance`：`my-dev/account-balance/index.js:180-193`；`whale-pet` 用手写 `typeof` 校验并把 `foldState/readState` 导出为 `__testing__`：`my-dev/whale-pet/index.js:88-93,273-278`。
- profile bundle 的测试形态（脚本 import Host 导出的 `__testing__` 直测 fold，不进 Harness）：`my-dev/whale-pet/verify-host.mjs:1-14`。

**另一个既有 API**

- `ctx.webServer.register` 的注册/去重/鉴权形态：`packages/host/webserver/src/index.ts:515-540`（exact/prefix 重复抛错）、`:94-116`（`auth` 语义）；`auth:'required'` 用法示例：`packages/host/open-in-app/src/index.ts:170-172`。

---

## 5. 资源数据与自定义数据源：必须走 Host 路由吗、能怎么订阅

### 结论

1. **资源占用不可能做成投影**（不是"没有现成投影"，而是错层）：投影 unit 的输入只有 `SessionHeader` + 逐条 `SessionEvent`；CPU/内存/磁盘是进程/主机状态，不会作为会话事件出现。把它写进日志才会产生事件，而那等于把采样持久化进会话——语义与成本都不对。
2. **"必须走 Host 路由"也不算严格**：资源只能在 Host 采（浏览器拿不到 OS）。把它送到浏览器今天有三条路：
   - **精确 Fetch 路由**（account-balance 形态）：my-dev bundle 唯一能自足、不需要上游改动的路线；
   - **Typert Remote**（`@Remote` 方法/流）：需要生成 `/remote` 工件，属上游包改动；
   - **Host 服务读取 + 自己聚合**：bundle 按服务名 inject `sessions` / `sessionProjections` / `sessionQuery` 等读 live 状态，再由路由/Remote 送出（whale-pet 注释把这称为更侵入的路线）。
3. **DSH 没有给客户端插件的通用轮询/订阅原语**。有的是四个具体通道，各有边界：
   - **Session Controller 控制流**：唯一的"服务端主动推"通道，但只覆盖 live 会话的已注册投影；
   - **`ctx.remote.$on` 白名单事件**：可当"有变化"的触发器（`api-session/activity|status|added|removed|error` 等），但键集固定，不能自定义；
   - **`ctx.resources` 资源模型**：地址 → 帧流的容器，`useResource` 读；**provider 自己负责数据源与轮询**（仓库里没有内建定时器，也没有一个 shipped provider 做轮询）；
   - **自己写 `fetch` + effect**：account-balance 的做法，触发点由业务挑，仓库里没有 timer。
4. **`session.observeProjections` 算一个真实存在的订阅流**（`@Remote({mode:'stream'})`），可以对任意 Session 订阅投影变化；但今天没有出厂 UI 用它（现有 UI 走的是 Host-wide control stream），且它同样只能送投影值。
5. 对看板而言，**资源数据没有"订阅"只有"采样"**：要么自己定时拉路由，要么把采样结果塞进某条已有的推送通道（而那条通道今天不存在用于自定义数据的入口）。

### 依据

**为什么不是投影**

- `ProjectionDefinition` 的契约：`init(header, inheritedEventCount)` + `apply(state, event)`，每次 commit 事件驱动：`docs/subsystems/session-projection.md:58-108`；registry 只订阅 `session/event` 并把每个已注册 unit 折一遍：`docs/subsystems/session-projection.md:288`。
- Team 的投影就是这种"只认日志事件"的样板：`packages/team/agent-team/src/projection.ts:104-121`。
- 任何进入模型请求的东西必须可从会话日志重建（因此"新增模型可见输入"才要新事件）：`AGENTS.md:143`；资源采样不进模型请求，也就不需要、不应该为它造事件。

**Host 侧采样的现状（引自同图票 04 的一手代码结论）**

- DSH 今天拿不到子进程 PID，`SubprocessHandle` 无 pid：`.scratch/agent-workbench/notes/04-resource-attribution.md:61-67`；CPU/内存的 Win32 绑定情况：`:77-90`。
- 也就是说资源采样天然是 Host/进程侧的事，浏览器侧只能消费结果。

**客户端可用的通道**

- 控制流：`packages/api/session-controller/src/control.ts:22-34,55-77`；client 接线：`packages/api/session-controller/src/client/index.ts:137-148`。
- `ctx.remote.$on` 的合法键集（白名单，`api-session/*` 带 Session 资源）：`packages/api/remotes/src/remote-events.ts:27-59`；白名单是"加一个 Host 事件必须改这张表"的单一控制点：`:1-7`。
- `ctx.remote.$stream` 的存在与前提（需要 `interactions=answer`，并用生成的 stream 方法/已注册 endpoint）：`packages/api/gateway/src/client/index.ts:198-203`；`$on`：`:226-232`；Remote 客户端侧要"import 生成的 `/remote` 工件并 `$mount`"：`packages/api/remotes/README.md:14,32`。
- `observeProjections` 是 Host Remote 的流式方法：`packages/api/session-controller/src/index.ts:378-380`；实现：`packages/api/session-controller/src/history/controller.ts:107-117`；仓内引用它的是测试、生成的 Cordis 目录与 liveshare 的访问策略表，没有 UI 消费者：`packages/experimental/liveshare/src/endpoint-classification.ts:80`。
- 资源模型：`ctx.resources.register({ protocol, async *open(address, { signal }) })`，失败是帧不是抛错，必须在 abort 时停：`docs/subsystems/client-resources.md:24`；`useResource` 的状态机与"订阅即持有"：`:55-66`；pin 与 `source()`：`:86`。
- 资源模型的已知边界：记录活到页面生命周期、provider 自己负责 abort 合规、没有内建轮询：`docs/subsystems/client-resources.md:90-92`；包 README 同：`packages/client/resources/README.md:90-99`。
- 仓库里 `setInterval` 只出现在 HMR 监听、计时显示、相对时间等 UI 时钟，不存在"数据轮询"的原语：`packages/client/hmr/src/index.ts:140`、`packages/client/ui-session-panel/src/client/ActivitySection.tsx:544`。
- 自己写拉取的现成样板：`my-dev/account-balance/client.js:299-314`（明确无 timer）；`my-dev/whale-pet/client.js:126-199`（fetch + 进入页面/触发点刷新）。
- bundle 能不能读 live 服务：能（按服务名 `ctx.get`/`inject`）：`my-dev/account-balance/index.js:76-106`；代价见 `my-dev/whale-pet/index.js:16-24`。

---

## 附：三句话回答票面

- **任务列表与详情**：`agentTeam` 投影（per 根会话，整块推送）。子智能体状态：`subagentCatalog` 投影 + 会话列表/状态，client 自己算 running。
- **资源占用**：没有投影可做，只能在 Host 采；my-dev 能自足的唯一出口是 `/api` 精确 Fetch 路由（拉，不推）。
- **主脑当前计划**：**有投影**——`todos`（整张清单，summary-excluded，要按会话读）与 `plan`（只有开关态）；但**不要指望从 `agentTeam` 里拿**（它只有任务）。

## 附：最容易被写错的三点

1. **以为 `main` 的 key 绑定了 Session**。`main` 是 root 作用域的 keyed 槽：没有 `sessionId`、没有 `useProjection`；Conversation 的会话来自 `main.conversation` 继承的 mainView 绑定，与 key 无关。
2. **以为"当前会话"的 `agentTeam` 就是看板**。Team 属于**根**会话；当前打开的常常是子会话，它的板是空的。必须沿 `parentId` 走到根。
3. **以为投影是"跨会话"的**。投影 unit 是 per-Session 的，没有任何 profile 级聚合；多根会话要么跟随 mainView，要么自己扫列表/另开 Host 路径。
