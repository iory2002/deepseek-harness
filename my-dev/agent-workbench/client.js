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
      panel: 'PCSW',
      noTeam: '尚无会话',
      brand: 'PCSW',
      descriptor: '多智能体协作工作台',
      toolbarAria: 'PCSW 工具栏',
      refresh: '刷新读数',
      refreshAria: '刷新宿主读数',
      refreshing: '正在刷新读数',
      retry: '重试',
      demoBanner: '正在显示演示数据：本地 {count} 张假 Jira 工单，未写入会话索引。主脑收单后会自动切换到真实索引。',
      demoHiddenBanner: '演示数据已隐藏。打开开关即可重新查看。',
      heartbeatIdle: '心跳待机 · 每 {minutes} 分钟',
      heartbeatActive: '心跳 · 每 {minutes} 分钟',
      heartbeatLast: '上次 {time}',
      heartbeatNever: '尚未投递',
      heartbeatUnavailable: '心跳服务不可用',
      thinking: '主脑正在想',
      planMode: '计划模式',
      planProgress: '计划 {done}/{total}',
      planMoreActive: '另有 {count} 项进行中',
      contextUnit: '%',
      contextUnknown: '—',
      overview: 'PCSW 概览',
      metricRunning: '进行中',
      metricAwaiting: '待审',
      metricAgents: '子智能体',
      metricContext: '上下文',
      metricRunningNote: '{count} 个执行单在跑',
      metricRunningNone: '暂无在跑执行单',
      metricAwaitingNote: '等待你确认',
      metricAwaitingNone: '没有待审工作项',
      metricAgentsNote: '{count} 在跑',
      metricAgentsStuck: '{running} 在跑 · {stuck} 疑似卡住',
      metricAgentsStuckOnly: '{count} 疑似卡住',
      metricAgentsNone: '暂无在跑子智能体',
      metricContextNote: '约占用',
      metricContextUnknown: '暂无读数',
      lanesBacklog: '待开工',
      lanesRunning: '进行中',
      lanesAwaiting: '待审',
      lanesClosed: '已结束',
      laneEmpty: '暂无',
      boardTitle: '工作项',
      boardEmptySummary: '暂无工作项',
      itemCount: '{count} 项',
      viewAria: '切换工作项视图',
      viewBoard: '看板',
      viewList: '列表',
      tasks: '执行单',
      tasksCount: '{count} 个',
      tasksInline: '{count} 个执行单',
      noOwner: '未派',
      taskPending: '待派',
      taskQueued: '排队中',
      taskBlocked: '等依赖',
      taskRunning: '在跑',
      taskStuck: '疑似卡住',
      taskCompleted: '完成',
      taskFailed: '失败',
      taskDeleted: '已删除',
      mismatchRunning: '工作项在跑，但没有在跑的执行单',
      mismatchTask: '执行单在跑，工作项未标进行中',
      flagStuck: '子智能体可能卡住',
      flagFailed: '有执行单失败',
      source: '来源',
      snapshot: '快照',
      captured: '收下',
      note: '收下原因',
      revision: '版本',
      tasksEmpty: '还没有执行单',
      close: '关闭',
      sheetKind: '工作项',
      sheetAria: '工作项详情',
      agents: '子智能体',
      agentsDemo: '演示子智能体（假数据）',
      agentsEmpty: '暂无子智能体',
      agentsCount: '{count} 个',
      host: '主机',
      hostScope: '整机 · 宿主口径',
      hostCpu: 'CPU',
      hostMemory: '内存',
      hostDisk: '磁盘',
      hostUnavailable: '整机读数不可用',
      hostValueUnknown: '—',
      loading: '正在读取 PCSW…',
      networkError: '网络不可用或宿主未响应',
      loadFailed: '宿主数据读取失败：{message}',
      fakeJiraFailed: '假 Jira 数据读取失败：{message}',
      indexFailed: '工作项索引失败：{message}',
      indexFailedUnknown: '工作项索引失败；任务板仍可显示',
      emptyTitle: '还没有工作项',
      emptyGuide: '在主脑会话里说「把 Jira 里我的 P1 收进来」，收下后会出现在这里。',
      showDemoButton: '查看演示数据',
      demoSwitch: '演示数据',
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
      panel: 'PCSW',
      noTeam: 'No session yet',
      brand: 'PCSW',
      descriptor: 'Multi-agent workbench',
      toolbarAria: 'PCSW toolbar',
      refresh: 'Refresh readings',
      refreshAria: 'Refresh host readings',
      refreshing: 'Refreshing readings',
      retry: 'Retry',
      demoBanner: 'Showing demo data: {count} local fake Jira tickets that are not in the session index. Accept work with the lead and the board switches to the real index.',
      demoHiddenBanner: 'Demo data is hidden. Turn the switch on to show it again.',
      heartbeatIdle: 'Heartbeat idle · every {minutes} min',
      heartbeatActive: 'Heartbeat · every {minutes} min',
      heartbeatLast: 'Last {time}',
      heartbeatNever: 'Not delivered yet',
      heartbeatUnavailable: 'Heartbeat service unavailable',
      thinking: 'Lead is thinking',
      planMode: 'Plan mode',
      planProgress: 'Plan {done}/{total}',
      planMoreActive: '{count} more in progress',
      contextUnit: '%',
      contextUnknown: '—',
      overview: 'PCSW overview',
      metricRunning: 'In progress',
      metricAwaiting: 'Awaiting review',
      metricAgents: 'Subagents',
      metricContext: 'Context',
      metricRunningNote: '{count} tasks running',
      metricRunningNone: 'No tasks running',
      metricAwaitingNote: 'Waiting on you',
      metricAwaitingNone: 'Nothing awaiting review',
      metricAgentsNote: '{count} running',
      metricAgentsStuck: '{running} running · {stuck} stuck',
      metricAgentsStuckOnly: '{count} stuck',
      metricAgentsNone: 'No subagents running',
      metricContextNote: 'Estimated',
      metricContextUnknown: 'No reading',
      lanesBacklog: 'Backlog',
      lanesRunning: 'In progress',
      lanesAwaiting: 'Awaiting review',
      lanesClosed: 'Closed',
      laneEmpty: 'None',
      boardTitle: 'Work items',
      boardEmptySummary: 'No work items',
      itemCount: '{count}',
      viewAria: 'Work item view',
      viewBoard: 'Board',
      viewList: 'List',
      tasks: 'Tasks',
      tasksCount: '{count}',
      tasksInline: '{count} tasks',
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
      flagFailed: 'A task failed',
      source: 'Source',
      snapshot: 'Snapshot',
      captured: 'Captured',
      note: 'Why it was captured',
      revision: 'Revision',
      tasksEmpty: 'No execution tasks yet',
      close: 'Close',
      sheetKind: 'Work item',
      sheetAria: 'Work item details',
      agents: 'Subagents',
      agentsDemo: 'Demo subagents (fake data)',
      agentsEmpty: 'No subagents',
      agentsCount: '{count}',
      host: 'Host',
      hostScope: 'Host-wide · not subagent usage',
      hostCpu: 'CPU',
      hostMemory: 'Memory',
      hostDisk: 'Disk',
      hostUnavailable: 'Host readings unavailable',
      hostValueUnknown: '—',
      loading: 'Loading PCSW…',
      networkError: 'Network unavailable or the host did not respond',
      loadFailed: 'Could not read host data: {message}',
      fakeJiraFailed: 'Could not read fake Jira data: {message}',
      indexFailed: 'Work-item index failed: {message}',
      indexFailedUnknown: 'Work-item index failed; the task board is still available',
      emptyGuide: 'Ask the lead session, “Pull my P1 Jira tickets.”',
      emptyTitle: 'No work items yet',
      showDemoButton: 'Show demo data',
      demoSwitch: 'Demo data',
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
  --pcs-font: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  --pcs-text-large-title: 34px;
  --pcs-text-title: 28px;
  --pcs-text-headline: 17px;
  --pcs-text-body: 17px;
  --pcs-text-callout: 16px;
  --pcs-text-subheadline: 15px;
  --pcs-text-footnote: 13px;
  --pcs-text-caption: 12px;
  --pcs-leading-heading: 1.2;
  --pcs-leading-body: 1.6;
  --pcs-tracking-heading: -0.02em;
  --pcs-space-1: 8px;
  --pcs-space-2: 16px;
  --pcs-space-3: 24px;
  --pcs-space-4: 32px;
  --pcs-space-5: 40px;
  --pcs-radius-group: 20px;
  --pcs-radius-inner: 12px;
  --pcs-radius-sheet: 22px;
  --pcs-radius-pill: 980px;
  --pcs-ease: cubic-bezier(0.32, 0.72, 0, 1);
  --pcs-canvas: #F5F5F7;
  --pcs-surface: #FFFFFF;
  --pcs-fill: #F5F5F7;
  --pcs-fill-hover: #EFEFF2;
  --pcs-fill-active: #E8E8EC;
  --pcs-label: #1D1D1F;
  --pcs-label-secondary: rgba(60, 60, 67, 0.6);
  --pcs-label-tertiary: rgba(60, 60, 67, 0.42);
  --pcs-separator: rgba(60, 60, 67, 0.29);
  --pcs-hairline: rgba(60, 60, 67, 0.18);
  --pcs-accent: #0071E3;
  --pcs-accent-contrast: #FFFFFF;
  --pcs-accent-soft: color-mix(in srgb, #0071E3 10%, transparent);
  --pcs-success: #248A3D;
  --pcs-warning: #A35200;
  --pcs-danger: #D70015;
  --pcs-material: rgba(255, 255, 255, 0.78);
  --pcs-seg-track: rgba(118, 118, 128, 0.12);
  --pcs-seg-thumb: #FFFFFF;
  --pcs-switch-off: rgba(120, 120, 128, 0.32);
  --pcs-scrim: rgba(0, 0, 0, 0.32);
  --pcs-shadow-floating: 0 1px 2px rgba(0, 0, 0, 0.04), 0 8px 24px rgba(0, 0, 0, 0.06);
  --pcs-shadow-sheet: 0 -1px 2px rgba(0, 0, 0, 0.04), 0 -8px 24px rgba(0, 0, 0, 0.06);
  --pcs-shadow-inspector: 0 1px 2px rgba(0, 0, 0, 0.04), -12px 0 28px rgba(0, 0, 0, 0.10);
  --pcs-gutter: 32px;
  --pcs-nav-pad-top: max(8px, calc(var(--dsh-frame-top-clearance, 0px) - var(--dsh-windows-titlebar-height, 0px) + 8px));
  --pcs-nav-height: calc(var(--pcs-nav-pad-top) + 52px);
  position: relative;
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  color: var(--pcs-label);
  background: var(--pcs-canvas);
  font-family: var(--pcs-font);
  font-size: var(--pcs-text-body);
  line-height: var(--pcs-leading-body);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  color-scheme: light;
}
body[data-ds-dark-theme] .aw-page {
  --pcs-canvas: #000000;
  --pcs-surface: #1C1C1E;
  --pcs-fill: #2C2C2E;
  --pcs-fill-hover: #3A3A3C;
  --pcs-fill-active: #48484A;
  --pcs-label: #F5F5F7;
  --pcs-label-secondary: rgba(235, 235, 245, 0.6);
  --pcs-label-tertiary: rgba(235, 235, 245, 0.38);
  --pcs-separator: rgba(235, 235, 245, 0.18);
  --pcs-hairline: rgba(235, 235, 245, 0.12);
  --pcs-accent: #0A84FF;
  --pcs-accent-contrast: #FFFFFF;
  --pcs-accent-soft: color-mix(in srgb, #0A84FF 16%, transparent);
  --pcs-success: #30D158;
  --pcs-warning: #FF9F0A;
  --pcs-danger: #FF453A;
  --pcs-material: rgba(28, 28, 30, 0.78);
  --pcs-seg-track: rgba(118, 118, 128, 0.24);
  --pcs-seg-thumb: #636366;
  --pcs-switch-off: rgba(120, 120, 128, 0.36);
  --pcs-scrim: rgba(0, 0, 0, 0.6);
  color-scheme: dark;
}
@media (max-width: 1024px) {
  .aw-page { --pcs-gutter: 24px; }
}
@media (max-width: 600px) {
  .aw-page { --pcs-gutter: 16px; }
}
.aw-page *,
.aw-page *::before,
.aw-page *::after {
  box-sizing: border-box;
}
.aw-page :where(h1, h2, h3, p, dl, dd, dt) {
  margin: 0;
}
.aw-page :where(button) {
  appearance: none;
  -webkit-appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.aw-page :where(a) {
  color: inherit;
}
.aw-page :where(svg) {
  display: block;
  flex: none;
}
.aw-page :focus-visible {
  outline: 3px solid var(--pcs-accent);
  outline-offset: 2px;
}
.aw-page .aw-card:focus-visible,
.aw-page .aw-list-row:focus-visible,
.aw-page .aw-seg-btn:focus-visible,
.aw-page .aw-btn:focus-visible,
.aw-page .aw-switch:focus-visible,
.aw-page .aw-icon-btn:focus-visible,
.aw-page .aw-link:focus-visible {
  outline: 3px solid var(--pcs-accent);
  outline-offset: 2px;
}

.aw-nav {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 30;
  padding: var(--pcs-nav-pad-top) var(--pcs-gutter) 8px;
}
.aw-nav::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  border-bottom: 0.5px solid var(--pcs-hairline);
  background: var(--pcs-material);
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  backdrop-filter: saturate(180%) blur(20px);
  opacity: 0;
  transition: opacity 200ms var(--pcs-ease);
  pointer-events: none;
}
.aw-page[data-nav-scrolled="true"] .aw-nav::before {
  opacity: 1;
}
.aw-nav-inner {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
  width: 100%;
  max-width: 1120px;
  height: 44px;
  margin: 0 auto;
  container-type: inline-size;
  container-name: nav;
}
.aw-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.aw-brand-mark {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--pcs-accent);
  color: var(--pcs-accent-contrast);
}
.aw-brand-name {
  overflow: hidden;
  color: var(--pcs-label);
  font-size: var(--pcs-text-headline);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.aw-nav-center {
  display: flex;
  justify-content: center;
  min-width: 0;
}
.aw-nav-title {
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  color: var(--pcs-label);
  font-size: var(--pcs-text-headline);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 200ms var(--pcs-ease), transform 200ms var(--pcs-ease);
  pointer-events: none;
}
.aw-page[data-nav-title="true"] .aw-nav-title {
  opacity: 1;
  transform: translateY(0);
}
@container nav (max-width: 590px) {
  .aw-nav-title {
    display: none;
  }
}
.aw-nav-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-width: 0;
}

.aw-seg {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  height: 44px;
  border-radius: 12px;
  background: var(--pcs-seg-track);
}
.aw-seg-thumb {
  position: absolute;
  top: 2px;
  bottom: 2px;
  left: 2px;
  width: calc(50% - 2px);
  border: 0.5px solid var(--pcs-hairline);
  border-radius: 10px;
  background: var(--pcs-seg-thumb);
  transition: transform 240ms var(--pcs-ease);
  pointer-events: none;
}
.aw-seg[data-view="list"] .aw-seg-thumb {
  transform: translateX(100%);
}
.aw-seg-btn {
  position: relative;
  z-index: 1;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 10px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  transition: transform 200ms var(--pcs-ease);
}
.aw-seg-btn[aria-pressed="true"] {
  color: var(--pcs-label);
}
.aw-seg-btn:active {
  transform: scale(0.97);
}

.aw-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 16px;
  border: 0.5px solid transparent;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-fill);
  color: var(--pcs-label);
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  transition: transform 200ms var(--pcs-ease);
}
.aw-btn:active {
  transform: scale(0.97);
}
.aw-btn-primary {
  border-color: transparent;
  background: var(--pcs-accent);
  color: var(--pcs-accent-contrast);
}
.aw-btn-refresh {
  gap: 8px;
  padding: 0 14px;
  border-color: var(--pcs-hairline);
  color: var(--pcs-label-secondary);
}
.aw-refresh-label {
  display: inline;
}
.aw-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.aw-scroll {
  position: relative;
  width: 100%;
  height: 100%;
  padding: calc(var(--pcs-nav-height) + 24px) var(--pcs-gutter) 48px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-padding-top: calc(var(--pcs-nav-height) + 8px);
  scrollbar-width: thin;
}
.aw-content {
  width: 100%;
  max-width: 1120px;
  min-width: 0;
  margin: 0 auto;
  container-type: inline-size;
}

.aw-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--pcs-space-3);
  margin-bottom: var(--pcs-space-4);
}
.aw-hero-main {
  min-width: 0;
}
.aw-hero-main--pending {
  flex: 1 1 auto;
  align-self: stretch;
}
.aw-eyebrow {
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  letter-spacing: 0.08em;
  line-height: var(--pcs-leading-heading);
  text-transform: uppercase;
}
.aw-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-top: 4px;
  color: var(--pcs-label);
  font-size: var(--pcs-text-large-title);
  font-weight: 700;
  letter-spacing: var(--pcs-tracking-heading);
  line-height: var(--pcs-leading-heading);
  overflow-wrap: break-word;
}
.aw-subtitle {
  margin-top: 4px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-callout);
  line-height: var(--pcs-leading-body);
  overflow-wrap: break-word;
}
.aw-hero-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  min-width: 0;
  max-width: 420px;
  padding-top: 8px;
}
.aw-live {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  padding: 0 12px;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-accent-soft);
  color: var(--pcs-accent);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.aw-live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  animation: aw-pulse 1.6s ease-in-out infinite;
}
.aw-meta-line {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px 16px;
  max-width: 100%;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  line-height: var(--pcs-leading-body);
}
.aw-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}
.aw-meta-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.aw-plan-rail {
  flex: none;
  width: 72px;
  height: 4px;
  overflow: hidden;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-seg-track);
}
.aw-plan-rail-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--pcs-accent);
}

.aw-overview {
  margin-bottom: var(--pcs-space-4);
}
.aw-group {
  padding: var(--pcs-space-1);
  border: 0.5px solid var(--pcs-separator);
  border-radius: var(--pcs-radius-group);
  background: var(--pcs-surface);
}
.aw-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.aw-metric {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 16px;
  border-radius: var(--pcs-radius-inner);
}
.aw-metric-label {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-metric-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--pcs-label-tertiary);
}
.aw-metric[data-tone="accent"] .aw-metric-dot {
  background: var(--pcs-accent);
}
.aw-metric[data-tone="warn"] .aw-metric-dot {
  background: var(--pcs-warning);
}
.aw-metric[data-tone="danger"] .aw-metric-dot {
  background: var(--pcs-danger);
}
.aw-metric-value {
  color: var(--pcs-label);
  font-size: var(--pcs-text-title);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: var(--pcs-tracking-heading);
  line-height: var(--pcs-leading-heading);
  animation: aw-fade-in 400ms var(--pcs-ease) both;
}
.aw-metric[data-tone="accent"] .aw-metric-value {
  color: var(--pcs-accent);
}
.aw-metric[data-value-tone="warn"] .aw-metric-value {
  color: var(--pcs-warning);
}
.aw-metric[data-value-tone="danger"] .aw-metric-value {
  color: var(--pcs-danger);
}
.aw-metric-unit {
  margin-left: 1px;
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  letter-spacing: 0;
}
.aw-metric-note {
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  line-height: var(--pcs-leading-heading);
  overflow-wrap: break-word;
  text-wrap: balance;
}

.aw-notices {
  display: flex;
  flex-direction: column;
  gap: var(--pcs-space-1);
  margin-bottom: var(--pcs-space-3);
}
.aw-notice {
  display: flex;
  align-items: center;
  gap: var(--pcs-space-2);
  flex-wrap: wrap;
  padding: var(--pcs-space-2);
  border: 0.5px solid var(--pcs-separator);
  border-radius: 16px;
  background: var(--pcs-surface);
  color: var(--pcs-label);
}
.aw-notice-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--pcs-fill);
  color: var(--pcs-label-secondary);
}
.aw-notice[data-kind="demo"] .aw-notice-icon {
  background: var(--pcs-accent-soft);
  color: var(--pcs-accent);
}
.aw-notice[data-kind="error"] {
  border-color: color-mix(in srgb, var(--pcs-danger) 35%, var(--pcs-separator));
}
.aw-notice[data-kind="error"] .aw-notice-icon {
  background: color-mix(in srgb, var(--pcs-danger) 10%, transparent);
  color: var(--pcs-danger);
}
.aw-notice[data-kind="error"] .aw-notice-text {
  color: var(--pcs-label);
}
.aw-notice-text {
  flex: 1;
  min-width: 200px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-callout);
  line-height: var(--pcs-leading-body);
  overflow-wrap: break-word;
}
.aw-notice-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.aw-notice-actions .aw-btn {
  min-height: 44px;
  padding: 0 16px;
}
.aw-notice-actions .aw-switch {
  margin: 0;
}

.aw-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  margin: 0 -8px;
  padding: 0 8px;
  border-radius: var(--pcs-radius-pill);
  color: var(--pcs-label);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  transition: transform 200ms var(--pcs-ease);
}
.aw-switch:active {
  transform: scale(0.97);
}
.aw-switch-track {
  position: relative;
  display: block;
  flex: none;
  width: 51px;
  height: 31px;
  padding: 2px;
  overflow: hidden;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-switch-off);
}
.aw-switch-track::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--pcs-accent);
  opacity: 0;
  transition: opacity 220ms var(--pcs-ease);
}
.aw-switch[aria-checked="true"] .aw-switch-track::before {
  opacity: 1;
}
.aw-switch-thumb {
  position: relative;
  z-index: 1;
  display: block;
  width: 27px;
  height: 27px;
  border: 0.5px solid rgba(0, 0, 0, 0.04);
  border-radius: 50%;
  background: #FFFFFF;
  transition: transform 240ms var(--pcs-ease);
}
.aw-switch[aria-checked="true"] .aw-switch-thumb {
  transform: translateX(20px);
}

.aw-section {
  margin-top: 40px;
}
.aw-board-section {
  margin-top: 0;
}
.aw-view {
  animation: aw-fade-in 160ms var(--pcs-ease) both;
}
.aw-section-head {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-bottom: var(--pcs-space-2);
}
.aw-section-title {
  color: var(--pcs-label);
  font-size: var(--pcs-text-headline);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-section-count {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border: 0.5px solid var(--pcs-hairline);
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-fill);
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1;
}
.aw-section-note {
  margin-left: auto;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  line-height: var(--pcs-leading-body);
}
.aw-demo-tag {
  display: inline-flex;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-accent-soft);
  color: var(--pcs-accent);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.aw-lanes {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: start;
  gap: var(--pcs-space-2);
}
.aw-lane {
  min-width: 0;
}
.aw-lane-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 16px 12px;
}
.aw-lane-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--pcs-label);
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-lane-count {
  flex: none;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1;
}
.aw-lane-empty {
  padding: 8px 16px 16px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  line-height: var(--pcs-leading-body);
}
.aw-dot {
  display: inline-block;
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--pcs-label-tertiary);
}
.aw-dot[data-tone="run"] {
  background: var(--pcs-accent);
}
.aw-dot[data-tone="warn"] {
  background: var(--pcs-warning);
}
.aw-dot[data-tone="ok"] {
  background: var(--pcs-success);
}
.aw-dot[data-tone="error"] {
  background: var(--pcs-danger);
}

.aw-card {
  position: relative;
  display: block;
  width: 100%;
  min-height: 44px;
  margin: 0 0 var(--pcs-space-1);
  padding: var(--pcs-space-2);
  border: 0.5px solid var(--pcs-hairline);
  border-radius: var(--pcs-radius-inner);
  background: var(--pcs-surface);
  color: var(--pcs-label);
  text-align: left;
  animation: aw-fade-in 160ms var(--pcs-ease) both;
}
.aw-card:last-child {
  margin-bottom: 0;
}
.aw-card-top {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  margin-bottom: 8px;
}
.aw-priority {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: 4px;
  min-height: 24px;
  padding: 0 8px;
  border: 0.5px solid var(--pcs-hairline);
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-fill);
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1;
}
.aw-priority-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--pcs-label-tertiary);
}
.aw-priority[data-priority="P0"] .aw-priority-dot {
  background: var(--pcs-danger);
}
.aw-priority[data-priority="P1"] .aw-priority-dot {
  background: var(--pcs-warning);
}
.aw-priority-dot[data-priority="P0"] {
  background: var(--pcs-danger);
}
.aw-priority-dot[data-priority="P1"] {
  background: var(--pcs-warning);
}
.aw-source-id {
  min-width: 0;
  overflow: hidden;
  color: var(--pcs-label-secondary);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: var(--pcs-text-caption);
  line-height: var(--pcs-leading-heading);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.aw-card-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  color: var(--pcs-label);
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: break-word;
}
.aw-flags {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 8px;
}
.aw-flag {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  color: var(--pcs-warning);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1.35;
}
.aw-flag[data-tone="error"] {
  color: var(--pcs-danger);
}
.aw-flag svg {
  margin-top: 1px;
}
.aw-task-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 6px;
  margin-top: 8px;
}
.aw-task-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 100%;
  min-height: 24px;
  padding: 0 8px;
  overflow: hidden;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-fill);
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.aw-task-chip .aw-dot {
  width: 5px;
  height: 5px;
}

.aw-list-group {
  padding: 8px;
}
.aw-list-section + .aw-list-section {
  margin-top: 8px;
}
.aw-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 12px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-list-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 64px;
  padding: 12px;
  border-radius: var(--pcs-radius-inner);
  color: var(--pcs-label);
  text-align: left;
  animation: aw-fade-in 160ms var(--pcs-ease) both;
}
.aw-list-row + .aw-list-row::before {
  content: "";
  position: absolute;
  top: 0;
  right: 12px;
  left: 12px;
  height: 0.5px;
  background: var(--pcs-separator);
}
.aw-list-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.aw-list-title {
  color: var(--pcs-label);
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: break-word;
}
.aw-list-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  line-height: var(--pcs-leading-heading);
}
.aw-list-status {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: 4px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.aw-list-row > svg {
  color: var(--pcs-label-secondary);
}

.aw-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--pcs-space-1);
  padding: var(--pcs-space-5) var(--pcs-space-3);
  border: 0.5px solid var(--pcs-separator);
  border-radius: var(--pcs-radius-group);
  background: var(--pcs-surface);
  text-align: center;
}
body[data-ds-dark-theme] .aw-page .aw-group,
body[data-ds-dark-theme] .aw-page .aw-empty,
body[data-ds-dark-theme] .aw-page .aw-notice:not([data-kind="error"]) {
  border-color: transparent;
}
body[data-ds-dark-theme] .aw-page .aw-sheet .aw-group,
body[data-ds-dark-theme] .aw-page .aw-inspector .aw-group {
  border-color: var(--pcs-hairline);
}
.aw-empty-icon {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  margin-bottom: 8px;
  border-radius: 50%;
  background: var(--pcs-fill);
  color: var(--pcs-label-secondary);
}
.aw-empty-title {
  color: var(--pcs-label);
  font-size: var(--pcs-text-headline);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-empty-text {
  max-width: 440px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-body);
  line-height: var(--pcs-leading-body);
  overflow-wrap: break-word;
}
.aw-empty .aw-btn {
  margin-top: 8px;
}
.aw-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
.aw-skel {
  display: block;
  border-radius: 8px;
  background: var(--pcs-hairline);
  animation: aw-skel-pulse 1.4s ease-in-out infinite;
}
.aw-skel-overview {
  margin-bottom: var(--pcs-space-4);
}
.aw-skel-label {
  width: 64px;
  height: 14px;
  border-radius: 4px;
}
.aw-skel-value {
  width: 72px;
  height: 30px;
  border-radius: 8px;
}
.aw-skel-note {
  width: 120px;
  height: 12px;
  border-radius: 4px;
}
.aw-skel-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: var(--pcs-space-2);
}
.aw-skel-heading {
  width: 88px;
  height: 17px;
  border-radius: 6px;
}
.aw-skel-count {
  width: 40px;
  height: 24px;
  border-radius: var(--pcs-radius-pill);
}
.aw-skel-lane {
  min-width: 0;
}
.aw-skel-lane-title {
  width: 72px;
  height: 15px;
  border-radius: 5px;
}
.aw-skel-lane-count {
  width: 16px;
  height: 14px;
  border-radius: 4px;
}
.aw-skel-card {
  height: 148px;
  margin-bottom: 8px;
  border-radius: var(--pcs-radius-inner);
}
.aw-skel-card + .aw-skel-card {
  height: 112px;
  margin-bottom: 0;
}
.aw-skel-title {
  width: min(360px, 72%);
  height: 36px;
  border-radius: 8px;
}
.aw-skel-meta {
  width: 180px;
  height: 14px;
  border-radius: 4px;
}
.aw-spin {
  animation: aw-spin 900ms linear infinite;
}

.aw-body {
  min-width: 0;
}
.aw-body > .aw-board-section {
  min-width: 0;
}
.aw-skel-board {
  min-width: 0;
}
.aw-skel-rail {
  display: none;
}

.aw-lower {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(280px, 1fr);
  align-items: start;
  gap: var(--pcs-space-4);
  margin-top: var(--pcs-space-5);
  min-width: 0;
  container-type: inline-size;
}
.aw-lower .aw-section {
  min-width: 0;
  margin-top: 0;
}
.aw-lower .aw-section-head {
  margin-bottom: var(--pcs-space-2);
}
.aw-agent-list {
  padding: 8px;
}
.aw-agent-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 12px;
  border-radius: var(--pcs-radius-inner);
}
.aw-agent-row + .aw-agent-row::before {
  content: "";
  position: absolute;
  top: 0;
  right: 12px;
  left: 12px;
  height: 0.5px;
  background: var(--pcs-separator);
}
.aw-agent-icon {
  display: grid;
  flex: none;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--pcs-fill);
  color: var(--pcs-label-secondary);
}
.aw-agent-row[data-state="running"] .aw-agent-icon {
  background: var(--pcs-accent-soft);
  color: var(--pcs-accent);
}
.aw-agent-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.aw-agent-top {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.aw-agent-name {
  min-width: 0;
  overflow: hidden;
  color: var(--pcs-label);
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.aw-agent-status {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: 4px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.aw-agent-sub {
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  line-height: 1.35;
  overflow-wrap: break-word;
}
.aw-agent-metrics {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px 12px;
  max-width: 48%;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
  text-align: right;
}
.aw-group-empty {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  line-height: var(--pcs-leading-body);
}
.aw-host-group {
  padding: 8px;
}
.aw-host-scope {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px 12px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  line-height: 1.35;
}
.aw-host-row {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 4px 12px;
  padding: 12px;
  border-radius: var(--pcs-radius-inner);
}
.aw-host-row + .aw-host-row::before {
  content: "";
  position: absolute;
  top: 0;
  right: 12px;
  left: 12px;
  height: 0.5px;
  background: var(--pcs-separator);
}
.aw-host-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-host-value {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  min-width: 0;
  text-align: right;
}
.aw-host-value-main {
  color: var(--pcs-label);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: var(--pcs-leading-heading);
}
.aw-host-value-sub {
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  line-height: 1.35;
}
.aw-host-bar {
  grid-column: 1 / -1;
  height: 4px;
  overflow: hidden;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-fill-hover);
}
.aw-host-bar-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--pcs-accent);
}
.aw-host-row[data-tone="warn"] .aw-host-value-main {
  color: var(--pcs-warning);
}
.aw-host-row[data-tone="warn"] .aw-host-bar-fill {
  background: var(--pcs-warning);
}

.aw-sheet-layer {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}
.aw-scrim {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: var(--pcs-scrim);
  cursor: default;
  animation: aw-fade-in 240ms var(--pcs-ease) both;
}
.aw-scrim[data-closing="true"] {
  animation: aw-fade-out 200ms var(--pcs-ease) both;
}
.aw-sheet {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: min(720px, calc(100vw - 32px));
  max-height: min(84vh, 760px);
  overflow: hidden;
  border: 0.5px solid var(--pcs-separator);
  border-bottom: 0;
  border-radius: var(--pcs-radius-sheet) var(--pcs-radius-sheet) 0 0;
  background: var(--pcs-surface);
  box-shadow: var(--pcs-shadow-sheet);
  animation: aw-sheet-in 360ms var(--pcs-ease) both;
}
.aw-sheet[data-closing="true"] {
  animation: aw-sheet-out 220ms var(--pcs-ease) both;
}
.aw-grabber {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  height: 10px;
}
.aw-grabber-bar {
  width: 36px;
  height: 5px;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-separator);
}
.aw-sheet-head {
  display: flex;
  flex: none;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 8px 24px 16px;
}
.aw-sheet-heading {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.aw-sheet-eyebrow {
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-sheet-title {
  color: var(--pcs-label);
  font-size: var(--pcs-text-title);
  font-weight: 700;
  letter-spacing: var(--pcs-tracking-heading);
  line-height: var(--pcs-leading-heading);
  overflow-wrap: break-word;
}
.aw-icon-btn {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--pcs-radius-pill);
  color: var(--pcs-label-secondary);
  transition: transform 200ms var(--pcs-ease);
}
.aw-icon-btn:active {
  transform: scale(0.97);
}
.aw-sheet-body {
  flex: 1;
  min-height: 0;
  padding: 0 24px 24px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}
.aw-sheet-body > .aw-flags {
  margin-bottom: 16px;
}
.aw-sheet-body:focus-visible {
  outline-offset: -3px;
}
.aw-detail-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
}
.aw-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  padding: 0 10px;
  border-radius: var(--pcs-radius-pill);
  background: var(--pcs-fill);
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.aw-fields {
  display: flex;
  flex-direction: column;
}
.aw-field {
  position: relative;
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr);
  align-items: baseline;
  gap: 16px;
  padding: 12px;
}
.aw-field + .aw-field::before {
  content: "";
  position: absolute;
  top: 0;
  right: 12px;
  left: 12px;
  height: 0.5px;
  background: var(--pcs-separator);
}
.aw-field dt {
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  line-height: var(--pcs-leading-body);
}
.aw-field dd {
  min-width: 0;
  color: var(--pcs-label);
  font-size: var(--pcs-text-subheadline);
  line-height: var(--pcs-leading-body);
  overflow-wrap: break-word;
}
.aw-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 44px;
  margin: 0 -4px;
  padding: 0 4px;
  border-radius: 8px;
  color: var(--pcs-accent);
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  overflow-wrap: anywhere;
}
.aw-link:active {
  opacity: 0.72;
}
.aw-subhead {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 24px 0 8px;
  color: var(--pcs-label);
  font-size: var(--pcs-text-headline);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-subhead-count {
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  font-weight: 600;
}
.aw-task-list {
  padding: 8px;
}
.aw-task-row {
  position: relative;
  padding: 12px;
  border-radius: var(--pcs-radius-inner);
}
.aw-task-row + .aw-task-row::before {
  content: "";
  position: absolute;
  top: 0;
  right: 12px;
  left: 12px;
  height: 0.5px;
  background: var(--pcs-separator);
}
.aw-task-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.aw-task-role {
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: var(--pcs-leading-heading);
}
.aw-task-status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
}
.aw-task-subject {
  margin-top: 8px;
  color: var(--pcs-label);
  font-size: var(--pcs-text-subheadline);
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: break-word;
}
.aw-task-desc {
  margin-top: 8px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-footnote);
  line-height: var(--pcs-leading-body);
  overflow-wrap: break-word;
}
.aw-task-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 8px;
  color: var(--pcs-label-secondary);
  font-size: var(--pcs-text-caption);
  line-height: 1.35;
}
.aw-sheet-foot {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  padding: 16px 24px calc(16px + env(safe-area-inset-bottom, 0px));
  border-top: 0.5px solid var(--pcs-hairline);
  background: var(--pcs-surface);
}

.aw-inspector {
  position: absolute;
  top: calc(var(--pcs-nav-height) + 8px);
  right: var(--pcs-gutter);
  bottom: 16px;
  z-index: 40;
  display: flex;
  flex-direction: column;
  width: 380px;
  max-width: calc(100% - 2 * var(--pcs-gutter));
  overflow: hidden;
  border: 0.5px solid var(--pcs-separator);
  border-radius: var(--pcs-radius-group);
  background: var(--pcs-surface);
  box-shadow: var(--pcs-shadow-inspector);
  animation: aw-inspector-in 200ms var(--pcs-ease) both;
}
.aw-inspector .aw-sheet-head {
  gap: 12px;
  padding: 16px 16px 16px;
}
.aw-inspector .aw-sheet-title {
  font-size: 24px;
}
.aw-inspector .aw-sheet-body {
  padding: 0 16px 16px;
}
.aw-inspector .aw-sheet-foot {
  padding: 16px 16px;
}
.aw-inspector .aw-field {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
  padding: 12px;
}

@media (hover: hover) {
  .aw-btn:hover {
    background: var(--pcs-fill-hover);
  }
  .aw-btn-primary:hover {
    background: color-mix(in srgb, var(--pcs-accent) 88%, var(--pcs-label));
  }
  .aw-seg-btn[aria-pressed="false"]:hover {
    background: var(--pcs-fill);
  }
  .aw-card:hover {
    background: var(--pcs-fill-hover);
  }
  .aw-list-row:hover {
    background: var(--pcs-fill-hover);
  }
  .aw-card:hover .aw-priority,
  .aw-card:hover .aw-task-chip,
  .aw-list-row:hover .aw-priority {
    background: var(--pcs-surface);
  }
  .aw-switch:hover {
    background: var(--pcs-fill);
  }
  .aw-icon-btn:hover {
    background: var(--pcs-fill);
  }
  .aw-link:hover {
    background: var(--pcs-fill);
    text-decoration: none;
  }
}
.aw-card:active,
.aw-list-row:active {
  background: var(--pcs-fill-active);
}
.aw-card:active .aw-priority,
.aw-card:active .aw-task-chip,
.aw-list-row:active .aw-priority {
  background: var(--pcs-surface);
}

@media (max-width: 640px) {
  .aw-refresh-label {
    display: none;
  }
  .aw-btn-refresh {
    width: 44px;
    padding: 0;
  }
  .aw-nav-title {
    display: none;
  }
}
@media (max-width: 360px) {
  .aw-brand-name {
    display: none;
  }
}

@media (max-height: 560px) {
  .aw-sheet {
    max-height: calc(100vh - 16px);
  }
}

@container (max-width: 1000px) {
  .aw-lanes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@container (max-width: 800px) {
  .aw-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .aw-metric:nth-child(n + 3)::after {
    content: "";
    position: absolute;
    top: 0;
    right: 16px;
    left: 16px;
    height: 0.5px;
    background: var(--pcs-separator);
  }
  .aw-hero {
    flex-direction: column;
    gap: 16px;
  }
  .aw-hero-meta {
    align-items: flex-start;
    max-width: 100%;
    padding-top: 0;
  }
  .aw-meta-line {
    justify-content: flex-start;
  }
}
@container (max-width: 900px) {
  .aw-lower {
    grid-template-columns: minmax(0, 1fr);
    gap: 32px;
  }
}
@container (max-width: 600px) {
  .aw-agent-metrics {
    flex-basis: 100%;
    justify-content: flex-start;
    max-width: none;
    padding-left: 48px;
    text-align: left;
  }
}
@container (max-width: 600px) {
  .aw-agent-row {
    flex-wrap: wrap;
  }
  .aw-section-note {
    flex-basis: 100%;
    margin-left: 0;
  }
  .aw-card {
    padding: 16px;
  }
  .aw-empty {
    padding: 32px 16px;
  }
}
@container (max-width: 560px) {
  .aw-lanes {
    grid-template-columns: minmax(0, 1fr);
  }
  .aw-list-row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas:
      "priority status chevron"
      "main main main";
    align-items: center;
    gap: 8px;
  }
  .aw-list-row > .aw-priority {
    grid-area: priority;
  }
  .aw-list-row > .aw-list-main {
    grid-area: main;
  }
  .aw-list-row > .aw-list-status {
    grid-area: status;
    justify-self: end;
    margin-left: 0;
  }
  .aw-list-row > svg {
    grid-area: chevron;
  }
}
@container (max-width: 320px) {
  .aw-metrics {
    grid-template-columns: minmax(0, 1fr);
  }
  .aw-metric + .aw-metric::after {
    content: "";
    position: absolute;
    top: 0;
    right: 16px;
    left: 16px;
    height: 0.5px;
    background: var(--pcs-separator);
  }
}

@media (min-width: 1800px) {
  .aw-content {
    max-width: 1432px;
  }
  .aw-nav-inner {
    max-width: 1432px;
  }
  .aw-body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 280px;
    align-items: start;
    gap: var(--pcs-space-4);
  }
  .aw-body > .aw-lower {
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--pcs-space-4);
    margin-top: 0;
    position: sticky;
    /* Sticky insets resolve against the scroll content box, which already
       starts below the nav plus its 24px gap; 0 pins the rail there. */
    top: 0;
    max-height: calc(100vh - var(--dsh-windows-titlebar-height, 0px) - var(--pcs-nav-height) - 40px);
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }
  .aw-skel-rail {
    display: flex;
    flex-direction: column;
    gap: var(--pcs-space-4);
    min-width: 0;
  }
  .aw-skel-rail-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 8px;
  }
  .aw-skel-rail-row {
    height: 44px;
    border-radius: var(--pcs-radius-inner);
  }
}

@media (max-width: 560px) {
  .aw-sheet {
    width: 100%;
    max-height: 92vh;
  }
  .aw-sheet-head {
    padding: 8px 16px 16px;
  }
  .aw-sheet-body {
    padding: 0 16px 24px;
  }
  .aw-sheet-foot {
    padding: 16px 16px calc(16px + env(safe-area-inset-bottom, 0px));
  }
  .aw-sheet-foot .aw-btn {
    flex: 1;
  }
  .aw-field {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    padding: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .aw-page *,
  .aw-page *::before,
  .aw-page *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: 0.001ms !important;
  }
  .aw-live-dot,
  .aw-spin,
  .aw-skel {
    animation: none !important;
  }
  .aw-btn:active,
  .aw-seg-btn:active,
  .aw-switch:active,
  .aw-icon-btn:active {
    transform: none;
  }
}
@media (prefers-reduced-transparency: reduce) {
  .aw-nav::before {
    background: var(--pcs-surface);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    opacity: 1;
  }
}

@keyframes aw-pulse {
  0%, 100% { opacity: 0.35; }
  50% { opacity: 1; }
}
@keyframes aw-spin {
  to { transform: rotate(360deg); }
}
@keyframes aw-skel-pulse {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}
@keyframes aw-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes aw-fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}
@keyframes aw-sheet-in {
  from { opacity: 0; transform: translateY(32px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes aw-sheet-out {
  from { opacity: 1; transform: translateY(0); }
  to { opacity: 0; transform: translateY(32px); }
}
@keyframes aw-inspector-in {
  from { opacity: 0; transform: translateX(12px); }
  to { opacity: 1; transform: translateX(0); }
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
    /** Ascending display rank for agent rows; terminal rows share the last rank. */
    const AGENT_SORT_RANK = { running: 0, stuck: 1, inactive: 2, completed: 3, failed: 3 };
    /** Context occupancy thresholds, compared against the rounded percentage. */
    const CONTEXT_WARN_PERCENT = 75;
    const CONTEXT_DANGER_PERCENT = 90;
    /** Host reading warning threshold, compared against the shown percentage. */
    const HOST_WARN_PERCENT = 85;
    /** Placeholder counts for the loading skeleton: four metrics and four lanes. */
    const SKELETON_METRICS = [0, 1, 2, 3];
    const SKELETON_LANES = [0, 1, 2, 3];
    /** Viewport query for the overlay inspector; below it the modal sheet stays. */
    const INSPECTOR_QUERY = '(min-width: 1100px)';
    /** Placeholder groups and rows for the wide-layout rail skeleton. */
    const SKELETON_RAIL = [0, 1];
    const SKELETON_RAIL_ROWS = [0, 1, 2, 3];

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
     * Order agent rows for display: running, stuck, inactive, then terminal rows.
     * @param {object[]} agents - normalized agent rows.
     * @returns {object[]} a new array; equal ranks keep the incoming order.
     */
    function sortAgents(agents) {
      return agents.slice().sort((left, right) => (
        (AGENT_SORT_RANK[left.status] ?? 2) - (AGENT_SORT_RANK[right.status] ?? 2)
      ));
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
     * SF Symbols-style line icons drawn with a 1.5px stroke.
     * Each entry lists the SVG primitives that compose the glyph.
     */
    const ICONS = {
      board: [
        ['rect', { x: 4, y: 5, width: 16, height: 14, rx: 3 }],
        ['path', { d: 'M9.5 5v14M14.5 5v14' }],
      ],
      refresh: [
        ['path', { d: 'M20 11a8 8 0 0 0-14.2-4.8L4 8' }],
        ['path', { d: 'M4 4v4h4' }],
        ['path', { d: 'M4 13a8 8 0 0 0 14.2 4.8L20 16' }],
        ['path', { d: 'M20 20v-4h-4' }],
      ],
      info: [
        ['circle', { cx: 12, cy: 12, r: 8.5 }],
        ['path', { d: 'M12 11v5' }],
        ['path', { d: 'M12 7.75h.01' }],
      ],
      warning: [
        ['path', { d: 'M12 3.8 21 19.5H3L12 3.8Z' }],
        ['path', { d: 'M12 9.5v4.5' }],
        ['path', { d: 'M12 17h.01' }],
      ],
      close: [
        ['path', { d: 'm6.5 6.5 11 11M17.5 6.5l-11 11' }],
      ],
      clock: [
        ['circle', { cx: 12, cy: 12, r: 8.5 }],
        ['path', { d: 'M12 7.5V12l3 2' }],
      ],
      plan: [
        ['path', { d: 'M8 7h11M8 12h11M8 17h7' }],
        ['path', { d: 'M4 7h.01M4 12h.01M4 17h.01' }],
      ],
      arrowUpRight: [
        ['path', { d: 'M7 17 17 7M9 7h8v8' }],
      ],
      chevronRight: [
        ['path', { d: 'm9 6 6 6-6 6' }],
      ],
      inbox: [
        ['path', { d: 'M4 13.5 6.5 5h11L20 13.5' }],
        ['path', { d: 'M4 13.5V18a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 18v-4.5h-5l-1 2h-4l-1-2H4Z' }],
      ],
      design: [
        ['path', { d: 'm4 20 1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1Z' }],
        ['path', { d: 'm14.5 6.5 3 3' }],
      ],
      code: [
        ['path', { d: 'm8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5M13.5 5.5l-3 13' }],
      ],
      docs: [
        ['path', { d: 'M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1-1.5Z' }],
        ['path', { d: 'M14 3.5V8h4M9 12h6M9 15.5h6' }],
      ],
      review: [
        ['circle', { cx: 10.5, cy: 10.5, r: 6 }],
        ['path', { d: 'm15 15 4.5 4.5' }],
      ],
      person: [
        ['circle', { cx: 12, cy: 8, r: 3.2 }],
        ['path', { d: 'M5.5 19.5c.7-3.2 3-4.8 6.5-4.8s5.8 1.6 6.5 4.8' }],
      ],
      cpu: [
        ['rect', { x: 7, y: 7, width: 10, height: 10, rx: 2.5 }],
        ['path', { d: 'M9.5 3.5V7M14.5 3.5V7M9.5 17v3.5M14.5 17v3.5M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5' }],
      ],
      memory: [
        ['rect', { x: 3.5, y: 6, width: 17, height: 12, rx: 2.5 }],
        ['path', { d: 'M7 10h10M7 14h7' }],
      ],
      disk: [
        ['rect', { x: 4, y: 5, width: 16, height: 14, rx: 3 }],
        ['path', { d: 'M4 14h16' }],
        ['path', { d: 'M8 16.5h.01M14 16.5h3' }],
      ],
    };

    const ROLE_ICONS = {
      roleDesign: 'design',
      roleCode: 'code',
      roleDocs: 'docs',
      roleReview: 'review',
    };
    const ITEM_STATUS_TONES = {
      running: 'run',
      awaiting: 'warn',
      done: 'ok',
      failed: 'error',
    };
    const AGENT_STATUS_TONES = {
      running: 'run',
      stuck: 'warn',
      completed: 'ok',
      failed: 'error',
    };

    /**
     * Render one line icon.
     * @param {{name: string, size?: number}} props - icon glyph and pixel size.
     * @returns {object} SVG element.
     */
    function Icon({ name, size = 20 }) {
      const parts = ICONS[name] ?? ICONS.info;
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      }, parts.map(([tag, attributes], index) => h(tag, { key: index, ...attributes })));
    }

    /**
     * Render the toolbar icon.
     * @param {{size: number, active: boolean}} props - sidebar icon props.
     * @returns {object} SVG element.
     */
    function WorkbenchIcon({ size }) {
      return h(Icon, { name: 'board', size: size ?? 20 });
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
      const [sheetClosing, setSheetClosing] = useState(false);
      const [inspectorMode, setInspectorMode] = useState(() => (
        typeof window.matchMedia === 'function' && window.matchMedia(INSPECTOR_QUERY).matches
      ));
      const [view, setView] = useState('board');
      const [refreshTick, setRefreshTick] = useState(0);
      const [refreshing, setRefreshing] = useState(false);
      const [navScrolled, setNavScrolled] = useState(false);
      const [navTitleShown, setNavTitleShown] = useState(false);
      const closeRef = useRef(null);
      const sheetRef = useRef(null);
      const navRef = useRef(null);
      const scrollRef = useRef(null);
      const heroTitleRef = useRef(null);
      const triggerRef = useRef(null);
      const triggerIdRef = useRef(null);
      const detailBodyRef = useRef(null);
      const closeTimerRef = useRef(null);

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
            const message = messageOf(error, 'request failed');
            setHostError(message === 'Failed to fetch' ? t('networkError') : message);
          }
        };
        // A manual refresh against the local Host can finish in a few
        // milliseconds; keep the spinner visible long enough to read.
        const startedAt = Date.now();
        void load().finally(async () => {
          const elapsed = Date.now() - startedAt;
          if (refreshTick > 0 && elapsed < 320) {
            await new Promise(resolve => setTimeout(resolve, 320 - elapsed));
          }
          if (disposed) return;
          timer = setInterval(load, 30_000);
          setRefreshing(false);
        });
        return () => {
          disposed = true;
          if (timer !== null) clearInterval(timer);
          controller?.abort();
        };
      }, [refreshTick]);

      useEffect(() => () => {
        if (closeTimerRef.current !== null) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      }, []);

      useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined;
        const query = window.matchMedia(INSPECTOR_QUERY);
        const onChange = (event) => setInspectorMode(event.matches);
        setInspectorMode(query.matches);
        query.addEventListener('change', onChange);
        return () => query.removeEventListener('change', onChange);
      }, []);

      const refresh = () => {
        if (refreshing) return;
        setNow(Date.now());
        setRefreshing(true);
        setRefreshTick(value => value + 1);
      };

      const openDetail = (id, trigger) => {
        if (closeTimerRef.current !== null) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
        triggerRef.current = trigger ?? null;
        triggerIdRef.current = id;
        if (inspectorMode && selectedId === id) {
          setSheetClosing(false);
          setSelectedId(null);
          return;
        }
        setSheetClosing(false);
        setSelectedId(id);
      };

      const closeDetail = () => {
        if (selectedId === null || sheetClosing) return;
        if (inspectorMode) {
          setSelectedId(null);
          return;
        }
        setSheetClosing(true);
        const reduced = typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        closeTimerRef.current = window.setTimeout(() => {
          closeTimerRef.current = null;
          setSelectedId(null);
          setSheetClosing(false);
        }, reduced ? 0 : 220);
      };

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
      const demoCount = Array.isArray(hostState?.demo?.workItems) ? hostState.demo.workItems.length : 0;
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
      // Sort for display only; owner lookup keeps the incoming agent order.
      const sortedAgents = sortAgents(agents);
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
      const detailOpen = selectedView !== undefined;
      const isSheet = detailOpen && !inspectorMode;
      useEffect(() => {
        if (!inspectorMode || !detailOpen) return undefined;
        const scroller = scrollRef.current;
        const inspector = sheetRef.current;
        if (scroller === null || inspector === null) return undefined;
        let frame = 0;
        let observer = null;
        const covered = new Set();
        const apply = () => {
          frame = 0;
          // The inspector overlays its horizontal band for the whole scrolling
          // content, so a control whose horizontal span lies entirely inside
          // that band is unreachable while the inspector is open (even when it
          // is currently scrolled out of view). Controls that peek out to the
          // left, like the 4th lane at 1800, stay interactive. Offsets are used
          // because the entry animation's translateX would shift the rect.
          const parent = inspector.offsetParent;
          const origin = parent === null ? null : parent.getBoundingClientRect();
          const own = inspector.getBoundingClientRect();
          const bandLeft = origin === null ? own.left : origin.left + inspector.offsetLeft;
          const bandRight = origin === null ? own.right : origin.left + inspector.offsetLeft + inspector.offsetWidth;
          const next = new Set();
          // The rail is included because Chrome puts scrollable regions in the
          // tab order; at 1800/1920 the covered rail would otherwise take focus.
          const controls = scroller.querySelectorAll(
            'button, a[href], [tabindex]:not([tabindex="-1"]), .aw-lower',
          );
          for (const element of controls) {
            if (element.hasAttribute('inert') && element.getAttribute('data-inspector-covered') !== 'true') continue;
            const rect = element.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            if (rect.left >= bandLeft - 1 && rect.right <= bandRight + 1) {
              next.add(element);
            }
          }
          for (const element of covered) {
            if (next.has(element)) continue;
            element.removeAttribute('inert');
            element.removeAttribute('data-inspector-covered');
            covered.delete(element);
          }
          for (const element of next) {
            if (covered.has(element)) continue;
            element.setAttribute('data-inspector-covered', 'true');
            element.setAttribute('inert', '');
            covered.add(element);
          }
        };
        const schedule = () => {
          if (frame !== 0) return;
          frame = requestAnimationFrame(apply);
        };
        apply();
        scroller.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        if (typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(schedule);
          observer.observe(inspector);
          observer.observe(scroller);
          if (scroller.firstElementChild !== null) observer.observe(scroller.firstElementChild);
        }
        return () => {
          if (frame !== 0) cancelAnimationFrame(frame);
          observer?.disconnect();
          scroller.removeEventListener('scroll', schedule);
          window.removeEventListener('resize', schedule);
          for (const element of covered) {
            element.removeAttribute('inert');
            element.removeAttribute('data-inspector-covered');
          }
          covered.clear();
        };
      }, [inspectorMode, detailOpen, sheetClosing, rootId, view, items.length, showingDemo]);
      useEffect(() => {
        if (!detailOpen || sheetClosing) return undefined;
        // Focus the close button only when the detail opens or changes shell; a
        // closing sheet must not pull focus back before it returns to the trigger.
        const frame = requestAnimationFrame(() => closeRef.current?.focus());
        return () => cancelAnimationFrame(frame);
      }, [detailOpen, inspectorMode]);
      useEffect(() => {
        if (!detailOpen) return undefined;
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            closeDetail();
            return;
          }
          if (inspectorMode || event.key !== 'Tab') return;
          const sheet = sheetRef.current;
          if (!sheet) return;
          const focusable = Array.from(sheet.querySelectorAll(
            'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
          ));
          if (focusable.length === 0) return;
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (!sheet.contains(document.activeElement)) {
            event.preventDefault();
            (event.shiftKey ? last : first).focus();
            return;
          }
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
      }, [detailOpen, inspectorMode, sheetClosing]);
      useEffect(() => {
        const elements = [navRef.current, scrollRef.current].filter(Boolean);
        for (const element of elements) {
          if (isSheet) {
            element.setAttribute('inert', '');
            element.setAttribute('aria-hidden', 'true');
          } else {
            element.removeAttribute('inert');
            element.removeAttribute('aria-hidden');
          }
        }
        return () => {
          for (const element of elements) {
            element.removeAttribute('inert');
            element.removeAttribute('aria-hidden');
          }
        };
      }, [isSheet]);
      useEffect(() => {
        if (detailOpen) return;
        const trigger = triggerRef.current;
        const id = triggerIdRef.current;
        triggerRef.current = null;
        triggerIdRef.current = null;
        if (trigger && trigger.isConnected) {
          trigger.focus();
          return;
        }
        if (id === null) return;
        const match = Array.from(document.querySelectorAll('.aw-page [data-item]'))
          .find(element => element.getAttribute('data-item') === id);
        if (match) match.focus();
      }, [detailOpen]);
      useEffect(() => {
        if (selectedView !== undefined || selectedId === null) return;
        if (closeTimerRef.current !== null) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
        setSelectedId(null);
        setSheetClosing(false);
      }, [selectedView, selectedId]);
      useEffect(() => {
        if (selectedId === null) return;
        const body = detailBodyRef.current;
        if (body !== null) body.scrollTop = 0;
      }, [selectedId]);
      const rootRow = rootId ? state.byId?.[rootId] : undefined;
      const full = rootId ? state.projectionsBySession?.[rootId]?.values : undefined;
      const todos = Array.isArray(full?.todos) ? full.todos : [];
      const doneTodos = todos.filter(todo => todo.status === 'completed').length;
      const activeTodos = todos.filter(todo => todo.status === 'in_progress');
      const currentTodo = activeTodos[0] ?? todos.find(todo => todo.status === 'pending');
      const planActive = full?.plan?.active === true;
      const planLabel = todos.length > 0
        ? t('planProgress', { done: doneTodos, total: todos.length })
        : (planActive ? t('planMode') : undefined);
      const planTitle = todos.length > 0
        ? (currentTodo?.content
          ? (activeTodos.length > 1
            ? `${currentTodo.content} · ${t('planMoreActive', { count: activeTodos.length - 1 })}`
            : currentTodo.content)
          : planLabel)
        : planLabel;
      const planPercent = todos.length > 0 ? Math.round((100 * doneTodos) / todos.length) : null;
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
      const hostMetrics = [];
      if (host !== undefined) {
        const cpuPercent = typeof host.cpuPercent === 'number' && Number.isFinite(host.cpuPercent)
          ? host.cpuPercent
          : null;
        const memoryUsed = host.memoryBytes?.usedBytes;
        const memoryTotal = host.memoryBytes?.totalBytes;
        const memoryPercent = typeof memoryUsed === 'number' && typeof memoryTotal === 'number' && memoryTotal > 0
          ? 100 * memoryUsed / memoryTotal
          : null;
        const diskUsed = host.disk?.usedBytes;
        const diskTotal = host.disk?.totalBytes;
        const diskPercent = typeof diskUsed === 'number' && typeof diskTotal === 'number' && diskTotal > 0
          ? 100 * diskUsed / diskTotal
          : null;
        const clamp = value => (value === null ? null : Math.max(0, Math.min(100, value)));
        const unknown = t('hostValueUnknown');
        const rowOf = (key, icon, label, main, sub, rawPercent, shownPercent) => ({
          key,
          icon,
          label,
          main,
          sub,
          title: sub === null ? `${label} ${main}` : `${label} ${main} · ${sub}`,
          percent: clamp(rawPercent),
          tone: shownPercent !== null && shownPercent > HOST_WARN_PERCENT ? 'warn' : undefined,
        });
        const cpuShown = cpuPercent === null ? null : Number(cpuPercent.toFixed(1));
        const cpuMain = cpuShown === null ? unknown : `${cpuPercent.toFixed(1)}%`;
        const memoryShown = memoryPercent === null ? null : Math.round(memoryPercent);
        const memoryMain = memoryShown === null ? unknown : `${memoryShown}%`;
        const memorySub = memoryShown === null
          ? null
          : `${formatBytes(memoryUsed, t)} / ${formatBytes(memoryTotal, t)}`;
        const diskShown = diskPercent === null ? null : Math.round(diskPercent);
        const diskMain = diskShown === null ? unknown : `${diskShown}%`;
        const diskSub = diskShown === null
          ? null
          : `${formatBytes(diskUsed, t)} / ${formatBytes(diskTotal, t)}`;
        hostMetrics.push(
          rowOf('cpu', 'cpu', t('hostCpu'), cpuMain, null, cpuPercent, cpuShown),
          rowOf('memory', 'memory', t('hostMemory'), memoryMain, memorySub, memoryPercent, memoryShown),
          rowOf('disk', 'disk', t('hostDisk'), diskMain, diskSub, diskPercent, diskShown),
        );
      }
      const runningItems = items.filter(item => item.status === 'running').length;
      const awaitingItems = items.filter(item => item.status === 'awaiting').length;
      const runningTasks = tasks.filter(task => task.status === 'in_progress').length;
      const runningAgents = agents.filter(agent => agent.status === 'running').length;
      const stuckAgents = agents.filter(agent => agent.status === 'stuck').length;
      const runningNote = runningTasks > 0
        ? t('metricRunningNote', { count: runningTasks })
        : t('metricRunningNone');
      const awaitingNote = awaitingItems > 0
        ? t('metricAwaitingNote')
        : t('metricAwaitingNone');
      const agentsNote = runningAgents > 0
        ? (stuckAgents > 0
          ? t('metricAgentsStuck', { running: runningAgents, stuck: stuckAgents })
          : t('metricAgentsNote', { count: runningAgents }))
        : (stuckAgents > 0
          ? t('metricAgentsStuckOnly', { count: stuckAgents })
          : t('metricAgentsNone'));
      const contextNote = pressurePercent === null
        ? t('metricContextUnknown')
        : t('metricContextNote');
      const notices = [];
      if (demoAvailable && realItems.length === 0 && projectionError === null) {
        notices.push({
          key: 'demo',
          kind: 'demo',
          text: showDemo ? t('demoBanner', { count: demoCount }) : t('demoHiddenBanner'),
          toggle: true,
        });
      }
      if (hostError !== null) {
        notices.push({
          key: 'host',
          kind: 'error',
          text: t('loadFailed', { message: hostError }),
          retry: true,
        });
      }
      if (hostState?.fakeJira?.ok === false) {
        notices.push({
          key: 'jira',
          kind: 'error',
          text: t('fakeJiraFailed', { message: messageOf(hostState.fakeJira.error, 'error') }),
          retry: true,
        });
      }
      if (projectionError !== null) {
        const raw = messageOf(projectionError, '');
        notices.push({
          key: 'index',
          kind: 'error',
          text: raw.length > 0 ? t('indexFailed', { message: raw }) : t('indexFailedUnknown'),
        });
      }
      const hostPending = hostState === null && hostError === null;
      const heartbeatReady = hostState !== null;
      const loading = items.length === 0
        && projectionError === null
        && (state.phase === 'pending' || hostPending);
      // Session-list arrival, not host readings, decides whether the root title is known.
      const titlePending = root === undefined && state.phase === 'pending';
      const compactTitle = root?.displayTitle ?? (state.phase === 'ready' ? t('noTeam') : undefined);
      const heroMetaPending = loading && !heartbeatReady && !planLabel;

      useEffect(() => {
        const scroller = scrollRef.current;
        const nav = navRef.current;
        if (scroller === null || nav === null) return undefined;
        let frame = 0;
        const measure = () => {
          frame = 0;
          const title = heroTitleRef.current;
          setNavScrolled(scroller.scrollTop > 8);
          setNavTitleShown(title !== null
            && title.getBoundingClientRect().bottom <= nav.getBoundingClientRect().bottom + 8);
        };
        const schedule = () => {
          if (frame !== 0) return;
          frame = requestAnimationFrame(measure);
        };
        schedule();
        let observer = null;
        if (typeof ResizeObserver === 'function') {
          observer = new ResizeObserver(schedule);
          observer.observe(scroller);
          if (scroller.firstElementChild !== null) observer.observe(scroller.firstElementChild);
          if (heroTitleRef.current !== null) observer.observe(heroTitleRef.current);
        }
        scroller.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        return () => {
          if (frame !== 0) cancelAnimationFrame(frame);
          observer?.disconnect();
          scroller.removeEventListener('scroll', schedule);
          window.removeEventListener('resize', schedule);
        };
      }, [titlePending, rootId, root?.displayTitle, loading]);

      const taskChipTone = (taskView) => {
        if (taskView.task.status === 'completed') return 'ok';
        if (taskView.stuck) return 'warn';
        if (taskView.task.status === 'in_progress') return 'run';
        if (taskView.task.status === 'failed') return 'error';
        return undefined;
      };

      const laneItems = (lane) => items
        .filter(item => lane.statuses.includes(item.status))
        .map(item => itemViews.get(item.id))
        .filter(Boolean)
        .sort((left, right) => {
          const rank = { P0: 0, P1: 1, P2: 2, P3: 3 };
          const byPriority = (rank[left.item.priority] ?? 9) - (rank[right.item.priority] ?? 9);
          if (byPriority !== 0) return byPriority;
          return Date.parse(left.item.capturedAt) - Date.parse(right.item.capturedAt);
        });

      const sourceLabelOf = item => `${item.source?.system ?? ''}:${item.source?.key ?? ''}`;

      const renderCard = (view) => {
        const { item, tasks: itemTasks, flags } = view;
        return h('button', {
          key: item.id,
          type: 'button',
          className: 'aw-card',
          'data-item': item.id,
          'aria-haspopup': 'dialog',
          'aria-expanded': selectedId === item.id ? 'true' : 'false',
          onClick: (event) => openDetail(item.id, event.currentTarget),
        },
        h('div', { className: 'aw-card-top' },
          h('span', { className: 'aw-priority', 'data-priority': item.priority },
            h('span', { className: 'aw-priority-dot' }),
            item.priority),
          h('span', { className: 'aw-source-id', title: item.source?.url }, sourceLabelOf(item))),
        h('div', { className: 'aw-card-title', title: item.title }, item.title),
        flags.length > 0 && h('div', { className: 'aw-flags' },
          flags.map(flag => h('span', {
            key: flag.key,
            className: 'aw-flag',
            'data-tone': flag.tone,
          }, h(Icon, { name: 'warning', size: 13 }), t(flag.key)))),
        itemTasks.length > 0 && h('div', { className: 'aw-task-chips' },
          itemTasks.map((taskView) => {
            const tone = taskChipTone(taskView);
            return h('span', {
              key: taskView.task.id,
              className: 'aw-task-chip',
              'data-tone': tone,
              title: taskView.task.subject,
            },
            h('span', { className: 'aw-dot', 'data-tone': tone }),
            `${t(taskView.roleKey || 'roleSubagent')} · ${t(taskView.statusKey)}`);
          })));
      };

      const renderListRow = (view) => {
        const { item, tasks: itemTasks, flags } = view;
        const statusLabel = t(ITEM_STATUS_KEYS[item.status] ?? 'statusCaptured');
        const tone = ITEM_STATUS_TONES[item.status];
        return h('button', {
          key: item.id,
          type: 'button',
          className: 'aw-list-row',
          'data-item': item.id,
          'aria-haspopup': 'dialog',
          'aria-expanded': selectedId === item.id ? 'true' : 'false',
          onClick: (event) => openDetail(item.id, event.currentTarget),
        },
        h('span', { className: 'aw-priority', 'data-priority': item.priority },
          h('span', { className: 'aw-priority-dot' }),
          item.priority),
        h('span', { className: 'aw-list-main' },
          h('span', { className: 'aw-list-title' }, item.title),
          h('span', { className: 'aw-list-meta' },
            h('span', { className: 'aw-source-id', title: item.source?.url }, sourceLabelOf(item)),
            h('span', null, t('tasksInline', { count: itemTasks.length })),
            flags.map(flag => h('span', {
              key: flag.key,
              className: 'aw-flag',
              'data-tone': flag.tone,
            }, h(Icon, { name: 'warning', size: 13 }), t(flag.key))))),
        h('span', { className: 'aw-list-status' },
          h('span', { className: 'aw-dot', 'data-tone': tone }),
          statusLabel),
        h(Icon, { name: 'chevronRight', size: 16 }));
      };

      const renderList = () => {
        if (items.length === 0) {
          return h('div', { className: 'aw-group aw-list-group' },
            h('div', { className: 'aw-group-empty' },
              h(Icon, { name: 'inbox', size: 18 }),
              t('boardEmptySummary')));
        }
        return h('div', { className: 'aw-group aw-list-group' }, LANES.map((lane) => {
          const laneItemsForLane = laneItems(lane);
          if (laneItemsForLane.length === 0) return null;
          return h('section', {
            key: lane.id,
            className: 'aw-list-section',
            'aria-labelledby': `aw-list-${lane.id}`,
          },
          h('h3', { id: `aw-list-${lane.id}`, className: 'aw-list-head' },
            h('span', null, t(lane.label)),
            h('span', null, String(laneItemsForLane.length))),
          laneItemsForLane.map(renderListRow));
        }));
      };

      const renderBoard = () => {
        if (items.length === 0 && projectionError === null) {
          return h('div', { className: 'aw-empty' },
            h('span', { className: 'aw-empty-icon' }, h(Icon, { name: 'inbox', size: 24 })),
            h('h2', { className: 'aw-empty-title' }, t('emptyTitle')),
            h('p', { className: 'aw-empty-text' }, t('emptyGuide')),
            demoAvailable && !showDemo && h('button', {
              type: 'button',
              className: 'aw-btn',
              onClick: () => setShowDemo(true),
            }, t('showDemoButton')));
        }
        if (view === 'list') return renderList();
        return h('div', { className: 'aw-lanes' },
          LANES.map((lane) => {
            const laneItemsForLane = laneItems(lane);
            return h('section', {
              key: lane.id,
              className: 'aw-lane',
              'data-lane': lane.id,
              'aria-labelledby': `aw-lane-${lane.id}`,
            },
            h('h3', { id: `aw-lane-${lane.id}`, className: 'aw-lane-head' },
              h('span', { className: 'aw-lane-title' },
                h('span', {
                  className: 'aw-dot',
                  'data-tone': lane.id === 'running'
                    ? 'run'
                    : (lane.id === 'awaiting' && laneItemsForLane.length > 0 ? 'warn' : undefined),
                }),
                t(lane.label)),
              h('span', { className: 'aw-lane-count' }, String(laneItemsForLane.length))),
            laneItemsForLane.length === 0
              ? h('p', { className: 'aw-lane-empty' }, t('laneEmpty'))
              : laneItemsForLane.map(renderCard));
          }));
      };

      const renderAgent = (agent) => {
        const roleKey = agent.roleKey || 'roleSubagent';
        const statusKey = AGENT_STATUS_KEYS[agent.status] ?? 'agentInactive';
        const tone = AGENT_STATUS_TONES[agent.status];
        const signals = [];
        if (typeof agent.wallMs === 'number' && Number.isFinite(agent.wallMs)) {
          signals.push(formatDuration(agent.wallMs, t));
        }
        if (typeof agent.turns === 'number' && Number.isFinite(agent.turns)) {
          signals.push(t('turns', { count: agent.turns }));
        }
        if (typeof agent.tokens === 'number' && Number.isFinite(agent.tokens)) {
          signals.push(t('tokens', { value: formatTokens(agent.tokens) }));
        }
        const subParts = [t(roleKey)];
        if (agent.lastActiveAt) subParts.push(`${t('lastActive')} ${relativeTime(agent.lastActiveAt, now, t)}`);
        return h('div', {
          key: agent.id,
          className: 'aw-agent-row',
          'data-agent': agent.id,
          'data-state': agent.status,
        },
        h('span', { className: 'aw-agent-icon' }, h(Icon, { name: ROLE_ICONS[roleKey] ?? 'person', size: 18 })),
        h('span', { className: 'aw-agent-main' },
          h('span', { className: 'aw-agent-top' },
            h('span', { className: 'aw-agent-name', title: agent.name }, agent.name),
            h('span', { className: 'aw-agent-status' },
              h('span', { className: 'aw-dot', 'data-tone': tone }),
              t(statusKey))),
          h('span', { className: 'aw-agent-sub' }, subParts.join(' · '))),
        signals.length > 0 && h('span', { className: 'aw-agent-metrics' },
          signals.map((signal, index) => h('span', { key: index }, signal))));
      };

      const renderHostRow = metric => h('div', {
        key: metric.key,
        className: 'aw-host-row',
        'data-tone': metric.tone,
        title: metric.title,
      },
      h('span', { className: 'aw-host-label' },
        h(Icon, { name: metric.icon, size: 16 }),
        metric.label),
      h('span', { className: 'aw-host-value' },
        h('span', { className: 'aw-host-value-main' }, metric.main),
        metric.sub !== null && h('span', { className: 'aw-host-value-sub' }, metric.sub)),
      h('span', { className: 'aw-host-bar', 'aria-hidden': 'true' },
        h('span', {
          className: 'aw-host-bar-fill',
          style: { width: metric.percent === null ? '0%' : `${metric.percent}%` },
        })));

      const renderTask = (taskView) => {
        const { task } = taskView;
        const tone = taskChipTone(taskView);
        return h('div', {
          key: task.id,
          className: 'aw-task-row',
          'data-task': task.id,
        },
        h('div', { className: 'aw-task-head' },
          h('span', { className: 'aw-task-role' }, t(taskView.roleKey || 'roleSubagent')),
          h('span', { className: 'aw-task-status' },
            h('span', { className: 'aw-dot', 'data-tone': tone }),
            t(taskView.statusKey))),
        h('div', { className: 'aw-task-subject' }, task.subject),
        task.description && h('p', { className: 'aw-task-desc' }, task.description),
        h('div', { className: 'aw-task-meta' },
          h('span', null, taskView.ownerName || t('noOwner')),
          taskView.lastActiveAt && h('span', null,
            `${t('lastActive')} ${relativeTime(taskView.lastActiveAt, now, t)}`),
          task.blockedBy?.length > 0 && h('span', null,
            `${t('blockedBy')} ${task.blockedBy.join(', ')}`)));
      };

      const renderDetail = () => {
        if (selectedView === undefined) return null;
        if (inspectorMode && sheetClosing) return null;
        const { item, tasks: itemTasks, flags } = selectedView;
        const statusLabel = t(ITEM_STATUS_KEYS[item.status] ?? 'statusCaptured');
        const tone = ITEM_STATUS_TONES[item.status];
        const sourceLabel = sourceLabelOf(item);
        const heading = h('div', { className: 'aw-sheet-head' },
          h('div', { className: 'aw-sheet-heading' },
            h('span', { className: 'aw-sheet-eyebrow' }, t('sheetKind')),
            h('h2', { id: 'aw-sheet-title', className: 'aw-sheet-title' }, item.title)),
          h('button', {
            ref: closeRef,
            type: 'button',
            className: 'aw-icon-btn',
            'aria-label': t('close'),
            onClick: closeDetail,
          }, h(Icon, { name: 'close', size: 20 })));
        const body = h('div', {
          ref: detailBodyRef,
          className: 'aw-sheet-body',
          role: 'region',
          'aria-label': t('sheetAria'),
          tabIndex: 0,
        },
          h('div', { className: 'aw-detail-tags' },
            h('span', { className: 'aw-tag' },
              h('span', { className: 'aw-priority-dot', 'data-priority': item.priority }),
              item.priority),
            h('span', { className: 'aw-tag' },
              h('span', { className: 'aw-dot', 'data-tone': tone }),
              statusLabel)),
          flags.length > 0 && h('div', { className: 'aw-flags' },
            flags.map(flag => h('span', {
              key: flag.key,
              className: 'aw-flag',
              'data-tone': flag.tone,
            }, h(Icon, { name: 'warning', size: 13 }), t(flag.key)))),
          h('div', { className: 'aw-group' },
            h('dl', { className: 'aw-fields' },
              h('div', { className: 'aw-field' },
                h('dt', null, t('source')),
                h('dd', null, item.source?.url
                  ? h('a', {
                    className: 'aw-link',
                    href: item.source.url,
                    target: '_blank',
                    rel: 'noreferrer',
                    title: t('openSource'),
                  }, sourceLabel, h(Icon, { name: 'arrowUpRight', size: 14 }))
                  : sourceLabel)),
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
                h('dd', null, String(item.revision ?? 1))))),
          h('h3', { className: 'aw-subhead' },
            t('tasks'),
            h('span', { className: 'aw-subhead-count' }, t('tasksCount', { count: itemTasks.length }))),
          itemTasks.length === 0
            ? h('div', { className: 'aw-group' },
              h('div', { className: 'aw-group-empty' },
                h(Icon, { name: 'inbox', size: 18 }),
                t('tasksEmpty')))
            : h('div', { className: 'aw-group aw-task-list' }, itemTasks.map(renderTask)));
        const foot = h('div', { className: 'aw-sheet-foot' },
          h('button', { type: 'button', className: 'aw-btn', onClick: closeDetail }, t('close')),
          item.source?.url && h('a', {
            className: 'aw-btn aw-btn-primary',
            href: item.source.url,
            target: '_blank',
            rel: 'noreferrer',
          }, h(Icon, { name: 'arrowUpRight', size: 16 }), t('openSource')));
        if (inspectorMode) {
          return h('aside', {
            ref: sheetRef,
            className: 'aw-inspector',
            role: 'dialog',
            'aria-labelledby': 'aw-sheet-title',
            'data-detail': 'inspector',
          }, heading, body, foot);
        }
        return h('div', { className: 'aw-sheet-layer' },
          h('div', {
            className: 'aw-scrim',
            'aria-hidden': 'true',
            'data-closing': sheetClosing ? 'true' : 'false',
            onClick: closeDetail,
          }),
          h('aside', {
            ref: sheetRef,
            className: 'aw-sheet',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': 'aw-sheet-title',
            'data-sheet': 'true',
            'data-closing': sheetClosing ? 'true' : 'false',
          },
          h('div', { className: 'aw-grabber', 'aria-hidden': 'true' },
            h('span', { className: 'aw-grabber-bar' })),
          heading, body, foot));
      };

      const renderNotice = (notice) => h('div', {
        key: notice.key,
        className: 'aw-notice',
        'data-kind': notice.kind,
        role: notice.kind === 'error' ? 'alert' : undefined,
      },
      h('span', { className: 'aw-notice-icon' },
        h(Icon, { name: notice.kind === 'demo' ? 'info' : 'warning', size: 18 })),
      h('span', { className: 'aw-notice-text' }, notice.text),
      h('span', { className: 'aw-notice-actions' },
        notice.toggle
          ? h('button', {
            type: 'button',
            className: 'aw-switch',
            role: 'switch',
            'aria-checked': showDemo ? 'true' : 'false',
            onClick: () => setShowDemo(value => !value),
          },
          h('span', null, t('demoSwitch')),
          h('span', { className: 'aw-switch-track', 'aria-hidden': 'true' },
            h('span', { className: 'aw-switch-thumb' })))
          : notice.retry && h('button', {
            type: 'button',
            className: 'aw-btn',
            onClick: refresh,
          }, t('retry'))));

      const contextTone = pressurePercent === null
        ? undefined
        : (pressurePercent > CONTEXT_DANGER_PERCENT
          ? 'danger'
          : (pressurePercent > CONTEXT_WARN_PERCENT ? 'warn' : undefined));
      const metrics = [
        {
          key: 'running',
          label: t('metricRunning'),
          value: String(runningItems),
          note: runningNote,
          tone: 'accent',
        },
        {
          key: 'awaiting',
          label: t('metricAwaiting'),
          value: String(awaitingItems),
          note: awaitingNote,
          tone: awaitingItems > 0 ? 'warn' : undefined,
        },
        {
          key: 'agents',
          label: t('metricAgents'),
          value: String(agents.length),
          note: agentsNote,
        },
        {
          key: 'context',
          label: t('metricContext'),
          value: pressurePercent === null ? t('contextUnknown') : String(pressurePercent),
          unit: pressurePercent === null ? null : t('contextUnit'),
          note: contextNote,
          tone: contextTone,
          valueTone: contextTone,
        },
      ];

      return h('div', {
        className: 'aw-page',
        'data-plugin': 'agent-workbench',
        'data-demo': showingDemo ? 'true' : 'false',
        'data-sheet': selectedView === undefined ? 'false' : 'true',
        'data-detail': selectedView === undefined ? 'false' : (inspectorMode ? 'inspector' : 'sheet'),
        'data-view': view,
        'data-thinking': rootRow?.running === true ? 'true' : 'false',
        'data-nav-scrolled': navScrolled ? 'true' : 'false',
        'data-nav-title': navTitleShown ? 'true' : 'false',
      },
      h('style', { dangerouslySetInnerHTML: { __html: CSS } }),
      h('nav', { ref: navRef, className: 'aw-nav', 'aria-label': t('toolbarAria') },
        h('div', { className: 'aw-nav-inner' },
          h('div', { className: 'aw-brand' },
            h('span', { className: 'aw-brand-mark' }, h(Icon, { name: 'board', size: 18 })),
            h('span', { className: 'aw-brand-name' }, t('brand'))),
          h('div', { className: 'aw-nav-center' },
            compactTitle && h('span', { className: 'aw-nav-title', 'aria-hidden': 'true' }, compactTitle)),
          h('div', { className: 'aw-nav-actions' },
            h('div', { className: 'aw-seg', 'data-view': view, role: 'group', 'aria-label': t('viewAria') },
              h('span', { className: 'aw-seg-thumb', 'aria-hidden': 'true' }),
              h('button', {
                type: 'button',
                className: 'aw-seg-btn',
                'aria-pressed': view === 'board' ? 'true' : 'false',
                onClick: () => setView('board'),
              }, t('viewBoard')),
              h('button', {
                type: 'button',
                className: 'aw-seg-btn',
                'aria-pressed': view === 'list' ? 'true' : 'false',
                onClick: () => setView('list'),
              }, t('viewList'))),
            h('button', {
              type: 'button',
              className: 'aw-btn aw-btn-refresh',
              onClick: refresh,
              'aria-label': t('refresh'),
              'aria-busy': refreshing ? 'true' : undefined,
              title: refreshing ? t('refreshing') : t('refreshAria'),
            },
            h('span', { className: refreshing ? 'aw-spin' : undefined },
              h(Icon, { name: 'refresh', size: 18 })),
            h('span', { className: 'aw-refresh-label' }, t('refresh')))))),
      h('div', { ref: scrollRef, className: 'aw-scroll' },
        h('main', { className: 'aw-content' },
          h('header', { className: 'aw-hero' },
            h('div', { className: titlePending ? 'aw-hero-main aw-hero-main--pending' : 'aw-hero-main' },
              h('p', { className: 'aw-eyebrow' }, t('brand')),
              h('h1', {
                ref: heroTitleRef,
                className: 'aw-title',
                title: root?.displayTitle ?? undefined,
                'aria-label': titlePending ? t('loading') : undefined,
              }, titlePending
                ? h('span', { className: 'aw-skel aw-skel-title', 'aria-hidden': 'true' })
                : (root?.displayTitle ?? t('noTeam'))),
              h('p', { className: 'aw-subtitle' }, t('descriptor'))),
            h('div', { className: 'aw-hero-meta' },
              rootRow?.running === true && h('span', { className: 'aw-live' },
                h('span', { className: 'aw-live-dot' }),
                t('thinking')),
              (heartbeatReady || planLabel)
                ? h('div', { className: 'aw-meta-line' },
                  heartbeatReady && h('span', { className: 'aw-meta-item' },
                    h(Icon, { name: 'clock', size: 16 }),
                    h('span', { className: 'aw-meta-text' }, heartbeatText)),
                  planLabel && h('span', { className: 'aw-meta-item aw-plan', title: planTitle },
                    h(Icon, { name: 'plan', size: 16 }),
                    h('span', { className: 'aw-meta-text' }, planLabel),
                    planPercent !== null && h('span', { className: 'aw-plan-rail', 'aria-hidden': 'true' },
                      h('span', { className: 'aw-plan-rail-fill', style: { width: `${planPercent}%` } })),
                    planTitle !== planLabel && h('span', { className: 'aw-sr-only' }, ` · ${planTitle}`)))
                : (heroMetaPending && h('span', { className: 'aw-skel aw-skel-meta', 'aria-hidden': 'true' })))),
          notices.length > 0 && h('div', { className: 'aw-notices' }, notices.map(renderNotice)),
          loading
            ? h('div', { className: 'aw-loading', role: 'status' },
              h('span', { className: 'aw-sr-only' }, t('loading')),
              h('div', { className: 'aw-skeleton', 'aria-hidden': 'true' },
                h('div', { className: 'aw-group aw-skel-overview' },
                  h('div', { className: 'aw-metrics' },
                    SKELETON_METRICS.map(index => h('div', { key: index, className: 'aw-metric' },
                      h('span', { className: 'aw-skel aw-skel-label' }),
                      h('span', { className: 'aw-skel aw-skel-value' }),
                      h('span', { className: 'aw-skel aw-skel-note' }))))),
                h('div', { className: 'aw-body' },
                  h('div', { className: 'aw-skel-board' },
                    h('div', { className: 'aw-skel-head' },
                      h('span', { className: 'aw-skel aw-skel-heading' }),
                      h('span', { className: 'aw-skel aw-skel-count' })),
                    h('div', { className: 'aw-lanes' },
                      SKELETON_LANES.map(index => h('div', { key: index, className: 'aw-skel-lane' },
                        h('div', { className: 'aw-lane-head' },
                          h('span', { className: 'aw-skel aw-skel-lane-title' }),
                          h('span', { className: 'aw-skel aw-skel-lane-count' })),
                        h('div', { className: 'aw-skel aw-skel-card' }),
                        h('div', { className: 'aw-skel aw-skel-card' }))))),
                  h('div', { className: 'aw-skel-rail' },
                    SKELETON_RAIL.map(group => h('div', { key: group, className: 'aw-group aw-skel-rail-group' },
                      SKELETON_RAIL_ROWS.map(index => h('span', { key: index, className: 'aw-skel aw-skel-rail-row' }))))))))
            : h(React.Fragment, null,
              h('section', { className: 'aw-overview', 'aria-label': t('overview') },
                h('div', { className: 'aw-group' },
                  h('div', { className: 'aw-metrics' },
                    metrics.map(metric => h('div', {
                      key: metric.key,
                      className: 'aw-metric',
                      'data-tone': metric.tone,
                      'data-value-tone': metric.valueTone,
                    },
                    h('span', { className: 'aw-metric-label' },
                      h('span', { className: 'aw-metric-dot' }),
                      metric.label),
                    h('span', { key: metric.value, className: 'aw-metric-value' },
                      metric.value,
                      metric.unit && h('span', { className: 'aw-metric-unit' }, metric.unit)),
                    h('span', { className: 'aw-metric-note' }, metric.note)))))),
              h('div', { className: 'aw-body' },
                h('section', { className: 'aw-section aw-board-section', 'aria-label': t('boardTitle') },
                  (items.length > 0 || projectionError !== null) && h('div', { className: 'aw-section-head' },
                    h('h2', { className: 'aw-section-title' }, t('boardTitle')),
                    h('span', { className: 'aw-section-count' }, t('itemCount', { count: items.length })),
                    showingDemo && h('span', { className: 'aw-demo-tag' }, t('demoSwitch'))),
                  h('div', { key: view, className: 'aw-view', 'data-view': view }, renderBoard())),
                h('div', { className: 'aw-lower' },
                  h('section', { className: 'aw-section', 'aria-labelledby': 'aw-agents-title' },
                    h('div', { className: 'aw-section-head' },
                      h('h2', { id: 'aw-agents-title', className: 'aw-section-title' }, t('agents')),
                      h('span', { className: 'aw-section-count' }, t('agentsCount', { count: agents.length })),
                      showingDemo && h('span', { className: 'aw-section-note' }, t('agentsDemo'))),
                    h('div', { className: 'aw-group aw-agent-list' },
                      agents.length === 0
                        ? h('div', { className: 'aw-group-empty' },
                          h(Icon, { name: 'person', size: 18 }),
                          t('agentsEmpty'))
                        : sortedAgents.map(renderAgent))),
                  h('section', { className: 'aw-section', 'aria-labelledby': 'aw-host-title' },
                    h('div', { className: 'aw-section-head' },
                      h('h2', { id: 'aw-host-title', className: 'aw-section-title' }, t('host')),
                      h('span', {
                        className: 'aw-section-note',
                        'data-host-readings': 'true',
                      }, t('hostScope'))),
                    h('div', { className: 'aw-group aw-host-group' },
                      hostMetrics.length === 0
                        ? h('div', { className: 'aw-group-empty' },
                          h(Icon, { name: 'cpu', size: 18 }),
                          t('hostUnavailable'))
                        : hostMetrics.map(renderHostRow)))))))),
      renderDetail());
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
