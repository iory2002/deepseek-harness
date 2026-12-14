/**
 * Browser half of the Agent Workbench bundle.
 *
 * The page registers into the root-scoped keyed `main` slot and the
 * `sidebar.panellist` entry with the same id. It reads the work item
 * projection, the per-root `agentTeam` and subagent projections, and Host
 * readings from `/api/agent-workbench/state`. The five synthetic Jira tickets
 * appear only while the real work item index has no items and are clearly
 * labeled as a demo.
 */

window.__ModuleLoader__.load({
  id: '@local/agent-workbench',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useRef, useState } = React;

    const NS = 'agent-workbench';
    const PANEL_ID = 'workbench';
    const ROUTE = 'api/agent-workbench/state';

    const ZH = {
      panel: '工作台',
      title: '工作台',
      team: '团队',
      noTeam: '尚无会话',
      demoChip: '演示数据',
      demoBanner: '正在显示演示数据：本地 5 张假 Jira 工单，未写入会话索引。主脑收单后会自动切换到真实索引。',
      demoHiddenBanner: '演示数据已隐藏。可以随时重新显示。',
      demoHide: '隐藏演示',
      demoShow: '显示演示',
      heartbeatIdle: '心跳待机 · 每 {minutes} 分钟',
      heartbeatActive: '心跳 · 每 {minutes} 分钟',
      heartbeatLast: '上次 {time}',
      heartbeatNever: '尚未投递',
      heartbeatUnavailable: '心跳服务不可用',
      thinking: '主脑正在想',
      plan: '计划',
      planMode: '计划模式',
      context: '上下文占用（约）',
      contextPercent: '{percent}%',
      contextUnknown: '—',
      lanesBacklog: '待开工',
      lanesRunning: '进行中',
      lanesAwaiting: '待审',
      lanesClosed: '已完成·失败',
      laneEmpty: '暂无',
      tasks: '执行单',
      noOwner: '未派',
      taskPending: '待派',
      taskQueued: '排队中',
      taskBlocked: '等依赖',
      taskRunning: '在跑',
      taskStuck: '疑似卡住',
      taskCompleted: '完成',
      taskFailed: '失败',
      taskDeleted: '已删除',
      mismatchRunning: '工作项说在跑，名下没有在跑的单',
      mismatchTask: '执行单在跑，工作项未标进行中',
      flagStuck: '子智能体可能卡住',
      flagFailed: '失败',
      source: '来源',
      status: '状态',
      priority: '优先级',
      snapshot: '快照',
      captured: '收下',
      note: '收下原因',
      revision: '版本',
      tasksEmpty: '还没有执行单',
      close: '关闭',
      drawerAria: '工作项详情',
      agents: '子智能体',
      agentsDemo: '演示子智能体（假数据）',
      agentsEmpty: '暂无子智能体',
      host: '整机 · 宿主口径',
      hostUnavailable: '整机读数不可用',
      hostValues: 'CPU {cpu} · 内存 {memory} · 磁盘 {disk}',
      hostValueUnknown: '—',
      loading: '正在读取工作台…',
      loadFailed: '宿主数据读取失败：{message}',
      fakeJiraFailed: '假 Jira 数据读取失败：{message}',
      indexFailed: '工作项索引失败：{message}',
      indexFailedUnknown: '工作项索引失败；任务板仍可显示',
      emptyGuide: '去主会话说「把 Jira 里我的 P1 收进来」',
      openSource: '打开来源',
      justNow: '刚刚',
      minutesAgo: '{count} 分钟前',
      hoursAgo: '{count} 小时前',
      daysAgo: '{count} 天前',
      snapshotAt: '快照于 {time}',
      capturedAt: '收下于 {time}',
      lastActive: '最后活动',
      blockedBy: '依赖',
      roleDesign: '设计',
      roleCode: '代码',
      roleDocs: '文档',
      roleReview: '审查',
      roleSubagent: '子智能体',
      statusCaptured: '已收下',
      statusSplit: '已拆单',
      statusRunning: '进行中',
      statusAwaiting: '待审',
      statusDone: '已完成',
      statusFailed: '已失败',
      statusHeld: '已搁置',
      agentRunning: '在跑',
      agentStuck: '疑似卡住',
      agentInactive: '不活跃',
      agentCompleted: '已结束',
      agentFailed: '失败',
      durationSeconds: '{seconds} 秒',
      durationMinutes: '{minutes} 分 {seconds} 秒',
      durationHours: '{hours} 小时 {minutes} 分',
      durationDays: '{days} 天 {hours} 小时',
      turns: '{count} 轮',
      tokens: '{value} token',
    };

    const EN = {
      panel: 'Workbench',
      title: 'Workbench',
      team: 'Team',
      noTeam: 'No session yet',
      demoChip: 'Demo data',
      demoBanner: 'Showing demo data: five local fake Jira tickets that are not in the session index. Accept work with the lead and the board switches to the real index.',
      demoHiddenBanner: 'Demo data is hidden. You can show it again at any time.',
      demoHide: 'Hide demo',
      demoShow: 'Show demo',
      heartbeatIdle: 'Heartbeat idle · every {minutes} min',
      heartbeatActive: 'Heartbeat · every {minutes} min',
      heartbeatLast: 'Last {time}',
      heartbeatNever: 'Not delivered yet',
      heartbeatUnavailable: 'Heartbeat service unavailable',
      thinking: 'Lead is thinking',
      plan: 'Plan',
      planMode: 'Plan mode',
      context: 'Context used (est.)',
      contextPercent: '{percent}%',
      contextUnknown: '—',
      lanesBacklog: 'Backlog',
      lanesRunning: 'In progress',
      lanesAwaiting: 'Awaiting review',
      lanesClosed: 'Done · failed',
      laneEmpty: 'None',
      tasks: 'Tasks',
      noOwner: 'Unassigned',
      taskPending: 'Ready',
      taskQueued: 'Queued',
      taskBlocked: 'Blocked',
      taskRunning: 'Running',
      taskStuck: 'Possibly stuck',
      taskCompleted: 'Done',
      taskFailed: 'Failed',
      taskDeleted: 'Deleted',
      mismatchRunning: 'Item says running, but no task is running',
      mismatchTask: 'A task is running, but the item is not marked running',
      flagStuck: 'Agent possibly stuck',
      flagFailed: 'Failed',
      source: 'Source',
      status: 'Status',
      priority: 'Priority',
      snapshot: 'Snapshot',
      captured: 'Captured',
      note: 'Why it was captured',
      revision: 'Revision',
      tasksEmpty: 'No execution tasks yet',
      close: 'Close',
      drawerAria: 'Work item details',
      agents: 'Subagents',
      agentsDemo: 'Demo subagents (fake data)',
      agentsEmpty: 'No subagents',
      host: 'Host machine',
      hostUnavailable: 'Host readings unavailable',
      hostValues: 'CPU {cpu} · Memory {memory} · Disk {disk}',
      hostValueUnknown: '—',
      loading: 'Loading the workbench…',
      loadFailed: 'Could not read host data: {message}',
      fakeJiraFailed: 'Could not read fake Jira data: {message}',
      indexFailed: 'Work-item index failed: {message}',
      indexFailedUnknown: 'Work-item index failed; the task board is still available',
      emptyGuide: 'Ask the lead session, “Pull my P1 Jira tickets.”',
      openSource: 'Open source',
      justNow: 'just now',
      minutesAgo: '{count}m ago',
      hoursAgo: '{count}h ago',
      daysAgo: '{count}d ago',
      snapshotAt: 'Snapshotted {time}',
      capturedAt: 'Captured {time}',
      lastActive: 'Last active',
      blockedBy: 'Blocked by',
      roleDesign: 'Design',
      roleCode: 'Code',
      roleDocs: 'Docs',
      roleReview: 'Review',
      roleSubagent: 'Subagent',
      statusCaptured: 'Captured',
      statusSplit: 'Split',
      statusRunning: 'Running',
      statusAwaiting: 'Awaiting',
      statusDone: 'Done',
      statusFailed: 'Failed',
      statusHeld: 'Held',
      agentRunning: 'Running',
      agentStuck: 'Possibly stuck',
      agentInactive: 'Inactive',
      agentCompleted: 'Ended',
      agentFailed: 'Failed',
      durationSeconds: '{seconds}s',
      durationMinutes: '{minutes}m {seconds}s',
      durationHours: '{hours}h {minutes}m',
      durationDays: '{days}d {hours}h',
      turns: '{count} turns',
      tokens: '{value} token',
    };

    const DICTS = {
      zh: ZH,
      en: EN,
      ja: EN,
      es: EN,
      fr: EN,
      de: EN,
      ru: EN,
      pt: EN,
    };

    const CSS = `
.aw-page {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
  font-size: 13px;
  line-height: 1.5;
}
.aw-top {
  flex: none;
  padding: calc(18px + var(--dsh-frame-top-clearance, 0px)) clamp(20px, 3vw, 32px) 12px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
}
.aw-title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.aw-title {
  min-width: 0;
}
.aw-title h1 {
  margin: 0;
  font-size: 20px;
  line-height: 28px;
  font-weight: 500;
}
.aw-team {
  margin: 2px 0 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
  overflow-wrap: anywhere;
}
.aw-meta {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.aw-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  box-sizing: border-box;
  min-height: 24px;
  max-width: min(52ch, 100%);
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.aw-chip[data-tone="warn"] {
  border-color: var(--dsw-alias-state-warn-primary);
  color: var(--dsw-alias-state-warn-primary);
}
.aw-chip[data-tone="run"] {
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-brand-primary);
}
.aw-chip[data-tone="demo"] {
  border-style: dashed;
  color: var(--dsw-alias-label-tertiary);
}
.aw-chip-dot {
  display: inline-block;
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.aw-page[data-thinking="true"] .aw-chip-dot {
  animation: aw-pulse 1.4s ease-in-out infinite;
}
@keyframes aw-pulse {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 1; }
}
.aw-workspace {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}
.aw-board-scroll {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  scrollbar-gutter: stable;
  padding: 14px clamp(16px, 2.4vw, 24px) 20px;
  container-type: inline-size;
}
.aw-banner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  box-sizing: border-box;
  margin-bottom: 10px;
  padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}
.aw-banner[data-kind="demo"] {
  border-color: var(--dsw-alias-state-warn-primary);
}
.aw-banner[data-kind="error"] {
  border-color: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-state-error-primary);
}
.aw-banner-text {
  flex: 1;
  min-width: 180px;
}
.aw-link-button {
  flex: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-brand-primary);
  font: inherit;
  cursor: pointer;
}
.aw-lanes {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  align-items: start;
}
@container (max-width: 1020px) {
  .aw-lanes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container (max-width: 600px) {
  .aw-lanes { grid-template-columns: minmax(0, 1fr); }
}
.aw-lane {
  min-width: 0;
  min-height: 130px;
  padding: 8px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-2);
}
.aw-lane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 4px 9px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 18px;
  font-weight: 500;
}
.aw-lane-count {
  min-width: 20px;
  padding: 0 6px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  text-align: center;
}
.aw-lane-empty {
  padding: 2px 4px 4px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
}
.aw-card {
  display: block;
  box-sizing: border-box;
  width: 100%;
  margin: 0 0 8px;
  padding: 9px 10px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.aw-card:last-child { margin-bottom: 0; }
@media (hover: hover) {
  .aw-card:hover { border-color: var(--dsw-alias-border-l2); }
}
.aw-card[aria-current="true"] {
  border-color: var(--dsw-alias-brand-primary);
  box-shadow: 0 0 0 1px var(--dsw-alias-brand-primary);
}
.aw-card-title {
  display: flex;
  align-items: flex-start;
  gap: 6px;
}
.aw-pri {
  flex: none;
  padding: 0 5px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 4px;
  color: var(--dsw-alias-label-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px;
  line-height: 18px;
}
.aw-pri[data-priority="P0"] {
  border-color: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-state-error-primary);
}
.aw-pri[data-priority="P1"] {
  border-color: var(--dsw-alias-state-warn-primary);
  color: var(--dsw-alias-state-warn-primary);
}
.aw-card-title-text {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  line-height: 1.45;
  font-weight: 500;
  overflow-wrap: anywhere;
}
.aw-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 8px;
  margin-top: 6px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 18px;
}
.aw-src {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
.aw-flags {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 5px;
  margin-top: 6px;
}
.aw-flag {
  display: inline-flex;
  align-items: center;
  min-height: 20px;
  padding: 0 6px;
  border: 0.5px solid currentColor;
  border-radius: 4px;
  font-size: 10px;
  line-height: 18px;
}
.aw-flag[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary); }
.aw-flag[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
.aw-task-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 5px;
  margin-top: 7px;
}
.aw-task-chip {
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  max-width: 100%;
  min-height: 21px;
  padding: 0 6px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 19px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.aw-task-chip[data-tone="run"] {
  border-color: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-brand-primary);
}
.aw-task-chip[data-tone="warn"] {
  border-color: var(--dsw-alias-state-warn-primary);
  color: var(--dsw-alias-state-warn-primary);
}
.aw-task-chip[data-tone="ok"] {
  border-color: var(--dsw-alias-state-success-primary);
  color: var(--dsw-alias-state-success-primary);
}
.aw-task-chip[data-tone="error"] {
  border-color: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-state-error-primary);
}
.aw-drawer {
  display: flex;
  flex: none;
  flex-direction: column;
  box-sizing: border-box;
  width: 360px;
  min-width: 0;
  min-height: 0;
  border-left: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.aw-drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 16px 16px 12px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
}
.aw-drawer-head h2 {
  min-width: 0;
  margin: 0;
  font-size: 14px;
  line-height: 22px;
  font-weight: 500;
  overflow-wrap: anywhere;
}
.aw-close {
  flex: none;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 18px;
  line-height: 1;
  cursor: pointer;
}
.aw-drawer-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 14px 16px 20px;
}
.aw-drawer-tags {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}
.aw-dl {
  display: grid;
  gap: 8px;
  margin: 0;
}
.aw-field {
  display: grid;
  grid-template-columns: 78px minmax(0, 1fr);
  gap: 10px;
  align-items: baseline;
}
.aw-field dt {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
}
.aw-field dd {
  min-width: 0;
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  overflow-wrap: anywhere;
}
.aw-link {
  color: var(--dsw-alias-brand-primary);
  text-decoration: none;
  overflow-wrap: anywhere;
}
.aw-link:hover { text-decoration: underline; }
.aw-section-title {
  margin: 18px 0 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  font-weight: 500;
}
.aw-task {
  padding: 9px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
}
.aw-task:first-of-type { border-top: 0; }
.aw-task-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.aw-task-role {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
}
.aw-task-status {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
}
.aw-task-status[data-tone="run"] { color: var(--dsw-alias-brand-primary); }
.aw-task-status[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary); }
.aw-task-status[data-tone="ok"] { color: var(--dsw-alias-state-success-primary); }
.aw-task-status[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
.aw-task-subject {
  margin-top: 3px;
  font-size: 13px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.aw-task-desc {
  margin: 5px 0 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.aw-task-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 3px 8px;
  margin-top: 5px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 18px;
}
.aw-empty {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
}
.aw-empty-guide {
  max-width: 520px;
  margin: 4px 0 14px;
  padding: 18px;
  border: 0.5px dashed var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg);
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-layer-1);
  text-align: center;
}
.aw-empty-guide p { margin: 0; }
.aw-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 160px;
  color: var(--dsw-alias-label-tertiary);
}
.aw-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--dsw-alias-border-l2);
  border-top-color: var(--dsw-alias-brand-primary);
  border-radius: 50%;
  animation: aw-spin 0.9s linear infinite;
}
@keyframes aw-spin { to { transform: rotate(360deg); } }
.aw-bottom {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 8px clamp(20px, 3vw, 32px);
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
}
.aw-bottom-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.aw-bottom-label {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
}
.aw-agent {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  box-sizing: border-box;
  min-height: 24px;
  max-width: 100%;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 18px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.aw-dot {
  display: inline-block;
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-state-idle-primary);
}
.aw-agent[data-state="running"] .aw-dot { background: var(--dsw-alias-brand-primary); }
.aw-agent[data-state="stuck"] .aw-dot { background: var(--dsw-alias-state-warn-primary); }
.aw-agent[data-state="completed"] .aw-dot { background: var(--dsw-alias-state-success-primary); }
.aw-agent[data-state="failed"] .aw-dot { background: var(--dsw-alias-state-error-primary); }
.aw-agent-name { color: var(--dsw-alias-label-primary); }
.aw-agent-role { color: var(--dsw-alias-label-tertiary); }
.aw-agent-signals { color: var(--dsw-alias-label-tertiary); }
.aw-host {
  margin-left: auto;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 18px;
  overflow-wrap: anywhere;
}
.aw-scrim {
  display: none;
  position: fixed;
  inset: 0;
  z-index: 39;
  padding: 0;
  border: 0;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 28%, transparent);
}
.aw-page :focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
@media (max-width: 900px) {
  .aw-page[data-drawer="true"] .aw-scrim { display: block; }
  .aw-drawer {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 40;
    width: min(380px, 100vw);
    box-shadow: var(--dsw-elevation-prominent);
  }
  .aw-host { margin-left: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .aw-spinner { animation: none; }
  .aw-page[data-thinking="true"] .aw-chip-dot { animation: none; }
}
`;

    const ROLE_PRESETS = {
      'wb-design': 'roleDesign',
      'wb-code': 'roleCode',
      'wb-docs': 'roleDocs',
      'wb-review': 'roleReview',
    };
    const ROLE_NAMES = {
      '设计': 'roleDesign',
      '代码': 'roleCode',
      '文档': 'roleDocs',
      '审查': 'roleReview',
      'Design': 'roleDesign',
      'Code': 'roleCode',
      'Docs': 'roleDocs',
      'Review': 'roleReview',
    };
    const ITEM_STATUS_KEYS = {
      captured: 'statusCaptured',
      split: 'statusSplit',
      running: 'statusRunning',
      awaiting: 'statusAwaiting',
      done: 'statusDone',
      failed: 'statusFailed',
      held: 'statusHeld',
    };
    const AGENT_STATUS_KEYS = {
      running: 'agentRunning',
      stuck: 'agentStuck',
      inactive: 'agentInactive',
      completed: 'agentCompleted',
      failed: 'agentFailed',
    };
    const LANES = [
      { id: 'backlog', label: 'lanesBacklog', statuses: ['captured', 'split'] },
      { id: 'running', label: 'lanesRunning', statuses: ['running'] },
      { id: 'awaiting', label: 'lanesAwaiting', statuses: ['awaiting'] },
      { id: 'closed', label: 'lanesClosed', statuses: ['done', 'failed', 'held'] },
    ];

    /**
     * Read a message from a thrown or Remote error.
     * @param {unknown} error - error value.
     * @param {string} fallback - value when no message is available.
     * @returns {string} a displayable message.
     */
    function messageOf(error, fallback) {
      if (typeof error === 'string' && error.length > 0) return error;
      if (error && typeof error === 'object' && typeof error.message === 'string' && error.message.length > 0) {
        return error.message;
      }
      return fallback;
    }

    /**
     * Read a projection value from either the list summary or the full store.
     * @param {object} state - Session list state from `useSessions`.
     * @param {string | undefined} rootId - anchored root Session id.
     * @returns {{values: object, error: unknown, state: string | undefined}} merged projections.
     */
    function readProjection(state, rootId) {
      const row = rootId ? state.byId?.[rootId] : undefined;
      const full = rootId ? state.projectionsBySession?.[rootId] : undefined;
      return {
        values: {
          ...(row?.projectionValues ?? {}),
          ...(full?.values ?? {}),
        },
        error: full?.error ?? null,
        state: full?.state,
      };
    }

    /**
     * Resolve the anchor Session and its Team root.
     * @param {object} state - Session list state.
     * @returns {object | undefined} the root Session summary.
     */
    function selectAnchor(state) {
      const rows = (state.ids ?? []).map(id => state.byId?.[id]).filter(Boolean);
      const current = rows
        .filter(row => (row.retainedBy?.mainView ?? 0) > 0)
        .sort((left, right) => right.updatedAt - left.updatedAt)[0];
      const roots = rows
        .filter(row => row.origin !== 'subagent' && row.parentId === undefined)
        .sort((left, right) => right.updatedAt - left.updatedAt);
      let row = current ?? roots[0];
      if (row === undefined) return undefined;
      const seen = new Set();
      while (row?.parentId && state.byId?.[row.parentId] && !seen.has(row.id)) {
        seen.add(row.id);
        row = state.byId[row.parentId];
      }
      return row?.origin === 'subagent' ? undefined : row;
    }

    /**
     * Map a preset id to a localized role key.
     * @param {unknown} preset - preset id.
     * @returns {string} dictionary key, or an empty string.
     */
    function roleKeyOfPreset(preset) {
      return typeof preset === 'string' ? ROLE_PRESETS[preset] ?? '' : '';
    }

    /**
     * Map a display role name to a localized role key.
     * @param {unknown} role - role name.
     * @returns {string} dictionary key, or an empty string.
     */
    function roleKeyOfName(role) {
      return typeof role === 'string' ? ROLE_NAMES[role] ?? '' : '';
    }

    /**
     * Sum the four disjoint token buckets.
     * @param {object | undefined} usage - tokenUsage projection.
     * @returns {number | undefined} total tokens.
     */
    function tokenTotal(usage) {
      if (!usage) return undefined;
      const values = [
        usage.uncachedInputTokens,
        usage.outputTokens,
        usage.cacheReadTokens,
        usage.cacheWriteTokens,
      ];
      if (!values.every(value => typeof value === 'number')) return undefined;
      return values.reduce((sum, value) => sum + value, 0);
    }

    /**
     * Format a relative time.
     * @param {string | number | null | undefined} timestamp - ISO time or epoch ms.
     * @param {number} now - current epoch ms.
     * @param {Function} t - locale translator.
     * @returns {string} localized relative time.
     */
    function relativeTime(timestamp, now, t) {
      if (timestamp === null || timestamp === undefined) return '';
      const value = typeof timestamp === 'number' ? timestamp : Date.parse(timestamp);
      if (!Number.isFinite(value)) return '';
      const minutes = Math.floor(Math.max(0, now - value) / 60_000);
      if (minutes < 1) return t('justNow');
      if (minutes < 60) return t('minutesAgo', { count: minutes });
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return t('hoursAgo', { count: hours });
      return t('daysAgo', { count: Math.floor(hours / 24) });
    }

    /**
     * Format a duration in milliseconds.
     * @param {number} ms - duration.
     * @param {Function} t - locale translator.
     * @returns {string} localized duration.
     */
    function formatDuration(ms, t) {
      const seconds = Math.max(0, Math.floor(ms / 1000));
      if (seconds < 60) return t('durationSeconds', { seconds });
      const minutes = Math.floor(seconds / 60);
      if (minutes < 60) return t('durationMinutes', { minutes, seconds: seconds % 60 });
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return t('durationHours', { hours, minutes: minutes % 60 });
      const days = Math.floor(hours / 24);
      return t('durationDays', { days, hours: hours % 24 });
    }

    /**
     * Format a token count compactly.
     * @param {number} value - token count.
     * @returns {string} compact value.
     */
    function formatTokens(value) {
      const compact = (number, suffix) => {
        const scaled = number >= 100 ? Math.round(number) : Math.round(number * 10) / 10;
        return `${scaled}${suffix}`;
      };
      if (!Number.isFinite(value)) return '';
      if (value < 1_000) return String(Math.round(value));
      if (value < 1_000_000) return compact(value / 1_000, 'k');
      return compact(value / 1_000_000, 'M');
    }

    /**
     * Format a byte count.
     * @param {number | null | undefined} value - byte count.
     * @param {Function} t - locale translator.
     * @returns {string} human-readable bytes.
     */
    function formatBytes(value, t) {
      if (typeof value !== 'number' || !Number.isFinite(value)) return t('hostValueUnknown');
      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      let number = Math.max(0, value);
      let index = 0;
      while (number >= 1024 && index < units.length - 1) {
        number /= 1024;
        index += 1;
      }
      const scaled = index === 0 || number >= 10
        ? String(Math.round(number))
        : String(Math.round(number * 10) / 10);
      return `${scaled} ${units[index]}`;
    }

    /**
     * Build the real subagent list from the root Session and its catalog.
     * @param {object} state - Session list state.
     * @param {object} values - merged root projections.
     * @param {string | undefined} rootId - root Session id.
     * @param {number} now - current epoch ms.
     * @param {number} stuckThresholdMs - inactivity threshold.
     * @returns {object[]} agent rows.
     */
    function buildRealAgents(state, values, rootId, now, stuckThresholdMs) {
      if (!rootId) return [];
      const catalog = Array.isArray(values.subagentCatalog) ? values.subagentCatalog : [];
      const entries = [];
      const seen = new Set();
      for (const entry of catalog) {
        if (entry?.mode === 'external' || typeof entry?.id !== 'string' || seen.has(entry.id)) continue;
        seen.add(entry.id);
        entries.push(entry);
      }
      for (const id of state.ids ?? []) {
        const row = state.byId?.[id];
        if (row?.origin === 'subagent' && row.parentId === rootId && !seen.has(id)) {
          seen.add(id);
          entries.push({ id, mode: 'unknown', name: row.displayTitle });
        }
      }
      return entries.map((entry) => {
        const row = state.byId?.[entry.id];
        const summary = row?.projectionValues ?? {};
        const full = state.projectionsBySession?.[entry.id]?.values ?? {};
        const props = { ...summary, ...full };
        const timing = props.subagentTiming;
        const active = timing?.active;
        const running = row?.running === true;
        const lastActiveAt = active?.through ?? timing?.lastTurnEndedAt ?? row?.updatedAt ?? null;
        const stuck = running && active !== undefined && now - active.through > stuckThresholdMs;
        const status = running
          ? (stuck ? 'stuck' : 'running')
          : (timing?.lastTurnCompleted === true ? 'completed' : 'inactive');
        const wallMs = timing === undefined
          ? undefined
          : timing.settledMs + (active ? Math.max(0, now - active.since) : 0);
        const stats = full.sessionStats;
        return {
          id: entry.id,
          name: entry.name ?? row?.title ?? entry.label ?? entry.id,
          roleKey: roleKeyOfPreset(props.agentPreset),
          preset: props.agentPreset ?? '',
          status,
          lastActiveAt,
          wallMs,
          turns: stats?.turns,
          tokens: tokenTotal(props.tokenUsage),
        };
      });
    }

    /**
     * Normalize the fixture's demo agents.
     * @param {object[]} agents - demo agent rows.
     * @param {number} now - current epoch ms.
     * @param {number} stuckThresholdMs - inactivity threshold.
     * @returns {object[]} normalized agent rows.
     */
    function buildDemoAgents(agents, now, stuckThresholdMs) {
      return agents.map((agent) => {
        const active = typeof agent.lastActiveAt === 'string' ? Date.parse(agent.lastActiveAt) : NaN;
        const stuck = agent.status === 'running'
          && Number.isFinite(active)
          && now - active > stuckThresholdMs;
        return {
          id: String(agent.id),
          name: String(agent.name ?? agent.id),
          roleKey: roleKeyOfName(agent.role),
          preset: typeof agent.preset === 'string' ? agent.preset : '',
          status: stuck ? 'stuck' : String(agent.status ?? 'inactive'),
          lastActiveAt: agent.lastActiveAt ?? null,
          wallMs: Number.isFinite(agent.settledMs) ? agent.settledMs : undefined,
          turns: Number.isFinite(agent.turns) ? agent.turns : undefined,
          tokens: Number.isFinite(agent.tokens) ? agent.tokens : undefined,
        };
      });
    }

    /**
     * Normalize the fixture's demo tasks and compute readiness.
     * @param {object[]} tasks - demo task rows.
     * @returns {object[]} normalized task rows.
     */
    function buildDemoTasks(tasks) {
      const byId = new Map(tasks.map(task => [task.id, task]));
      return tasks.map((task) => {
        const blockedBy = Array.isArray(task.blockedBy) ? task.blockedBy : [];
        const ready = task.status === 'pending'
          && blockedBy.every(id => byId.get(id)?.status === 'completed');
        return {
          ...task,
          blockedBy,
          ready,
          roleKey: roleKeyOfName(task.role),
        };
      });
    }

    /**
     * Index agents by Session id and by name for task owner resolution.
     * @param {object[]} agents - normalized agents.
     * @returns {{byId: Map<string, object>, byName: Map<string, object>}} indexes.
     */
    function indexAgents(agents) {
      const byId = new Map();
      const byName = new Map();
      for (const agent of agents) {
        byId.set(agent.id, agent);
        if (typeof agent.name === 'string') byName.set(agent.name, agent);
      }
      return { byId, byName };
    }

    /**
     * Describe one execution task against its owner.
     * @param {object} task - team task.
     * @param {{byId: Map<string, object>, byName: Map<string, object>}} agents - agent indexes.
     * @param {number} now - current epoch ms.
     * @param {number} stuckThresholdMs - inactivity threshold.
     * @returns {object} display facts.
     */
    function describeTask(task, agents, now, stuckThresholdMs) {
      const agent = task.ownerId !== undefined
        ? agents.byId.get(task.ownerId)
        : (task.ownerName !== undefined ? agents.byName.get(task.ownerName) : undefined);
      const owner = agent ?? (task.ownerName !== undefined ? agents.byName.get(task.ownerName) : undefined);
      const ownerName = task.ownerName ?? owner?.name ?? task.ownerId;
      const lastActiveAt = task.lastActiveAt ?? owner?.lastActiveAt ?? null;
      const activeValue = typeof lastActiveAt === 'string' ? Date.parse(lastActiveAt) : NaN;
      const stuck = task.status === 'in_progress'
        && (owner?.status === 'stuck'
          || (Number.isFinite(activeValue) && now - activeValue > stuckThresholdMs));
      let statusKey;
      if (task.status === 'completed') statusKey = 'taskCompleted';
      else if (task.status === 'in_progress') statusKey = stuck ? 'taskStuck' : 'taskRunning';
      else if (task.status === 'deleted') statusKey = 'taskDeleted';
      else if (task.status === 'failed') statusKey = 'taskFailed';
      else if (task.ready === false) statusKey = 'taskBlocked';
      else if (ownerName !== undefined) statusKey = 'taskQueued';
      else statusKey = 'taskPending';
      return {
        task,
        owner,
        ownerName,
        roleKey: task.roleKey ?? owner?.roleKey ?? '',
        statusKey,
        stuck,
        lastActiveAt,
      };
    }

    /**
     * Compute the warning and error flags for one work item.
     * @param {object} item - work item.
     * @param {object[]} taskViews - described tasks under the item.
     * @returns {{flags: {key: string, tone: string}[], failed: boolean, stuck: boolean}} flags.
     */
    function describeItemFlags(item, taskViews) {
      const running = taskViews.some(view => view.task.status === 'in_progress');
      const mismatchRunning = item.status === 'running' && !running;
      const mismatchTask = running && item.status !== 'running';
      const stuck = taskViews.some(view => view.stuck);
      const failed = item.status === 'failed' || taskViews.some(view => view.owner?.status === 'failed');
      const flags = [];
      if (mismatchRunning) flags.push({ key: 'mismatchRunning', tone: 'warn' });
      if (mismatchTask) flags.push({ key: 'mismatchTask', tone: 'warn' });
      if (stuck) flags.push({ key: 'flagStuck', tone: 'warn' });
      if (failed) flags.push({ key: 'flagFailed', tone: 'error' });
      return { flags, failed, stuck };
    }

    /**
     * Render the toolbar icon.
     * @param {{size: number, active: boolean}} props - sidebar icon props.
     * @returns {object} SVG element.
     */
    function WorkbenchIcon({ size }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': 'true',
      },
      h('rect', { x: 4, y: 5, width: 3, height: 9, rx: 1.5, fill: 'currentColor' }),
      h('rect', { x: 8.5, y: 5, width: 3, height: 14, rx: 1.5, fill: 'currentColor' }),
      h('rect', { x: 13, y: 5, width: 3, height: 7, rx: 1.5, fill: 'currentColor' }),
      h('rect', { x: 17.5, y: 5, width: 3, height: 11, rx: 1.5, fill: 'currentColor' }));
    }

    /**
     * Render the full-page workbench board.
     * @param {object} props - slot props from the root main panel.
     * @returns {object} React element.
     */
    function WorkbenchPage({ useSessions, t }) {
      const state = useSessions(snapshot => snapshot);
      const [now, setNow] = useState(() => Date.now());
      const [hostState, setHostState] = useState(null);
      const [hostError, setHostError] = useState(null);
      const [showDemo, setShowDemo] = useState(true);
      const [selectedId, setSelectedId] = useState(null);
      const closeRef = useRef(null);

      useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 30_000);
        return () => clearInterval(timer);
      }, []);

      useEffect(() => {
        let disposed = false;
        let timer = null;
        let controller = null;
        const load = async () => {
          controller = new AbortController();
          try {
            const response = await fetch(ROUTE, {
              signal: controller.signal,
              headers: { accept: 'application/json' },
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const body = await response.json();
            if (!disposed) {
              setHostState(body);
              setHostError(null);
            }
          } catch (error) {
            if (disposed || controller.signal.aborted) return;
            setHostError(messageOf(error, 'request failed'));
          }
        };
        void load().finally(() => {
          if (!disposed) timer = setInterval(load, 30_000);
        });
        return () => {
          disposed = true;
          if (timer !== null) clearInterval(timer);
          controller?.abort();
        };
      }, []);

      useEffect(() => {
        if (selectedId === null) return undefined;
        closeRef.current?.focus();
        const onKeyDown = (event) => {
          if (event.key === 'Escape') setSelectedId(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [selectedId]);

      const root = selectAnchor(state);
      const rootId = root?.id;
      const projections = readProjection(state, rootId);
      const values = projections.values;
      const workbench = values.agentWorkbench;
      const realItems = Array.isArray(workbench?.items) ? workbench.items : [];
      const realTasks = Array.isArray(values.agentTeam?.tasks) ? values.agentTeam.tasks : [];
      const projectionError = projections.error ?? (projections.state === 'error' ? {} : null);
      const demoAvailable = Array.isArray(hostState?.demo?.workItems)
        && Array.isArray(hostState?.demo?.tasks)
        && Array.isArray(hostState?.demo?.agents);
      const showingDemo = showDemo && realItems.length === 0 && demoAvailable && projectionError === null;
      const items = showingDemo ? hostState.demo.workItems : realItems;
      const tasks = showingDemo ? buildDemoTasks(hostState.demo.tasks) : realTasks;
      const config = hostState?.config ?? {};
      const stuckThresholdMs = (Number.isFinite(config.stuckThresholdSeconds)
        ? config.stuckThresholdSeconds
        : 900) * 1000;
      const agents = showingDemo
        ? buildDemoAgents(hostState.demo.agents, now, stuckThresholdMs)
        : buildRealAgents(state, values, rootId, now, stuckThresholdMs);
      const agentIndex = indexAgents(agents);
      const taskViews = new Map();
      for (const task of tasks) {
        taskViews.set(task.id, describeTask(task, agentIndex, now, stuckThresholdMs));
      }
      const itemViews = new Map();
      for (const item of items) {
        const associated = (item.teamTaskIds ?? [])
          .map(id => taskViews.get(id))
          .filter(Boolean);
        itemViews.set(item.id, {
          item,
          tasks: associated,
          ...describeItemFlags(item, associated),
        });
      }
      const selectedView = selectedId === null ? undefined : itemViews.get(selectedId);
      const rootRow = rootId ? state.byId?.[rootId] : undefined;
      const full = rootId ? state.projectionsBySession?.[rootId]?.values : undefined;
      const todos = Array.isArray(full?.todos) ? full.todos : [];
      const activeTodo = todos.find(todo => todo.status === 'in_progress')
        ?? todos.find(todo => todo.status === 'pending');
      const planText = activeTodo?.content
        ?? (full?.plan?.active === true ? t('planMode') : undefined);
      const pressure = full?.contextPressure;
      const pressureTokens = pressure?.projectedTokens ?? pressure?.pressureTokens;
      const pressureWindow = pressure?.contextWindow;
      const pressurePercent = typeof pressureTokens === 'number'
        && typeof pressureWindow === 'number'
        && pressureWindow > 0
        ? Math.round(100 * pressureTokens / pressureWindow)
        : null;
      const heartbeat = hostState?.heartbeat;
      const heartbeatPeriod = Number.isFinite(heartbeat?.periodSeconds)
        ? Math.max(1, Math.round(heartbeat.periodSeconds / 60))
        : (Number.isFinite(config.heartbeatPeriodSeconds)
          ? Math.max(1, Math.round(config.heartbeatPeriodSeconds / 60))
          : 10);
      const rootHeartbeat = heartbeat?.schedules?.find(entry => entry.sessionId === rootId)
        ?? (heartbeat?.schedules?.length === 1 ? heartbeat.schedules[0] : undefined);
      let heartbeatText = t('heartbeatUnavailable');
      if (heartbeat?.available === true) {
        if (rootHeartbeat?.status === 'active') {
          const last = rootHeartbeat.lastDeliveryAt
            ? t('heartbeatLast', { time: relativeTime(rootHeartbeat.lastDeliveryAt, now, t) })
            : t('heartbeatNever');
          heartbeatText = `${t('heartbeatActive', { minutes: heartbeatPeriod })} · ${last}`;
        } else {
          heartbeatText = t('heartbeatIdle', { minutes: heartbeatPeriod });
        }
      }
      const host = hostState?.host;
      const hostText = host === undefined
        ? t('hostUnavailable')
        : t('hostValues', {
          cpu: typeof host.cpuPercent === 'number' ? `${host.cpuPercent}%` : t('hostValueUnknown'),
          memory: `${formatBytes(host.memoryBytes?.usedBytes, t)} / ${formatBytes(host.memoryBytes?.totalBytes, t)}`,
          disk: host.disk
            ? `${formatBytes(host.disk.usedBytes, t)} / ${formatBytes(host.disk.totalBytes, t)}`
            : t('hostValueUnknown'),
        });
      const banners = [];
      if (hostError !== null) {
        banners.push({ key: 'host', kind: 'error', text: t('loadFailed', { message: hostError }) });
      }
      if (hostState?.fakeJira?.ok === false) {
        banners.push({
          key: 'jira',
          kind: 'error',
          text: t('fakeJiraFailed', { message: messageOf(hostState.fakeJira.error, 'error') }),
        });
      }
      if (projectionError !== null) {
        const raw = messageOf(projectionError, '');
        banners.push({
          key: 'index',
          kind: 'error',
          text: raw.length > 0 ? t('indexFailed', { message: raw }) : t('indexFailedUnknown'),
        });
      }
      const loading = state.phase === 'pending' && hostState === null && hostError === null && items.length === 0;
      const demoBanner = !showingDemo && demoAvailable && realItems.length === 0 && projectionError === null
        ? t('demoHiddenBanner')
        : t('demoBanner');

      const taskChipTone = (view) => {
        if (view.task.status === 'completed') return 'ok';
        if (view.stuck) return 'warn';
        if (view.task.status === 'in_progress') return 'run';
        if (view.task.status === 'failed') return 'error';
        return '';
      };

      const renderCard = (view) => {
        const { item, tasks: itemTasks, flags } = view;
        return h('button', {
          key: item.id,
          type: 'button',
          className: 'aw-card',
          'data-item': item.id,
          'aria-current': selectedId === item.id ? 'true' : undefined,
          onClick: () => setSelectedId(item.id),
        },
        h('div', { className: 'aw-card-title' },
          h('span', { className: 'aw-pri', 'data-priority': item.priority }, item.priority),
          h('span', { className: 'aw-card-title-text' }, item.title)),
        h('div', { className: 'aw-card-meta' },
          h('span', { className: 'aw-src', title: item.source?.url }, `${item.source?.system ?? ''}:${item.source?.key ?? ''}`),
          h('span', null, `${t('tasks')} ${itemTasks.length}`)),
        flags.length > 0 && h('div', { className: 'aw-flags' },
          flags.map(flag => h('span', {
            key: flag.key,
            className: 'aw-flag',
            'data-tone': flag.tone,
          }, t(flag.key)))),
        itemTasks.length > 0 && h('div', { className: 'aw-task-chips' },
          itemTasks.map(taskView => h('span', {
            key: taskView.task.id,
            className: 'aw-task-chip',
            'data-tone': taskChipTone(taskView),
            title: taskView.task.subject,
          }, `${t(taskView.roleKey || 'roleSubagent')} · ${t(taskView.statusKey)}`))));
      };

      const renderAgent = (agent) => {
        const signals = [];
        if (typeof agent.wallMs === 'number') signals.push(formatDuration(agent.wallMs, t));
        if (typeof agent.turns === 'number') signals.push(t('turns', { count: agent.turns }));
        if (typeof agent.tokens === 'number') signals.push(t('tokens', { value: formatTokens(agent.tokens) }));
        return h('span', {
          key: agent.id,
          className: 'aw-agent',
          'data-agent': agent.id,
          'data-state': agent.status,
          title: [agent.name, t(agent.roleKey || 'roleSubagent'), t(AGENT_STATUS_KEYS[agent.status] ?? 'agentInactive'),
            signals.join(' · ')].filter(Boolean).join(' · '),
        },
        h('span', { className: 'aw-dot' }),
        h('span', { className: 'aw-agent-name' }, agent.name),
        h('span', { className: 'aw-agent-role' }, t(agent.roleKey || 'roleSubagent')),
        h('span', { className: 'aw-agent-role' }, t(AGENT_STATUS_KEYS[agent.status] ?? 'agentInactive')),
        signals.length > 0 && h('span', { className: 'aw-agent-signals' }, signals.join(' · ')));
      };

      const renderDrawer = () => {
        if (selectedView === undefined) return null;
        const { item, tasks: itemTasks, flags } = selectedView;
        return h(React.Fragment, null,
          h('button', {
            type: 'button',
            className: 'aw-scrim',
            'aria-label': t('close'),
            onClick: () => setSelectedId(null),
          }),
          h('aside', {
            className: 'aw-drawer',
            'data-drawer': 'true',
            'aria-label': t('drawerAria'),
          },
          h('div', { className: 'aw-drawer-head' },
            h('h2', null, item.title),
            h('button', {
              ref: closeRef,
              type: 'button',
              className: 'aw-close',
              'aria-label': t('close'),
              onClick: () => setSelectedId(null),
            }, '×')),
          h('div', { className: 'aw-drawer-body' },
            h('div', { className: 'aw-drawer-tags' },
              h('span', { className: 'aw-pri', 'data-priority': item.priority }, item.priority),
              h('span', { className: 'aw-chip' }, t(ITEM_STATUS_KEYS[item.status] ?? 'statusCaptured')),
              flags.map(flag => h('span', {
                key: flag.key,
                className: 'aw-flag',
                'data-tone': flag.tone,
              }, t(flag.key)))),
            h('dl', { className: 'aw-dl' },
              h('div', { className: 'aw-field' },
                h('dt', null, t('source')),
                h('dd', null, item.source?.url
                  ? h('a', {
                    className: 'aw-link',
                    href: item.source.url,
                    target: '_blank',
                    rel: 'noreferrer',
                    title: t('openSource'),
                  }, `${item.source.system}:${item.source.key}`)
                  : `${item.source?.system ?? ''}:${item.source?.key ?? ''}`)),
              h('div', { className: 'aw-field' },
                h('dt', null, t('status')),
                h('dd', null, t(ITEM_STATUS_KEYS[item.status] ?? 'statusCaptured'))),
              h('div', { className: 'aw-field' },
                h('dt', null, t('priority')),
                h('dd', null, item.priority)),
              h('div', { className: 'aw-field' },
                h('dt', null, t('snapshot')),
                h('dd', { title: item.snapshotAt }, t('snapshotAt', { time: relativeTime(item.snapshotAt, now, t) }))),
              h('div', { className: 'aw-field' },
                h('dt', null, t('captured')),
                h('dd', { title: item.capturedAt }, t('capturedAt', { time: relativeTime(item.capturedAt, now, t) }))),
              h('div', { className: 'aw-field' },
                h('dt', null, t('note')),
                h('dd', null, item.note || t('hostValueUnknown'))),
              h('div', { className: 'aw-field' },
                h('dt', null, t('revision')),
                h('dd', null, String(item.revision ?? 1)))),
            h('h3', { className: 'aw-section-title' }, t('tasks')),
            itemTasks.length === 0
              ? h('p', { className: 'aw-empty' }, t('tasksEmpty'))
              : itemTasks.map((taskView) => {
                const { task } = taskView;
                return h('div', { key: task.id, className: 'aw-task', 'data-task': task.id },
                  h('div', { className: 'aw-task-head' },
                    h('span', { className: 'aw-task-role' }, t(taskView.roleKey || 'roleSubagent')),
                    h('span', {
                      className: 'aw-task-status',
                      'data-tone': taskChipTone(taskView),
                    }, t(taskView.statusKey))),
                  h('div', { className: 'aw-task-subject' }, task.subject),
                  task.description && h('p', { className: 'aw-task-desc' }, task.description),
                  h('div', { className: 'aw-task-meta' },
                    h('span', null, taskView.ownerName || t('noOwner')),
                    taskView.lastActiveAt && h('span', null,
                      `${t('lastActive')} ${relativeTime(taskView.lastActiveAt, now, t)}`),
                    task.blockedBy?.length > 0 && h('span', null,
                      `${t('blockedBy')} ${task.blockedBy.join(', ')}`)));
              }))));
      };

      return h('div', {
        className: 'aw-page',
        'data-plugin': 'agent-workbench',
        'data-demo': showingDemo ? 'true' : 'false',
        'data-drawer': selectedView === undefined ? 'false' : 'true',
        'data-thinking': rootRow?.running === true ? 'true' : 'false',
      },
      h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
      h('header', { className: 'aw-top' },
        h('div', { className: 'aw-title-row' },
          h('div', { className: 'aw-title' },
            h('h1', null, t('title')),
            h('p', { className: 'aw-team', title: rootId }, `${t('team')} · ${root?.displayTitle ?? t('noTeam')}`)),
          h('div', { className: 'aw-meta' },
            h('span', { className: 'aw-chip' }, heartbeatText),
            h('span', { className: 'aw-chip' },
              `${t('context')} ${pressurePercent === null ? t('contextUnknown') : t('contextPercent', { percent: pressurePercent })}`),
            planText && h('span', { className: 'aw-chip', title: planText }, `${t('plan')} · ${planText}`),
            rootRow?.running === true && h('span', { className: 'aw-chip', 'data-tone': 'run' },
              h('span', { className: 'aw-chip-dot' }),
              t('thinking')),
            showingDemo && h('span', { className: 'aw-chip', 'data-tone': 'demo' }, t('demoChip'))))),
      h('div', { className: 'aw-workspace' },
        h('div', { className: 'aw-board-scroll' },
          demoAvailable && realItems.length === 0 && projectionError === null && h('div', {
            className: 'aw-banner',
            'data-kind': 'demo',
          },
          h('span', { className: 'aw-banner-text' }, demoBanner),
          h('button', {
            type: 'button',
            className: 'aw-link-button',
            onClick: () => setShowDemo(value => !value),
          }, showDemo ? t('demoHide') : t('demoShow'))),
          banners.map(banner => h('div', {
            key: banner.key,
            className: 'aw-banner',
            'data-kind': banner.kind,
          }, h('span', { className: 'aw-banner-text' }, banner.text))),
          loading
            ? h('div', { className: 'aw-loading' },
              h('span', { className: 'aw-spinner' }),
              h('span', null, t('loading')))
            : h(React.Fragment, null,
              items.length === 0 && h('div', { className: 'aw-empty-guide' },
                h('p', null, t('emptyGuide'))),
              h('div', { className: 'aw-lanes' },
                LANES.map((lane) => {
                  const laneItems = items
                    .filter(item => lane.statuses.includes(item.status))
                    .map(item => itemViews.get(item.id))
                    .filter(Boolean)
                    .sort((left, right) => {
                      const rank = { P0: 0, P1: 1, P2: 2, P3: 3 };
                      const byPriority = (rank[left.item.priority] ?? 9) - (rank[right.item.priority] ?? 9);
                      if (byPriority !== 0) return byPriority;
                      return Date.parse(left.item.capturedAt) - Date.parse(right.item.capturedAt);
                    });
                  return h('section', {
                    key: lane.id,
                    className: 'aw-lane',
                    'data-lane': lane.id,
                  },
                  h('h2', { className: 'aw-lane-head' },
                    h('span', null, t(lane.label)),
                    h('span', { className: 'aw-lane-count' }, String(laneItems.length))),
                  laneItems.length === 0
                    ? h('div', { className: 'aw-lane-empty' }, t('laneEmpty'))
                    : laneItems.map(renderCard));
                })))),
        renderDrawer()),
      h('footer', { className: 'aw-bottom' },
        h('div', { className: 'aw-bottom-group' },
          h('span', { className: 'aw-bottom-label' }, showingDemo ? t('agentsDemo') : t('agents')),
          agents.length === 0
            ? h('span', { className: 'aw-empty' }, t('agentsEmpty'))
            : agents.map(renderAgent)),
        h('span', { className: 'aw-host', 'data-host-readings': 'true' },
          `${t('host')} · ${hostText}`)));
    }

    /**
     * Register the page and its sidebar entry.
     * @param {object} ctx - Client context.
     * @returns {void}
     */
    function apply(ctx) {
      const locale = ctx.get('locale');
      if (locale === undefined) return;
      ctx.effect(() => {
        const disposers = Object.entries(DICTS)
          .map(([id, dict]) => locale.register(NS, id, dict));
        return () => {
          for (const dispose of disposers) dispose();
        };
      }, 'agent-workbench: dictionaries');
      const t = locale.bind(NS);
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
      }, WorkbenchPage));
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 20,
        label: () => t('panel'),
        locale: NS,
      }, WorkbenchIcon));
    }

    return { inject: ['slots', 'locale'], apply };
  },
});
