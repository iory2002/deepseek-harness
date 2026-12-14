# 11 — 工作项索引怎么落地

Type: grilling
Status: resolved

## Question

工作项索引要走"主脑工具调用 → `tool/call` 事件 → 自定义投影"这条唯一可回放的路，落地时还有几件必须定：

- **工具粒度**：一个 `workbench_item_set` 只改一项（照 `team_task_update` 的 CAS），还是一个批量工具一次写多项？工具参数会进模型上下文，粒度决定 token 代价与失败重试的范围。
- **索引值大小**：整块投影等于全部工作项。上限多少、超出怎么淘汰（`team_task` 是 256 + tombstone）。已完成的工作项留在投影里，还是移出？
- **wire 形态**：`summary` 与 `view` 怎么分工，才不至于让 `sessions.list` 每一行都背着全部详情。
- **CAS 与冲突**：工作项 revision 谁递增；主脑与"将来的另一个人"同时改一项时谁赢。
- **折叠边界**：投影 `apply` 只认自家工具的 `tool/call`，还是也认 `team/task`？按票 01 的裁决，执行单变化**不**改工作项态（只标黄），这条要写进折叠规则，否则会变成隐式同步。

## Answer

**索引是一条折叠成功工具调用的投影；写入一次一项、带 CAS；读回靠 `workbench_item_list`。**

- **落地形态**：bundle 的 Host 半注册 `workbench_item_set`（写）与 `workbench_item_list`（读）两个工具，**只挂在 lead 的 preset**（四份角色不挂，子代不能改索引）。再注册自定义投影，把日志里的调用折叠成索引。
- **折叠只认成功的 `tool/result`**（`message.isError !== true`），用 `callId` 配对 `tool/call` 取参数 —— `tool/call` 在策略/校验/执行前就写入，单折它会把失败调用也算进去。参数是原始 JSON 字符串，必须解析 + 校验；非法参数忽略、**不抛错**（`apply` 抛错会让该投影对该会话永久停在失败之前）。若将来 lead 拿到 `run_code`，还必须同时折 `tool/ptc-dispatch`。
- **写入**：`workbench_item_set` 一次一项；更新必须带 `expectedRevision`，不符报 `WB_STALE_REVISION`。主脑可在同一 turn 里连发多次调用批量改。
- **读回**：`workbench_item_list` 返回 id / 标题 / 优先级 / 状态 / 执行单 id —— 上下文压缩或会话重启后主脑靠它找回"我收过哪些单"。
- **保留**：已完成 / 已失败保留，看板折叠展示；上限 **200**，超了在折叠里自动淘汰最旧的已完成（没有可淘汰的已完成项时，创建被工具拒绝）。
- **wire**：summary（进 `sessions.list` 行）= id、title、priority、status、执行单计数；view = 全量（含 snapshot、note、teamTaskIds、revision）。索引值保持引用，避免无关事件触发推送。
- **折叠边界**：只折自家两个工具的调用；执行单（`team/task`）不折进工作项状态 —— 票 01 定了"不一致只标黄"，看板把 `agentTeam` 与索引并排合成。单写者（只有 lead 写）+ CAS，冲突只剩并发工具调用一种来源。
- **版本**：折叠语义 / 字段变更必须 bump `stateVersion`，旧 checkpoint 会被丢弃并从 `init` 重放全部历史。
