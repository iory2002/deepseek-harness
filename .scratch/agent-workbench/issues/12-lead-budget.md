# 12 — 主脑的上下文与 token 预算

Type: grilling
Status: resolved

## Question

主脑一跑就是很多轮，子代结果不断回到它的上下文里。看板已经显示了子代的 token（底栏 chip），但主脑自己的预算还没有任何说法。

需要定下：

- **压缩**：什么时候压缩主脑的上下文？这是谁的事——DSH 的 compaction 自己会做，还是主脑要做判断？压缩掉的东西它还能去哪找（工作项索引、`team_task` 板、子会话日志）？
- **预算**：有没有 token / 轮数上限？耗尽后工作台是停、降级（只派单不评估），还是告警等人？
- **看板**：主脑的上下文占用 / 预算要不要显示？显示在哪（顶栏 chip？抽屉里？还是根本不显示）？
- **责任**：硬停由 Host 插件做（读得到 `sessionStats`），还是主脑自律（prompt 里写"接近上限就收尾"）？

## Answer

**不设硬停；压缩交给 DSH 的 `compaction-basic`；看板显示 `contextPressure` 占用；主脑靠"读板重建状态"保持清醒。**

- **压缩**：`auto` 默认开。`agent/pre-step` 时上下文到阈值（`thresholdRatio` 默认 0.8、headroom 65536、保留尾部 `retainRatio` 0.16）就压缩：先把过大的工具结果剪枝，再把旧跨度换成一条 `<compacted-summary>`；被遮住的事件仍在日志里，只是不再进模型请求。provider 报 `CONTEXT_WINDOW_EXCEEDED` 时强制压缩并重试一次。**没有模型可调的压缩工具**，只有人类 `/compact`。
- **不设硬停**：预算耗尽不阻止派单。持久性来自外部状态 —— 工作项索引与 `team_task` 板都是日志折叠出来的，主脑每轮从板子重建"现在有什么"，不靠上下文记忆。压缩只保证摘要文本；子代结果细节若落在被压段就只剩摘要，**所以关键结论要写进索引 / 任务板**，不留在对话里。
- **显示占用**：看板顶栏显示 `contextPressure` 的占用（`projectedTokens / contextWindow`，标注"约"）。**不用 `sessionStats`** 当预算（它只有轮次/步骤/耗时/decodeTokens，没有输入 token 与剩余量）。Host 读 live 投影；冷会话只有可能滞后的缓存。
- **自律**：主脑 prompt 写明"接近压缩阈值就先收尾尾部、别新开单"。
- **不做**：阈值 `steer` 提醒（提醒本身进上下文耗预算）；`tools/pre-execute` deny 派单硬停（会让工作台在你不时停滞）；会话级暂停（DSH 没有该 API，只有 `agent.cancel` 中止当前 turn）。
