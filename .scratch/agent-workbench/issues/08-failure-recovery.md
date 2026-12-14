# 08 — 失败与回收

Type: grilling
Status: resolved
Blocked by: 01

## Question

子代**失败、超时、被中断、掉线不吭声**时怎么办？

已知事实：`team_task` 的 owner **不会自动释放**（不活跃、中断、退出都不释放）；`team/mode` 按根 Session 保存；主脑离线时完成通知不补投。

需要定下：

- 谁在什么时候收回 owner？超时阈值多少、依据什么算？
- 看板上"在跑"与"卡住"怎么区分——只靠时间，还是有心跳信号？
- 重试策略：重试几次、原样重派还是换 preset / 换模型重派、失败的任务要不要降级成"给人看"？
- 被中断（`interrupt_agent`）算失败还是算取消，状态机怎么走？
- 任务最终失败要不要回写 Jira？本图已定"不设计适配层"，那回写是不是也一并交给主脑即席判断？

## Answer

**卡住由 Host 判定并标黄，处置由主脑做；失败重试 1 次；中断算取消。**

- **"在跑" vs "疑似卡住"**：Host 插件读子会话的 `subagentTiming.active.through`（最后活动时间），超过 **15 分钟**没有新事件（≈ 两个心跳周期）→ 标"疑似卡住"。**不以总墙钟超时判定**（长构建会被误杀）。`list_agents` 的 `running`/`inactive` 只表示是否在跑，不区分完成/失败/中断，主脑工具也拿不到活动时间 —— 判定只能由 Host 做。
- **处置者是主脑**：心跳唤醒时主脑在板上看到标记，自己决定 interrupt → `team_task_update` release（回 `pending`）→ reassign 重派或改派，或标失败交人。Host **只标黄 + 唤醒**，不自动中断/回收。
- **收回 owner**：只有主脑能做（root 才可 release/reassign/reopen；owner 可 release 但不能抢单）。没有自动回收：owner 指向被中断但仍存在的子会话时，任务会停在 `in_progress`，必须显式 release / reassign。
- **失败重试**：`stopReason=error` 时同一执行单 `reassign` 给一个新子代**自动重试 1 次**（同 preset 同模型）；仍失败 → 标 `failed`、看板转红、工作项落 `failed`，等人。重试次数记在执行单上。
- **中断 = 取消**：`interrupt_agent` 后执行单 `release` 回 `pending`，**不消耗重试次数**；只有 error 才计数。注意：通知的 `stopReason='aborted'` 与其他 abort 无法区分 —— 只有主脑知道自己中断过，所以"取消"由主脑自己记，不能靠解析通知。
- **前提**：`interrupt_agent` 在 shipped preset 里是关的（`interrupt: false`）—— 规格要写明在 lead 的 `tool-subagent-control` 配置里打开。
- **标黄只是提示，不改状态**：工作项与执行单的不一致不自动修正，由主脑处置时显式改。
- **失败通知**：主脑在线才收到，离线不补投 → 由心跳读板发现。激活失败（start 就抛错）是工具内报错、无通知，主脑当轮就知道。
- **回写 Jira**：不做专用设计；主脑用现成 MCP 按需写（与"不设计适配层"一致）。
