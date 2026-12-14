# Map — 多智能体协作工作台（DSH 内，单人本机）

Type: map
Status: open
Label: wayfinder:map

## Destination

为 **单人本机** 产出一份**可评审的设计规格**：在 DSH 内部用一个 **bundle**（四份角色 preset + 一个 Host 半 + 一个客户端整页看板），把 DSH 已有的**子智能体树**与 **`agent-team` 持久任务板**组织成一张**多智能体协作工作台**——

主脑从内网平台（Jira / Jenkins / GitLab / Confluence / Figma，经现成 MCP）取任务，按优先级派给**只做一件事**的子智能体；子智能体在 DSH Web GUI 的「工作台」整页里可见，连同**可测的执行信号**（墙钟、轮次、token、状态与树路径）与单独标注的**整机读数**。

规格必须回答：任务模型与状态机、派单与优先级策略、监控契约、看板信息架构与数据来源、失败回收、四份 preset 的边界、以及验收标准。**按子智能体归属的 CPU / 内存 / 磁盘已证伪并从图中删除**（见已关闭的 [04](issues/04-resource-attribution.md)）。

## Notes

- **交付物**：[spec.md](spec.md) —— 12 张票全部 resolved 后综合的设计规格。票与 map 作为决策出处。

- **领域**：DSH 内部的多智能体协作界面。沟通语言：中文。
- **每个会话开始前先读本文件的 Destination。**
- **事实先查证，不臆断。** 权威来源是仓库本身：`packages/subagent/*`、`packages/team/*`、`packages/client/ui-agent-team`、`ui-subagent`、`ui-slots`、`packages/bundle/*`。调研笔记落在 `notes/`，票正文只留链接与结论。
- **复用优先。** 子智能体树、`agent-team` 任务板、`ui-agent-team` 看板分区、`sessionPanelActivities` 今天就在跑的 GUI 里。真正要新写的只有**整页工作台**——资源采样器已随 04 删除。
- **按需加载** `grilling` 与 `domain-modeling`。
- **回答者偏好**：一次只问一题，使用多选界面。
- **preset 的机制事实**：preset 只有 5 个字段（`id`/`name`/`description`/`order`/`plugins`），**没有模型字段**——模型走 `tool-subagent` 的 `modelSelection`/`agentOptions` 或继承父 Agent，与 preset 正交。**工具面是真裁**：web bundle 把工具行在 Host 平面 `disabled: true`，由各 preset 自己挂载，不挂就没有 executor。preset **不是安全沙箱**（YAML 能执行 Host 代码，Host 平面注册的工具到达所有 preset）。`agent_preset` 的 schema **只有 id 枚举**（来自 `allowedAgentPresets`），没描述；拼错的 id 到真正调用才报 `agent-preset/not-found`。自定义 bundle 可自带 preset（`dsh.bundle.patch` 里列文件），但加 id 要**整行重述** `tool-subagent` 的 config。
- **tracker**：本地 markdown，沿用 `.scratch/<effort>/` 约定（与 `team-shared-workspace` 同构）。
- **第三方 bundle 的持久化天花板**：能注册投影（`ctx.sessionProjections.register`），**不能新增会话事件**——未知事件会让日志下次冷开时被拒。自建数据要可回放，只能折叠主脑已记录的事件（`team/*`、`todo/*`、自家工具的 `tool/call`）。纯外部数据只剩"Host 内存 + Fetch 路由"，且不进 `sessions.list`、不可回放。

## Decisions so far

### 已关闭的票

<!-- 一张票一行；点链接看细节 -->
- [04 — 资源采样的可行边界](issues/04-resource-attribution.md)：**这条维度整个删掉。** 出厂默认只装 `spawn` + `fork`，子代与父同进程同事件循环，没有可归属的 OS 对象；`SubprocessHandle` 不发布 pid，全仓唯一对外给 pid 的是 terminal；Windows 侧 CPU 的 FFI 绑了却丢结果、内存一个都没绑、磁盘没有进程级口径。**真正的缺口是句柄，不是采样手段。** 保留的替代量是墙钟、轮次/token、状态与树路径；OS 数字只能是宿主口径并显式标注。
- [05 — 看板的数据来源与订阅](issues/05-board-data.md)：**看板的主体不是"当前会话"。** `agentTeam` 是 per-Session、以 Team 根会话为 key 的整块值，Host 在每个改动事件后整块广播给每个浏览器；而 `main` keyed 槽**不绑 Session**，当前主视图常是子智能体会话——**那里 `agentTeam` 必为空**，必须沿 `parentId` 走到根再读（票 10）。`TeamBoard.tsx` 与 `ui-subagent` 的**代码不能外借**（feature 插件禁止运行时互相 import），能外借的只有 `useSessions` + `refreshProjections` 这套读法。推（投影）只覆盖 live 会话，冷会话只有 cache 快照。资源数据做不成投影（投影只吃 SessionHeader + 会话事件），精确 Fetch 路由是 my-dev bundle 唯一自足的出口。
- [01 — 任务模型与状态机](issues/01-task-model.md)：**双实体，1:N。** 工作项（id 用 `source:key` 天然幂等，主脑写的七态意图：`captured`/`split`/`running`/`awaiting`/`done`/`failed`/`held`）→ 执行单（`team_task` 原生四态，子代认领）。**准入只收主脑决定要做的**，看板是工作队列不是 Jira 镜像。**两套状态并排显示，不一致就标黄**——这是"主脑以为在跑、实际空转"唯一的可见处。取回时存快照，心跳只重拉**名下仍有未完成执行单**的工作项，行上标新鲜度。落地：主脑用 bundle 自带工具写索引 → 折叠 `tool/call` 的自定义投影（第三方不能新增 session 事件，但能注册投影）。
- [07 — 四份角色 preset 的边界](issues/07-preset-bounds.md)：**角色 = preset（执行面）+ 派单卡（认知面）。** preset 管工具面/人格/技能/能否再派子代；一份 `roles/<id>.md` 派单卡（什么时候派、要什么输入、交回什么、不做什么）由 bundle 的 `list_roles` 工具喂给主脑——因为 `agent_preset` 只有 id 枚举、没有描述。**加角色不改代码**：preset 文件 + 派单卡 + 一行 `allowedAgentPresets`（整行重述 config）。工具面是真裁（不挂就没有 executor），但 preset **不是安全沙箱**。四份的刀口：设计写方案、代码改代码+跑测试+可 commit 不可 push、文档只写 docs、审查**纯读且不挂 shell**（不跑测试，测试归将来的测试角色）。模型四份默认同档，preset 没有模型字段。派错角色硬报错，不设兜底 preset。
- [02 — 派单与优先级](issues/02-dispatch.md)：**优先级是主脑收下时落的 P0–P3**（Jira priority 只作建议，插队 = 显式顶到 P0）；**排队是工作台自己的事**——并发上限可配、默认 3（不是 DSH 的 8 槽），超出的执行单 `pending` 无 owner、看板标"排队中"，绝不用 `ACTIVATION_LIMIT_REACHED` 做流控；同一工作项可并行拆多单，但**代码单串行**（同工作区无锁，`writeScopes` 只警告）；**拆单时就把 `blockedBy` 写全**（设计 → 代码 → 审查），依赖边是计划、主脑接力是执行，改道必须显式改边。
- [03 — 监控契约：完成通知 + 兜底心跳](issues/03-watch-contract.md)：**心跳 = bundle 的 Host 半托管的一条 10 分钟 `schedule`**（target 主脑 session）；有在跑执行单才存在、没有就删。`goal` 不行（无定时、重启 disarm），`wait_agent` 不行（只在 turn 内）。每次唤醒（完成通知 / 心跳 / 用户消息）都跑同一个幂等派单循环：读板 → 重拉活跃工作项快照 → 派 `ready` 且无 owner 的单到上限 → 超时单交票 08。不设去重状态，靠板子真相 + CAS + 在跑名单。代价：每次心跳是一条进日志的 user 消息，开一个真实 turn 烧 token；`schedule` 投递非原子、崩溃可重复投递 —— 所以循环必须幂等。
- [08 — 失败与回收](issues/08-failure-recovery.md)：**卡住由 Host 判、主脑处置**：Host 读子会话 `subagentTiming.active.through`，>15 分钟无新事件标"疑似卡住"（总墙钟不算）；主脑心跳时决定 interrupt → release → reassign/改派/标失败，Host 不自动动手。**收回 owner 只能显式做**（只有 root 能 release/reassign；无自动回收；owner 指向中断子会话会卡在 `in_progress`）。**失败自动重试 1 次**（同单 reassign 新子代、同 preset），再失败标红、工作项落 `failed`。**中断=取消**（release 回 `pending`、不消耗重试；`stopReason='aborted'` 无法区分来源，靠主脑自己记）。前提：在 lead 的 `tool-subagent-control` 打开 `interrupt: true`。
- [11 — 工作项索引怎么落地](issues/11-index-plumbing.md)：**索引 = 折叠成功工具调用的自定义投影**；bundle 注册 `workbench_item_set`（一次一项、带 `expectedRevision` CAS）与 `workbench_item_list`（读回），**只挂 lead preset**。折叠只认**成功的 `tool/result`**（`isError !== true`），用 `callId` 配对 `tool/call` 取参数并校验（`tool/call` 在策略/校验前就写入，只折它会把失败调用算进去）；`apply` 遇坏数据不抛错。已完成保留、看板折叠，上限 200，超了淘汰最旧已完成。summary 只带 id/title/priority/status/计数进 `sessions.list`，view 全量。只折自家工具，执行单不折进工作项态（票 01 只标黄）。`stateVersion` 变更需 bump 重放。
- [06 — 看板的信息架构](issues/06-board-layout.md)：**选 C —— 泳道 + 抽屉。** 四列带计数（待开工 / 进行中 / 待审 / 已完成·失败）回答"几单在跑、卡在哪"；点卡片开右侧抽屉看详情（标题、优先级、来源、状态、快照时间、收下原因、执行单）。子智能体状态与执行信号同处一条底栏（名字 + 角色 + 状态 + 墙钟/轮次/token），整机读数（宿主口径）放底栏末尾。主脑计划只占顶栏一个 chip。窄窗口泳道降 2 列。否决 A 三栏与 B 表格+内联展开。
- [09 — 验收标准](issues/09-acceptance.md)：**交付一份 `spec.md`**（票与 map 作决策出处）。**验收 = 场景可判定 + 观察度量**：九条场景（取单 / 拆单 / 派单 / 完成交接 / 看板 / 卡住回收 / 失败重试 / 重启恢复 / 索引失败），每条有可判定通过条件；真实完成量、误派率、人介入、延迟、token 只作观察值不作门槛。**结构硬、数字调**：双实体、主脑接力、Host 托管心跳、单写者+投影索引、看板锚定、角色双件套、preset 工具面真裁是硬约束；并发 3、心跳 10 分钟、卡住 15 分钟、索引 200、P0–P3 是可调参数。
- [12 — 主脑的上下文与 token 预算](issues/12-lead-budget.md)：**不设硬停**，压缩交给 DSH 自动（`compaction-basic`：80% 阈值、保留 16% 尾部、旧跨度摘要、先剪枝大工具结果）；**看板顶栏显示 `contextPressure` 占用**，不用 `sessionStats` 当预算；主脑 prompt 自律"接近阈值先收尾"；**核心原则：状态外置** —— 关键结论写进工作项索引 / 任务板，主脑每轮读板重建，压缩后不丢。不做阈值 steer 提醒、不做 deny 派单硬停、不做会话级暂停（DSH 没有该 API）。
- [10 — 看板锚定哪条根会话](issues/10-board-anchor.md)：**工作台默认唯一**，不设选择器；将来多棵树时**跟随当前视图**——从 `sessions.list` 的 `retainedBy.mainView > 0` 行取当前会话，沿 `parentId` 上溯到根读 `agentTeam`（不能读当前会话自己的板，子会话必空）。没有当前会话取最近活跃的一棵。**冷会话不补，只靠推送**：不对锚定会话调 `refreshProjections`，看板可能先空到那条根会话被打开。

### 建图前的锁定前提（无票）

- **终点形状**：一份可评审的设计规格。不写实现代码，不出原型交付物（票 06 的一次性原型只为拉高讨论保真度）。
- **使用者与边界**：单人本机。**不碰多人身份、可见性、共享写入**——那是 `team-shared-workspace` 那张图的题目。
- **形态**：住在 DSH 里，一个 bundle 三件套（四份 preset + Host 半 + Client 半整页看板）。
- **任务源**：现成 MCP（Jira / Jenkins / GitLab / Confluence / Figma）直接给主脑，**不设计适配层**。任务怎么来、字段怎么读，交给主脑即席判断。
- **监控**：**事件驱动为主**——子代完成时向父会话投完成通知，主脑因此获得下一轮；叠一个**慢心跳**兜底。心跳处理三个已知缺口：父离线时通知不补投、`team_task` 变更不唤醒任何人、子代不活跃但没人释放归属。
- **交接**：**主脑接力**。子代只交回结果，主脑收下再派下一单；`maxDepth` 保持 **1**，子代不派生孙代。
- **看板位置**：**新开一个整页「工作台」**（`main` keyed 槽 + `sidebar.panellist` 入口），不挤在会话面板里。
- **可观测性（原"资源"）**：**只显示测得准的东西**。按子智能体归属的 CPU / 内存 / 磁盘已删除——做不到，且不接受用整机或 Host 进程的读数冒充某个子代。保留的是按子代可分量的执行信号（`subagentTiming` 墙钟、`sessionStats` 的轮次/步骤/工具墙钟/decode token、状态与树路径）；OS 数字只能是宿主机口径，若显示必须显式标注为宿主而非子代。
- **人在环**：**全自动**。安全闸复用 DSH 已有的工具审批（落盘、跑命令、推分支本来就有人点头），不另造"开工前确认"。
- **角色**：**四份 preset**——设计 / 代码 / 文档 / 审查。

## Not yet specified

<!-- 无法精确成票的迷雾；随前沿推进逐步毕业 -->

- 测试角色（第五份）的边界：跑什么、能不能改代码、要不要人批。本次不做，但定义机制要为它留位。

## Out of scope

- **团队共享看板 / 多人身份与可见性**——已确认单人本机；属于 `team-shared-workspace` 那张图。
- **工作台的实现代码**——本图只出规格。实现交后续一次会话。
- **内网平台的适配层**——已有 MCP，主脑直接持有。
- **上游缺口修复**：跨进程共享任务板、worktree 隔离、owner 自动释放、多人同看一条会话。这些是 DSH 的已知限制，本图只在规格里绕开，不改上游。
- **子代自己派生孙代**——`maxDepth` 保持 1。
- **"给每个子智能体一个内存 / CPU / 磁盘数字"**——已证伪：同进程子代没有独立 OS 进程，`SubprocessHandle` 也不发布 pid。规格里删掉，不在看板上补一个假的估计值，也不拿宿主读数冒充。
- **给 `SubprocessHandle` 加 pid、把进程树接口从 terminal 提出来**——那是上游架构改动，不是本图的工作台设计。
