# 10 — 看板锚定哪条根会话

Type: grilling
Status: resolved

## Question

整页看板不属于任何会话，但任务板是 **per-Session、以 Team 根会话为 key** 的整块值；而你在主视图里打开的往往是**某个子智能体会话**——那里 `agentTeam` 必为空。看板读哪棵树，必须先定下。

需要定下：

- **锚定规则**：跟随 mainView 那条会话并沿 `parentId` 走到根？还是扫会话列表挑根？还是 Host 侧自己枚举（照 `whale-pet` 按 projection cache mtime 的做法）？三种在"同时有三棵树"时分别给出什么？
- **多根**：一个人同时开多个工作台（不同任务源 / 不同仓库）算不算支持？若只支持一条，怎么显式切换、切换后看板主体是谁。
- **冷会话**：实时推送只覆盖 live 会话，冷会话只有 cache 快照。看板打开时怎么补齐——`refreshProjections` 能不能救冷会话、补不齐的代价、以及"看着像实时其实是快照"要不要在界面上说破。
- **子会话视角**：用户在某个子智能体会话里点开工作台，看到的是它所在那棵树，还是空白 + 引导？

## Answer

**工作台默认是唯一的；将来有多棵树时，锚定规则是"跟随当前视图"。**

- **唯一**：不设工作台选择器，不持久化"上次选的那棵"。默认视野里就是一棵 Team 树。
- **锚定**：在当前会话里打开看板时，**沿 `parentId` 上溯到根**，读那根的 `agentTeam`。规则是"跟随当前"——你在哪棵树里（哪怕是它的子智能体会话），看板就显示那棵树。没有当前会话可跟随时，取最近活跃的一棵。
- **为什么不能读"当前会话"的 `agentTeam`**：`agentTeam` 只在根会话上有值，子会话的板必为空。客户端也没有全局"当前会话 id"字段：从 `sessions.list` 里 `retainedBy.mainView > 0` 的行推出当前会话；`main` keyed 槽是 `root` 作用域，拿不到 `useSession`/`useProjection`，用 `useSessions` + 沿 `parentId` 上溯（先例 `packages/client/ui-workspace/src/client/tree.ts:46-56`）。
- **多棵树**：不同时列出、不做选择器；仍用同一条规则（跟随当前）。
- **冷会话**：**不补，只靠推送。** 打开看板不对锚定会话调用 `refreshProjections`；冷（未打开）会话没有实时推送，看板可能先空，直到那条根会话被打开/激活。不为此加刷新按钮或轮询。
- **子会话视角**：在子智能体会话里打开看板，显示它所属的那棵树（沿 `parentId` 上溯），不是空白。
- **参考（Host 侧，未采用）**：Host 能枚举全量会话并按 `header.parentSession` 判根（`sessionQuery.listSessions()` + `traceSession`），也能直接读任意会话的 `agentTeam`；客户端没走这条，因为锚定要跟人的当前视图走。
