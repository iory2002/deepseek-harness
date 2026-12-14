# 03 — 监控契约：完成通知 + 兜底心跳

Type: grilling
Status: resolved
Blocked by: 02

## Question

"事件驱动 + 慢心跳"落到 DSH 的机制上，**具体契约是什么**？

需要定下：

- **心跳用什么原语**：`schedule` 定时投一条 prompt、`goal` 的自动续轮、还是会话内 `wait_agent`？三者对"主脑在线/离线""单次会话最长多久"的假设不同。
- **周期**：多长？凭什么是这个数？
- **每次心跳检查哪几件事**：在跑的子代、任务板 revision 有没有变、超时的单、资源阈值、被中断但没吭声的子代。
- **去重**：完成通知与心跳同时到达时，怎么保证不会对同一单重复派发？
- **离线补齐**：主脑不在线期间子代完成的结果、任务板变更，下次在线时怎么一次看全？

## Answer

**心跳 = bundle 的 Host 半托管的一条 10 分钟 `schedule`（target = 主脑 session）；每次唤醒都跑同一个幂等派单循环。**

- **原语**：`schedule`。淘汰理由（已核实）：`goal` 不是定时——whole-agent idle 就连续续轮、无间隔，且 session-start/resume/fork/插件重载都会 disarm、不会自续；`wait_agent` 只能在已有 turn 内阻塞，看不到 schedule 的 `followup`（它进 nextTurn）。只有 `schedule` 持久在 Host、跨重启保留、到点会 resolve/resume 目标 Agent 再投递。
- **生命周期**：Host 插件管。**有在跑的执行单 → 确保一条心跳 schedule 存在；没有 → 删除。** 主脑不负责排/删（避免忘删后空转）。
- **周期**：默认 **10 分钟**，可配（`every` 最小 60s）。
- **每次唤醒做同一件事（幂等）**：
  1. 读任务板（`agentTeam`）与子代名单；
  2. 重拉"名下仍有未完成执行单"的工作项快照（票 01）；
  3. 找 `ready` 且无 owner 的执行单，派到并发上限（票 02）；
  4. 超时 / 不在跑但未完成的单 → 失败回收（票 08）。
- **去重**：不建设额外去重状态。通知与心跳可能同时到，但每轮都先读板子真相，只派 `ready` 且无 owner 的单；`expectedRevision` CAS 防并发写，在跑名单是第二道闸。重复唤醒最多多跑一次空循环。
- **离线补齐**：schedule 持久在 Host，主脑会话 inactive 时到点会先 resume 再投提醒。重启后 recurring 只补**最新一次漏掉的触发**（无重试循环、不补积压），主脑上线读一次板就补齐。主脑离线时子代完成不补投 → 由心跳读板发现。
- **代价（写进规格）**：每次心跳投递是一条 `source.kind='schedule'` 的 **user 消息**，进入会话日志与模型输入，并开一个真实 turn 烧 token。schedule 投递与回执非原子，崩溃可重复投递 —— 这正是派单循环必须幂等的理由。空闲零成本靠的是 Host 删了 schedule，不是"唤醒免费"。
