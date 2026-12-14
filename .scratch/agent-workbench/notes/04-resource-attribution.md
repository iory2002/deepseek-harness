# 04 — 资源采样的可行边界（research）

**问题**：把"一个子智能体的 CPU / 内存 / 磁盘占用"采出来，在 DSH 里能做到什么程度。

本文只回答**能测到什么、测不到什么、代价是什么**。不含实现方案。引证写作 `相对路径:行号`；行号以本文件写作时的仓库状态为准。

> 口径说明：票面写"七种 provider"但只列了六个名字。仓库里注册到 `ctx.subagents` 的 provider 实际有七个：`spawn`、`fork`、`dsh-sdk`、`acp`、`codex`、`claude-code`，加 `experimental/subagent-oar` 的 `oar`。下文按七个写。

---

## 1. 七种 provider 各自的可归属性

### 结论

| provider | 承载形态 | 父进程可得的 OS 身份 | 可归属粒度 |
| --- | --- | --- | --- |
| `spawn` | 同进程、同 cordis context、同事件循环线程 | 无 | **零**（只有宿主进程整体） |
| `fork` | 同上，多继承父的已完成轮次 | 无 | **零** |
| `dsh-sdk` | 独立 Node 进程（自己的 profile / session / `$DSH_HOME`） | 无（`ChildProcess` 是 SDK client 的私有字段） | 理论上是整棵进程树；**今天取不到句柄** |
| `acp` | 独立子进程，经 `ctx.subprocess.spawn` | 无（`SubprocessHandle` 不含 pid） | 同上 |
| `codex` | 独立子进程，经 `ctx.subprocess.spawn` | 无 | 同上 |
| `claude-code` | 独立子进程，经 `ctx.subprocess.spawn`（argv 由 Anthropic SDK 组合） | 无 | 同上 |
| `oar`（experimental） | OAR 自己的 native runtime 进程 | 无（run handle 只是 `subprocessRunHandle`） | 取决于 OAR，DSH 侧为零 |

两条压在表上的事实：

1. **provider 契约本身不带任何进程或资源字段。** `SubagentRun` 只有 `id` / `result` / `dispose()`（`packages/subagent/subagent/src/types.ts:268-284`），`SubagentProvider` 只有 name/capabilities/inheritsParentContext/start（`:294-299`）。所以"一个正在跑的子智能体"这个对象，从服务层往下看根本没有进程身份这个概念。
2. **出厂默认只装了两个同进程 provider。** `packages/bundle/base/cordis.patch.yml:395-403` 只加载 `subagent-spawn-in-process` 与 `subagent-fork-in-process`；`acp` / `codex` / `claude-code` / `oar` 都是插件，不出现在默认 bundle 里。**默认配置下的可归属性是零，不是一个近似值。**

### 依据

- **`spawn`**：模块头写明"runs each child as a fresh child Agent on the same cordis context"（`packages/subagent/subagent-spawn-in-process/src/index.ts:1-7`），注册体只传 `providerName`（`:48-50`）。同进程 ⇒ 没有可归属的 OS 对象。
- **`fork`**：同一模块形态，差别只在 `inheritsParentContext = true`（`packages/subagent/subagent-fork-in-process/src/index.ts:34-44`），注册体 `:47-49`。
- **`dsh-sdk`**：注释直接说明它**不走** `ctx.subprocess`——"The SDK client spawns the child rather than using `ctx.subprocess` — the subprocess seam's documented exception for SDK-managed transports"（`packages/subagent/subagent-dsh-sdk/src/run.ts:1-11`）。真正的 spawn 点在 `packages/sdk/client/src/client.ts:226-230`，`ChildProcess` 存进 `private child`（`:197`），类上没有公开访问器。这是七个里唯一"进程不归 subprocess seam 管"的。
- **`acp`**：`AcpRunSpec.spawn` 的类型就是 `(spec: SubprocessSpawnSpec) => SubprocessHandle`（`packages/subagent/subagent-acp/src/run.ts:67-72`），调用点 `:346-354`。
- **`codex`**：同样 `readonly spawn: (spec: SubprocessSpawnSpec) => SubprocessHandle`（`packages/subagent/subagent-codex/src/run.ts:149-152`），argv 由包内 `codexAppServerArgv()` 决定（`:135`），spawn 调用 `:234-240`。
- **`claude-code`**：Anthropic SDK 的 `SpawnedProcess` 被投影到共享的 `SubprocessHandle` 上（`packages/subagent/subagent-claude-code/src/process.ts:67-80`），`claudeSpawnSpec()` 负责把 SDK 的 argv/cwd/env 翻成 seam 的 spec（`:46-61`）。注意 argv 由 SDK 组合，DSH 侧只看到最终 spec。
- **`oar`**：模块头 "OAR owns native processes"（`packages/experimental/subagent-oar/src/index.ts:1-6`），run handle 仍是 `subprocessRunHandle`（`packages/experimental/subagent-oar/src/run.ts:271`）。

---

## 2. Windows 上不引第三方依赖时的可信做法

### 结论

先纠正一个常见误解：**DSH 今天拿不到任何子进程的 PID**。所以"子进程型 provider 可按进程树归属"是**架构成立、当前不可取**——缺的不是采样手段，是句柄。

分开看四件事：

| 想量的东西 | Windows 上可信的 OS 口径 | DSH 现状 |
| --- | --- | --- |
| 进程树 | Toolhelp32 全表 + `ParentProcessId` 走树，用 `GetProcessTimes` 创建时间做 PID 复用栅栏 | **已实现**，但只服务 terminal 的 ready/signal/teardown；接口只回 `{pid, started}`，不回 CPU/内存 |
| CPU | `GetProcessTimes(user+kernel)` 按进程；`JOBOBJECT_BASIC_ACCOUNTING_INFORMATION.TotalUserTime/TotalKernelTime` 按 Job 累计 | FFI **都已绑定**；`GetProcessTimes` 的 kernel/user 结果每次都被丢掉；Job 那边只 decode `ActiveProcesses` |
| 内存 | `GetProcessMemoryInfo`（按进程）、Job 的 `PeakProcessMemoryUsed/PeakJobMemoryUsed`（按树） | **一个都没绑定** |
| 磁盘 | 没有"占用"口径。进程级只有 I/O 计数（`GetProcessIoCounters` / Job io info），量的是吞吐字节，不是占用 | **没绑定**，也不该被当成占用 |

补充：`node:os` 帮不上忙——它只有主机级数字，没有按 PID 的接口。DSH 从 `node:os` 取的全是主机静态量（`cpus` / `platform` / `release` / `totalmem`，见 `packages/telemetry/host-environment/src/environment.ts:2,84-90`），全仓 `loadavg` / `freemem` 零引用。

### 依据

**子进程句柄/PID 是否已暴露：否。**

- `SubprocessHandle` 的全部字段是 `stdin` / `stdout` / `stderr` / `control` / `collected` / `done` / `terminate()` / `waitForExit()`（`packages/subprocess/subprocess/src/types.ts:169-196`）。没有 pid。
- local 实现里 pid 是抓了的：`const pid = child.pid`（`packages/subprocess/subprocess-local/src/spawn.ts:483`），但只喂给内部 `fallbackOwner()`（`:484-491`）；返回的 handle 由 `bindManagedProcess()` 组装（`:492-499`），而 `LocalSubprocessHandle` 相对公共接口只多一个 `terminateForHostExit()`（`:77-80`）。
- Windows 的普通路径更绕：父进程 spawn 的是一个 **runner Node 进程**，由 runner 持有 Win32 Job 句柄（`packages/subprocess/subprocess-local/src/windows-job.ts:136-155`；`spawn-runner.ts:315-316`）。父侧拿到的 `ManagedProcessLaunch` 只有 `stdin/stdout/stderr/control/direct/owner`（`packages/subprocess/subprocess-local/src/managed-owner.ts:24-31`，构造函数见 `windows-job.ts:261-268`）。**连 runner 的 pid 都没发布。**
- 唯一向调用方发布 pid 的 seam 是 **terminal**：`SubprocessTerminalHandle.readonly pid`（`packages/subprocess/subprocess/src/types.ts:257-259`），快照形态见 `packages/terminal/terminal/src/types.ts:129-142`。terminal 不是子智能体。
- `packages/shell` 全包 src 无 pid 发布；`packages/jobs` 也没有——`JobRegisteredData` 只有 jobId/owner/kind/label/startedAt（`packages/jobs/jobs/src/types.ts:24-37`），`JobSettledData` 加 finishedAt/status/cause（`:40-51`），`JobOutcome` 只有 status/detail/exitCode/result（`:68-90`）。没有 pid、没有 CPU/RSS。（`exitCode` 是唯一的 OS 侧事实。）

**进程树：已实现，但能力被限制在 terminal 用例上。**

- `windowsProcessTree()` 从 Toolhelp32 快照按 parentPid 走树，子先于父返回（`packages/subprocess/subprocess-local/src/windows-inspector.ts:58-83`）；全表枚举在 `snapshotWindowsProcesses()`（`:284-308`）。
- 创建时间身份（防 PID 复用）来自 `windowsProcessState()`：`OpenProcess` → `GetProcessTimes` 取 creation → `WaitForSingleObject(0)` 判活（`:310-337`），产出 `WindowsProcessState { started, active }`（`:29-34`）。
- `ProcessSnapshot` 的契约只回 `ProcessIdentity { pid, started }`（`packages/subprocess/subprocess-local/src/process-inspector.ts:9-12`，接口 `:34-55`）——**结构上就没有放 CPU/内存的位置**。
- 成本模型写在同一处：一次快照读一次表，之后的问题不再重读，因此"一次 poll 的成本与命令起了多少后代无关"（`process-inspector.ts:20-33`）。
- `snapshot()` 在 Windows 侧是懒枚举 + 每成员一次 `processState()`（`windows-inspector.ts:110-125`），即树走一遍 = 成员数个 `OpenProcess` + 2 次 FFI + 4 次 alloc/free。

**CPU：已经被读出来，然后被丢掉。**

- `windowsProcessState()` 为 creation/exit/kernel/user 各分配一个 FILETIME（`windows-inspector.ts:317-320`），实际只 decode `creation`（`:325`），kernel/user 两个句柄用完即弃。`WindowsProcessState` 没有 CPU 字段（`:29-34`）。
- Job 侧：`QueryInformationJobObject(cls, Buffer)` 的绑定是通用 buffer 形态（`packages/subprocess/win32-process/src/ffi.ts:112-118`），ABI 常量只声明了 `JOBOBJECT_BASIC_ACCOUNTING_SIZE = 48` 与 `ActiveProcesses` 偏移 40（`packages/subprocess/win32-process/src/abi.ts:37-44`）；唯一读取点只读 ActiveProcesses（`packages/subprocess/win32-process/src/process.ts:609-621`，README 同样只承诺 active process count：`packages/subprocess/win32-process/README.md:32`）。**48 字节里包含 TotalUserTime/TotalKernelTime，从未被 decode。**

**Job 句柄不在父进程手里。**

- 普通路径的 Job 归 runner 进程（`spawn-runner.ts:315-316`）；父进程只经 IPC 拿 `target-exit` / error（`windows-job.ts:197-268`）。
- ACL 沙箱自持 Job：`spawnInheritedJobProcess()` / `spawnPipedProcess()`（`packages/sandbox/sandbox-windows-acl/src/spawn.ts:4-5,34,49`）。
- 也就是说：**无论在不在沙箱里，父进程都不是 Job 的所有者，拿不到 Job 记账。**

**不引第三方依赖时，Windows 上 DSH 已经认可的一种取数方式：**

- PowerShell + CIM，`-NoProfile -NonInteractive -EncodedCommand` + UTF-16LE base64 脚本，带超时（`packages/telemetry/host-environment/src/environment.ts:92-101`；`Get-CimInstance Win32_Processor` 脚本 `:46-49`）。它的取舍与同处写明：单字段失败只标 `unavailable`，不整体失败（`:69-82`）；整份快照**只取一次，由调用方复用整个生命周期**（`:58-63`）。
- 这既是"可行"的证据，也是"贵"的证据：那条路线每次取数 = 起一个进程。

---

## 3. 采样周期与开销

### 结论

- DSH 现有最密的进程轮询是 **10ms**（Windows runner 轮询 Job），其次是 **15ms**（进程树退出等待）与 **50ms**（Linux scope 启动）。这些频率是**已经付过**的成本，说明"10ms 级别的 Job 查询"在工程上被接受；但它们是**单目标**查询，不是全表扫描 + 全树遍历。
- 新增采样的开销分三类，性质不同：
  1. **进程表枚举** O(本机进程数)，Windows 上是同步 FFI（Toolhelp32）；树走一遍再追加成员数次 `OpenProcess`+`GetProcessTimes`。
  2. **起进程取数**（PowerShell/CIM 路线）每次一个进程启动，成本与脚本大小、shell 初始化相关；DSH 因此把它定性为一次性快照。
  3. **同步性**：koffi 调用是同步的，落在 Host 的事件循环上。
- **采样会干扰被测对象，且默认配置下干扰最重**：默认的 `spawn`/`fork` 子代与采样器**跑在同一个 Node 事件循环里**。采样占用的时间直接计入子智能体的轮次延迟，同时子智能体的负载也直接污染读数——两边同源，没有隔离。
- 有一个现成的反向尺度：仓库把"观察者成本"当作测量污染显式对待。benchmarks 要求每个端点同时记录进程 CPU 与整进程峰值 RSS（`benchmarks/AGENTS.md:11`），前端性能预算的决策里则直接否决"扫描全部历史"因为"observer CPU and garbage collection"会进入被测区间（`.agents/notes/implemented/testing/2026-09-06-frontend-performance-budgets.md:19`）。工作台采样器面对的是同一个问题，且更糟：它和被测对象同进程。

### 依据

- 10ms Job 轮询：`this.pollTimer = setInterval(() => { this.poll() }, 10)`（`packages/subprocess/subprocess-local/src/spawn-runner.ts:320`）；轮询体是 `pollProcessExit` + `isJobEmpty`（`:352-369`）。
- 15ms 树退出等待：`sleepTick()` 返回 `sleepMs(15)`，注释说明计时器必须保持 ref'd，否则父进程可能在声称静默后先退出（`packages/subprocess/subprocess-local/src/spawn.ts:82-90`）。
- 50ms scope 启动轮询：`SCOPE_INITIAL_POLL_INTERVAL_MS = 50`（`packages/subprocess/subprocess-local/src/linux-scope.ts:56`），使用处 `:522`。
- 全表只读一次的设计与其理由：`packages/subprocess/subprocess-local/src/process-inspector.ts:20-33`。
- 一次性取数的定性：`packages/telemetry/host-environment/src/environment.ts:58-63`。
- timer 的归属有现成设施：cordis 的 `ctx.setInterval` / `ctx.setTimeout` 挂在 fiber 上，随 fiber 释放（`vendor/timer/src/index.ts:4,15,24`）——即"谁拥有采样循环"在 DSH 里不是未解问题。

---

## 4. 归属做不到时，看板应该显示什么

### 结论

**"不可归属"是诚实答案，而且在默认配置下是唯一答案。** 但这不等于看板没有可用数字：DSH 已经有三种**按子代天然可分**的量，只是它们都不是 OS 资源。

能按子代分开的：

1. **墙钟**：每个子代的 `subagentTiming`（累计 `settledMs` + 当前开着那一轮的 `active.since` / `through`）。
2. **轮次/步骤/模型与工具墙钟、decode token**：`sessionStats`（`turns` / `steps` / `llmMs` / `toolMs` / `decodeTokens`）。每个子代有自己的 Session，所以这些量按 Session 分即按子代分。
3. **状态与树路径**：`running` / `inactive`，名字是相对根的路径（如 `reviewer/checker`）。

能按子代分开的 OS 数字：**一个都没有**。DSH 自己的性能测量口径是"整进程"——`process.cpuUsage()` 与 `process.resourceUsage().maxRSS`，即"当前 Node 进程"，不是进程树，更不是某个子代。仓库里也没有任何现成的进程树采样器（`scripts/` 与 `benchmarks/` 都搜不到 RSS 采样实现）。

所以如果看板要显示"CPU 占用"，在没有进程树的前提下它只能是**宿主机**（`os.cpus()` 差分）或 **Host 进程**（`process.cpuUsage()`）的数字。这两者必须显式标注口径，否则就是把整机/整进程读数谎称成某个子智能体的。这是本票最容易被写错的地方：**"能测到"和"能归属"是两件事**，而票面把两者连成了一句话。

DSH 已经把这条限制写进架构决定，可以直接引用为规格依据：

- "Event-loop utilization counts active wall time in one worker, **not CPU consumed by Node and its descendants**. The process provider uses a host-owned elapsed deadline and does not make that stronger claim."（`.agents/notes/implemented/architecture/2026-09-11-sandboxed-node-ptc-runtime.md:45`）
- 同一 Note 的开放问题里就列着"which process-tree CPU/RSS limits can be enforced consistently"（`:58`）。
- "this change does not claim process-tree CPU/RSS accounting or universal descendant termination."（`.agents/notes/implemented/architecture/2026-09-13-workflow-ptc-sandbox-reuse.md:41`）

### 依据

- `subagentTiming`：`settledMs`、`active.since` / `active.through`、`lastTurnCompleted`、`lastTurnEndedAt`（`packages/subagent/subagent/src/projection-types.ts:45-66`），以 `SessionProjectionMap.subagentTiming` 注册（`:97-113`）。
- `sessionStats`：`turns` / `steps` / `llmMs` / `toolMs` / `ttftMs` / `decodeMs` / `decodeTokens`（`packages/session/session-stats/src/types.ts:24-41`）。
- 子代状态：`running` / `inactive` 由 `agents.get(id)?.status` 得出（`packages/subagent/tool-subagent-control/src/list-agents.ts:12-24`），名字取树路径 `entry.path ?? entry.id`（`:27-37`）。
- 整进程口径：`process.cpuUsage()` 与 `process.resourceUsage().maxRSS`（`benchmarks/agent-continuation/agent-continuation.worker.ts:106-125`）；benchmarks 汇总明确写"whole-process peak RSS"（`benchmarks/AGENTS.md:11`）。
- 观察者成本污染被测区间（可类推到采样器）：`.agents/notes/implemented/testing/2026-09-06-frontend-performance-budgets.md:19`。

---

## 5. "磁盘占用"到底指什么

### 结论

三个口径互不替代，且**没有一个能用"每个子智能体几 MB"回答**。

| 口径 | 能不能量 | 能不能按子代分 |
| --- | --- | --- |
| 工作区增长 | 能，但记的是**行数**不是字节，且**只记顶层会话** | **不能**——子智能体会话被显式跳过 |
| 临时文件 | 能（OS tmpdir 下的子目录） | **不能**——按宿主进程分，不按子代分 |
| `$DSH_HOME` | 能（路径可解析、目录有明确分类） | **只有 `dsh-sdk` 能**（它有自己的隔离 home）；其余 provider 的持久状态根本不在 DSH 家目录里 |

### 依据

**(a) 工作区增长：DSH 有逐轮记录，但显式排除子智能体，且量纲是行数。**

- `eligible()` 对子代会话直接返回 `undefined`：`origin === 'subagent' || (delegationDepth ?? 0) > 0 ? undefined : cwd`（`packages/deliverables/workspace-changes/src/index.ts:60-64`）。这是**有意**的：子代与父共用 cwd，按会话切分会重复计数。
- 记录内容只有 `added` / `deleted` 行数与 `binary` / `oversized` 标记，没有字节数（`packages/deliverables/workspace-changes/src/types.ts:5-22`）；summary 同样只有行数合计（`:25-40`）。
- 结论：**"某个子代让工作区长了几 MB"今天测不到**，且缺口不在采样，而在"按会话归属工作区变更"这件事被上游判定为无意义。

**(b) 临时文件：在 OS tmpdir，按宿主进程分。**

- subprocess 的输出 spill 目录是 `mkdtempSync(join(tmpdir(), 'dsh-subprocess-'))`（`packages/subprocess/subprocess-local/src/output.ts:43`），文件名带 `process.pid`（`:204-207`）。
- 也就是说：同一 Host 进程里所有子代共用一个 spill 目录；它能按**进程**分，不能按**子代**分。且它不在 `$DSH_HOME` 下。

**(c) `$DSH_HOME`：路径可解析、目录有分类——但只有 `dsh-sdk` 子代有自己的。**

- 解析优先级：显式 path > `$DSH_HOME` > `~/.dsh`（`packages/util/home-paths/src/index.ts:124-137`）；空/纯空白的 `$DSH_HOME` 视为未设置（`:127-131`）。
- 家目录分五类 `config` / `data` / `state` / `cache` / `backup`，另有历史顶层项 `sessions/`、`profiles/`、`.credentials.yaml` 保留原位置（`:176-214`）。分类说明见 `:183-192`。
- **`dsh-sdk` 子代是一个隔离的 Harness**：`Config.dshHome` 的契约是 "Absolute isolated Harness home for every nested child process"，且必填（`packages/subagent/subagent-dsh-sdk/src/index.ts:43-44,75`）；`SdkRunSpec.dshHome` 同义（`packages/subagent/subagent-dsh-sdk/src/run.ts:37-38`）；它真的作为 `DSH_HOME` 环境变量传给子进程（`packages/sdk/client/src/launch.ts:140-148`）。
  ⇒ 这是唯一"按子代分得开"的磁盘口径。代价：只覆盖 `dsh-sdk` 一路，而且它量的是"这个嵌套 Harness 自己的家目录"，**不含它写进工作区的字节**。
- 其余子进程型 provider（`acp` / `codex` / `claude-code`）的持久状态存在**第三方自己的目录**（各 CLI 的家目录之类）。DSH 既不知道路径，也没有理由去量；它们的"磁盘占用"和 DSH 的 `$DSH_HOME` 口径没有交集。

---

## 附：本票推翻的三种想当然

1. **"子进程型 provider 可以按进程树归属"** —— 架构上成立，但 DSH 不发布 PID，也不发布 Job 句柄（第 2 节）。这是缺口，不是"已经有了"。
2. **"同进程子代可以按 agent 分开算 CPU"** —— V8 / Node 没有这个能力；事件循环计量的是活跃墙钟，不是 CPU，也不是某个子代的 CPU（`2026-09-11-sandboxed-node-ptc-runtime.md:45`）。
3. **"磁盘占用 = `$DSH_HOME` 大小"** —— 只对 `dsh-sdk` 成立；对 `spawn`/`fork` 它量的是父进程的家目录，与子代产物无关。
