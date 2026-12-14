# 05 — 看板的数据来源与订阅

Type: research
Status: resolved

## Question

客户端那个整页看板要读四类数据——**任务列表与详情、子智能体状态、资源占用、主脑当前计划**——今天各自从哪个面拿？

需要回答：

- `agentTeam` 投影给浏览器的是什么、怎么订阅变化；`subagent` 的 catalog 与 `list_agents` 的同名能力有何差别。
- `ui-agent-team` 的 `TeamBoard.tsx` 与 `ui-subagent` 各自**怎么拿数据**（投影？客户端 API？会话事件？），新页面能否直接外借这套读法。
- **跨会话**问题：整页看板不属于任何一条 Session（`main` keyed 槽不绑 Session），而任务板写在**根 Session 的日志**里——那么看板怎么知道该读哪条会话？多会话时怎么办？
- Host 半自定义 HTTP 路由（照 `my-dev/account-balance` 的做法）与投影两条路，各自的实时性、权限、可测试性代价。
- 资源数据（票 04）没有现成的投影，必须走 Host 路由吗？

## Answer

证据、文件与函数名见 [notes/05-board-data.md](../notes/05-board-data.md)（五节对应五问）。

- **`agentTeam` 是什么、怎么订阅**：per-Session、以 Team 根会话为 key 的整块值，只有 `enabled` + 非删除任务 + `failure`；根日志 `team/mode`/`team/task` 折叠而来，子会话自己的板为空。订阅靠 Host 全量控制流（每个改动事件后整块广播给每个浏览器，client 折进 `projectionsBySession` 并订阅 `sessions.list`），补读靠 `ctx.sessions.refreshProjections(id)` → Remote `session.projections`。列表行还带 summary 块，所以冷会话也有一份 cache 值。
- **catalog vs `list_agents`**：catalog 是"一个父会话的直接子代目录"（durable、含 one-shot/external/unknown、无状态）；`list_agents` 是从根遍历整棵树的模型工具（只列 continuable、带 running/inactive 与 corrupt/unsupported/unavailable、带 running/limit 容量，冷分支会 `sessionQuery.observeSession`）。
- **`TeamBoard.tsx` / `ui-subagent` 的读法**：都不走 Host 路由、不读资源。TeamBoard 在 `sessionPanelActivities.observe(sessionId)` 里读 `sessions.list` 的 `projectionsBySession[sid].values.agentTeam`，展开详情用 `useProjection('agentTeam')`；ui-subagent 同样读列表快照（`projectionsBySession`+`byId`+`useSessionStatus`），`prepareCatalog` 用 `refreshProjections` 补读。**代码不能外借**（`/client` 只导出 apply/inject；feature 插件禁止运行时互相 import），能外借的只有"useSessions 读列表 + refreshProjections 补读"这套读法；`useProjection` 只属于 session/session-maybe 作用域。
- **跨会话**：`main` 是 `keyed`+`scope:'root'`，key 只是 `MainPanelId`（一个 key 一格、重复抛错、无关 Session、不跨刷新保存）；Conversation 的会话来自 `main.conversation`（session-maybe）继承的 mainView 绑定，而 `selectPanel` 明确"不改变当前会话"，所以 mainView 保留的那条就是"当前会话"。但任务板在**根**会话，当前打开的常是子会话（板为空），必须顺 `parentId` 走到根。同一 profile 多根会话时没有"当前 Team"指针：只能跟随 mainView、扫列表根行，或 Host 侧自己枚举（whale-pet 按 projection cache mtime）。实时性只覆盖 live 会话；冷会话只有 cache 快照。
- **投影 vs Host 路由**：投影是"推"（整块广播、无刷新按钮，但只 live 会话、需要注册 ProjectionDefinition、受 Remote/Session 授权与 wire schema 约束、单元可纯函数测试）；精确 Fetch 路由是"拉"（无推送，必须自己挑触发点/轮询；必须在 `/api` 围栏内、精确路由只给 owner、要手写校验、bundle 不能 import Harness 包，但只需 node 内建 + `inject:['connection']`）。Host 侧注册 API 有两套：`ctx.webServer.register` 与 `ctx.connection.fetch.register`（account-balance 用后者）。
- **资源数据**：不可能做成投影（投影只吃 SessionHeader + 会话事件，资源不是会话事件；写进日志等于把采样持久化）。也不"必须"走路由：精确 Fetch 路由是 my-dev bundle 唯一能自足的出口；另有 Typert Remote（要生成 `/remote` 工件，属上游改动）与"按服务名 inject Host 服务自己聚合"。DSH 没有通用轮询原语：可用的只有控制流、`ctx.remote.$on` 白名单事件（可当触发器）、`ctx.resources`（provider 自备数据源与轮询，仓库无内建 timer）、以及自己写 fetch+effect；`session.observeProjections` 是真实存在的投影订阅流，但无出厂 UI 消费者。
- **主脑当前计划**：今天有 `todos` 投影（整张清单、summary-excluded，必须按会话读/补读）与 `plan` 投影（只有 plan-mode 开关态），都不在 `agentTeam` 里。
