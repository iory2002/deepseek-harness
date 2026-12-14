# 04 — 资源采样的可行边界

Type: research
Status: resolved

## Question

把"一个子智能体的 CPU / 内存 / 磁盘占用"采出来，**在 DSH 里到底能做到什么程度**？

已知难点：同进程的 `spawn` / `fork` 子代**根本不是 OS 进程**，没有可归属的 CPU/内存；子进程型 provider（`dsh-sdk`、外部 CLI）与它们拉起的构建/测试进程才可按进程树归属。

需要回答：

- 七种 provider 各自的可归属性（`spawn` / `fork` / `dsh-sdk` / `acp` / `codex` / `claude-code`）。
- Windows 上不引第三方依赖时，取进程树、CPU、内存、磁盘的可信做法（`node:os`、系统自带的计数器、DSH 已有的 `packages/subprocess` 是否已暴露这些东西）。
- 采样周期与开销；采样本身会不会干扰被测对象。
- 归属做不到时，看板应该显示什么（"不可归属"是一个诚实的答案）。
- "磁盘占用"到底指什么：工作区增长、临时文件、还是 `$DSH_HOME`？三者测量口径完全不同。

## Answer

完整调研见 [notes/04-resource-attribution.md](../notes/04-resource-attribution.md)。

- **可归属性按 provider 分裂。** `spawn`/`fork` 是同进程、同事件循环的子 Agent，OS 层面没有可归属对象；`dsh-sdk` 是独立 Node 进程，但**不走 `ctx.subprocess`**（由 SDK client 自己 spawn）；`acp`/`codex`/`claude-code` 走 `ctx.subprocess`；`oar` 由 OAR 起 native 进程。仓库实有七个 provider（票面写"七"但只列了六个名字）。出厂默认只装 `spawn`+`fork`，所以**默认配置下可归属性为零**。
- **真正的缺口是句柄，不是采样手段。** `SubprocessHandle` 不含 pid；local 实现抓了 `child.pid` 只喂内部 owner；Windows 普通路径的 Job 句柄在 runner 进程里。全仓唯一对外发布 pid 的是 terminal。
- **Windows 不引第三方依赖时：** 进程树已有可信实现（Toolhelp32 + `GetProcessTimes` 创建时间栅栏），但只服务 terminal，接口只回 `{pid, started}`。CPU 的 FFI 已绑定却每次丢结果（`GetProcessTimes` 的 kernel/user）；Job 记账只 decode `ActiveProcesses`；内存一个都没绑定；磁盘没有进程级"占用"口径；`node:os` 只有主机级数字。
- **采样周期与开销：** 现有 10ms（Windows Job 轮询）/ 15ms / 50ms 都是单目标查询，成本已付过。新增开销分三类：全表枚举 O(本机进程数)、起进程取数（PowerShell/CIM）、同步 FFI 落在 Host 事件循环上。默认配置下采样器与被测子代**同进程同事件循环**，互相污染且无法隔离。
- **看板：** "不可归属"是诚实且唯一的答案。按子代可分的替代量是墙钟（`subagentTiming`）、轮次/步骤/模型与工具墙钟 + decode token（`sessionStats`）、状态与树路径。OS 数字只能是宿主机或 Host 进程口径，必须显式标注。DSH 已把这条限制写进架构决定。
- **磁盘三口径互不替代：** 工作区增长有逐轮记录但**显式跳过子智能体会话**，且量的是行数不是字节；临时文件在 OS tmpdir、按宿主进程分；`$DSH_HOME` 只有 `dsh-sdk` 子代有自己的隔离 home，且不含它写进工作区的字节。
- **最容易写错的一点：** "能测到"不等于"能归属"。票面把两者连成一句"把子智能体的 CPU / 内存 / 磁盘占用采出来"，规格里必须拆开写口径，否则就是把整机/整进程读数谎称成某个子代的。
