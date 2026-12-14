# 07 — 四份角色 preset 的边界

Type: grilling
Status: resolved

## Question

设计 / 代码 / 文档 / 审查四份 preset，**各自能碰什么**？

需要定下：

- **审查**是否只读：能不能直接改文件、能不能跑测试？（只读会让"审查完的修复"必须回到主脑再派一单。）
- **代码**能否提交、推分支、开 PR？还是只到"改好 + 测试通过"为止，提交留给主脑或人。
- 四份是否用不同模型档位（审查用强模型，文档用便宜的？），还是全用默认。
- preset 的物理位置：放进本 bundle，还是留在 profile？能不能被单独替换。
- 主脑用 `agent_preset` 参数选 preset 时，如果派错了角色（拿代码 preset 去写文档）谁来兜、怎么发现。

## Answer

**角色 = preset（执行面）+ 派单卡（认知面）。今天四份，加角色不改代码。**

- **标准化定义（双件套）**：
  - `presets/roles/<id>.patch.yml` —— DSH 原生 `@deepseek-ai/dsh-agent-preset` 行。`plugins` 决定**工具面、人格、技能、能否再派子代**。不挂的行真的不在工具表里，模型连 schema 都看不到。
  - `roles/<id>.md` —— 派单卡：一句话职责、什么时候派、需要什么输入、交回什么、不做什么。bundle 的 Host 半提供一个 `list_roles` 工具把这批卡喂给主脑 —— **因为 `agent_preset` 的 schema 只有 id 枚举、没有描述**。
- **新增一个角色**：加 preset 文件 + 加派单卡 + 把 id 加进 `tool-subagent` 的 `allowedAgentPresets`（patch 整行替换 config，要连 `provider`/`toolName`/`modelSelection` 一起重述）。三步，不碰代码。
- **四份的第一刀**（设计/文档的刀口是按常识落的，不同意直接改）：
  - **设计**：写设计文档与方案，不改代码。
  - **代码**：改代码 + 跑测试；可 `commit` 到自己的 `feat/<工作项>` 分支，**不能 push、不能开 PR**。
  - **文档**：只写 docs 类文件，不改代码。
  - **审查**：**纯读**（`tool-fs` 只留 read + search），**不挂 shell**，不跑测试；只出问题列表，不碰文件。测试归将来的测试角色。
- **模型档位**：四份默认同档，作为配置保留但不默认差异化（保住 fork 的 KV 前缀复用，也不让"这单为什么差"变成模型问题）。preset 本身没有模型字段。
- **派错角色**：不在 allowlist → `PRESET_NOT_ALLOWED`；id 不存在 → `agent-preset/not-found`（带 available 列表）。child 不启动，该次调用返回 errored tool result。**不设第五份兜底 preset** —— 硬报错比"悄悄用通用角色做错"强。
- **边界，必须写进规格**：
  - preset **不是安全沙箱**：YAML 与插件能执行 Host 代码；Host 平面注册的工具到达所有 preset 的 Agent，preset 排不掉。它锁的是**工具面**，不是权限。
  - 只读是"工具没挂载"，是可验证的执行层约束；但 shell 一旦挂上就能绕过，所以审查不挂 shell。
  - 审查不跑测试 → 它审的是"代码看着对不对"，"跑不跑得通"归将来的测试角色或代码角色自己。
