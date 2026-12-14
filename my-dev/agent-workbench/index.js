/**
 * Host half of the Agent Workbench bundle.
 *
 * Registers the work item projection, serves the authenticated board state
 * (fake Jira tickets, demo board, Host readings, heartbeat state), and owns
 * the Host-managed heartbeat schedules. The lead-only tools live in
 * `./tools.js`; this module imports only Node builtins and bundle-local files.
 */

import { statfs } from 'node:fs/promises'
import os from 'node:os'
import { loadJiraFixture, jiraTickets, buildDemoState } from './jira.js'
import {
  WORKBENCH_PROJECTION_KEY,
  createWorkbenchProjectionDefinition,
} from './projection.js'

/** Stable plugin name. */
export const name = 'agent-workbench'

/** The route the browser half reads. It must start with `/api/` for authentication. */
const ROUTE = '/api/agent-workbench/state'

/** Prefix that identifies schedules owned by this bundle. */
const HEARTBEAT_PREFIX = 'Workbench heartbeat: '

/** No board state may be cached by the browser or an intermediary. */
const NO_STORE = { 'cache-control': 'no-store' }

/** Required host services; schedule and sessions are read optionally when present. */
export const inject = ['connection', 'sessionProjections']

/**
 * Read a positive integer from row config.
 * @param {unknown} value - candidate row value.
 * @param {number} fallback - value when absent or invalid.
 * @param {number} minimum - smallest accepted value.
 * @returns {number} the resolved value.
 */
function positiveInteger(value, fallback, minimum = 1) {
  return Number.isSafeInteger(value) && value >= minimum ? value : fallback
}

/**
 * Resolve deployment knobs from the Loader row.
 * @param {Record<string, unknown>} [config] - the row's config object.
 * @returns {object} resolved knobs.
 */
function resolveKnobs(config) {
  const row = config ?? {}
  return {
    indexCap: positiveInteger(row.indexCap, 200),
    concurrency: positiveInteger(row.concurrency, 3),
    heartbeatPeriodSeconds: positiveInteger(row.heartbeatPeriodSeconds, 600, 60),
    stuckThresholdSeconds: positiveInteger(row.stuckThresholdSeconds, 900, 1),
    retryLimit: Number.isSafeInteger(row.retryLimit) && row.retryLimit >= 0 ? row.retryLimit : 1,
  }
}

/**
 * Read one CPU-time snapshot.
 * @returns {{idle: number, total: number}} cumulative CPU ticks.
 */
function readCpuTimes() {
  let idle = 0
  let total = 0
  for (const cpu of os.cpus()) {
    const times = cpu.times
    idle += times.idle
    total += times.user + times.nice + times.sys + times.idle + times.irq
  }
  return { idle, total }
}

/**
 * Read Host-level CPU, memory, and disk figures.
 *
 * These numbers describe the Host and never a subagent. CPU is the share
 * between this call and the previous call; the first call therefore covers
 * the interval since the plugin started.
 * @param {{lastCpu: {idle: number, total: number}}} sampler - process-local sampler state.
 * @returns {Promise<object>} host readings, with a per-field diagnostic when one fails.
 */
async function readHostStats(sampler) {
  const current = readCpuTimes()
  const total = current.total - sampler.lastCpu.total
  const idle = current.idle - sampler.lastCpu.idle
  sampler.lastCpu = current
  const cpuPercent = total > 0
    ? Math.round(Math.max(0, Math.min(100, 100 * (1 - idle / total))) * 10) / 10
    : null
  const totalBytes = os.totalmem()
  const freeBytes = os.freemem()
  let disk = null
  let diskError
  try {
    const raw = await statfs(process.cwd(), { bigint: true })
    const totalDisk = Number(raw.blocks) * Number(raw.bsize)
    const freeDisk = Number(raw.bfree) * Number(raw.bsize)
    disk = {
      path: process.cwd(),
      totalBytes: totalDisk,
      usedBytes: Math.max(0, totalDisk - freeDisk),
    }
  } catch (error) {
    diskError = error instanceof Error ? error.message : String(error)
  }
  return {
    sampledAt: new Date().toISOString(),
    cpuPercent,
    cores: os.cpus().length,
    memoryBytes: {
      totalBytes,
      usedBytes: Math.max(0, totalBytes - freeBytes),
    },
    disk,
    ...(diskError === undefined ? {} : { diskError }),
  }
}

/**
 * Describe the Host schedules this bundle owns.
 * @param {object | undefined} schedule - Host schedule service, when mounted.
 * @param {number} periodSeconds - configured period.
 * @returns {Promise<object>} heartbeat status for the board.
 */
async function readHeartbeatStatus(schedule, periodSeconds) {
  if (schedule === undefined || typeof schedule.catalog !== 'function') {
    return { available: false, periodSeconds, schedules: [] }
  }
  try {
    const entries = await schedule.catalog()
    const schedules = entries
      .filter(entry => typeof entry.title === 'string'
        && entry.title.startsWith(HEARTBEAT_PREFIX)
        && entry.target?.kind === 'session')
      .map(entry => ({
        id: String(entry.id),
        title: entry.title,
        sessionId: String(entry.target.sessionId),
        status: entry.status,
        scheduledAt: entry.scheduledAt ?? null,
        lastDeliveryAt: entry.lastDelivery?.deliveredAt ?? null,
      }))
    return { available: true, periodSeconds, schedules }
  } catch (error) {
    return {
      available: true,
      periodSeconds,
      schedules: [],
      error: error instanceof Error ? error.message : String(error),
    }
  }
}

/**
 * Build the authenticated JSON state for the board.
 * @param {object} ctx - Host context.
 * @param {object} knobs - resolved deployment knobs.
 * @param {{lastCpu: object}} sampler - process-local CPU sampler.
 * @returns {Promise<object>} board state.
 */
async function readBoardState(ctx, knobs, sampler) {
  let fakeJira
  let demo = null
  try {
    const fixture = await loadJiraFixture()
    fakeJira = { ok: true, tickets: jiraTickets(fixture) }
    demo = buildDemoState(fixture)
  } catch (error) {
    fakeJira = { ok: false, error: error instanceof Error ? error.message : String(error) }
  }
  const schedule = ctx.get('schedule')
  return {
    generatedAt: new Date().toISOString(),
    fakeJira,
    demo,
    config: knobs,
    host: await readHostStats(sampler),
    heartbeat: await readHeartbeatStatus(schedule, knobs.heartbeatPeriodSeconds),
  }
}

/**
 * Ensure exactly one heartbeat schedule exists for an active root Session.
 * @param {object} ctx - Host context.
 * @param {Map<string, string>} heartbeats - Session id to schedule id.
 * @param {object} session - live root Session.
 * @param {object} knobs - resolved deployment knobs.
 * @returns {Promise<void>} settlement after create or validation.
 */
async function ensureHeartbeat(ctx, heartbeats, session, knobs) {
  const schedule = ctx.get('schedule')
  if (schedule === undefined || typeof schedule.create !== 'function') return
  if (session.header.origin === 'subagent') return
  const existing = heartbeats.get(session.id)
  if (existing !== undefined) {
    if (typeof schedule.view === 'function') {
      try {
        const current = await schedule.view({ id: existing })
        if (current?.status === 'active') return
      } catch {
        // A missing or unreadable schedule falls through to one replacement.
      }
    }
    heartbeats.delete(session.id)
  }
  const created = await schedule.create({
    title: `${HEARTBEAT_PREFIX}${session.id}`,
    prompt: 'Workbench heartbeat. Read the workbench item index and the team task board, '
      + 'dispatch ready unowned tasks within the configured concurrency limit, and recover '
      + 'tasks whose owner is missing, interrupted, or failed. Update work item statuses and '
      + 'task ownership explicitly. This heartbeat is Host-managed and idempotent; do not '
      + 'create or delete workbench heartbeat schedules.',
    timing: { kind: 'every', every_seconds: knobs.heartbeatPeriodSeconds },
    target: { kind: 'session', sessionId: session.id },
  })
  heartbeats.set(session.id, created.id)
}

/**
 * Remove the Host heartbeat owned by one root Session.
 * @param {object} ctx - Host context.
 * @param {Map<string, string>} heartbeats - Session id to schedule id.
 * @param {string} sessionId - root Session id.
 * @returns {Promise<void>} settlement after deletion.
 */
async function removeHeartbeat(ctx, heartbeats, sessionId) {
  const id = heartbeats.get(sessionId)
  if (id === undefined) return
  const schedule = ctx.get('schedule')
  try {
    if (schedule !== undefined && typeof schedule.edit === 'function') {
      await schedule.edit({ id, action: 'delete' })
    }
  } finally {
    heartbeats.delete(sessionId)
  }
}

/**
 * Reconcile one Session's heartbeat with its current task board.
 * @param {object} ctx - Host context.
 * @param {Map<string, string>} heartbeats - Session id to schedule id.
 * @param {object} session - Session whose board changed.
 * @param {object} knobs - resolved deployment knobs.
 * @returns {Promise<void>} settlement.
 */
async function reconcileSession(ctx, heartbeats, session, knobs) {
  if (session.header.origin === 'subagent') return
  let inProgress = false
  try {
    const projection = ctx.sessionProjections.getProjections(session, ['agentTeam'])
    inProgress = (projection.values.agentTeam?.tasks ?? [])
      .some(task => task.status === 'in_progress')
  } catch (error) {
    ctx.logger?.warn?.('agent-workbench: could not read the team board: %s', error instanceof Error ? error.message : String(error))
    return
  }
  if (inProgress) await ensureHeartbeat(ctx, heartbeats, session, knobs)
  else await removeHeartbeat(ctx, heartbeats, session.id)
}

/**
 * Adopt active heartbeat schedules persisted by an earlier Host process.
 * @param {object} schedule - Host schedule service.
 * @param {Map<string, string>} heartbeats - Session id to schedule id.
 * @returns {Promise<void>} settlement.
 */
async function adoptHeartbeats(schedule, heartbeats) {
  if (typeof schedule.catalog !== 'function') return
  const entries = await schedule.catalog()
  for (const entry of entries) {
    if (entry.status !== 'active'
      || entry.target?.kind !== 'session'
      || typeof entry.title !== 'string'
      || !entry.title.startsWith(HEARTBEAT_PREFIX)) continue
    const sessionId = String(entry.target.sessionId)
    const existing = heartbeats.get(sessionId)
    if (existing !== undefined && existing !== entry.id && typeof schedule.edit === 'function') {
      // Keep one Host-owned schedule per Session. A duplicate is removed.
      try { await schedule.edit({ id: existing, action: 'delete' }) } catch { /* best effort */ }
    }
    heartbeats.set(sessionId, String(entry.id))
  }
}

/**
 * Register the workbench Host plugin.
 * @param {object} ctx - Host context.
 * @param {Record<string, unknown>} [config] - Loader row config.
 * @returns {Promise<void>} settlement after projection registration.
 */
export async function apply(ctx, config) {
  const knobs = resolveKnobs(config)
  const sampler = { lastCpu: readCpuTimes() }
  const heartbeats = new Map()
  const handle = await ctx.sessionProjections.register(
    createWorkbenchProjectionDefinition({ indexCap: knobs.indexCap }),
  )

  ctx.provide('agentWorkbench', {
    key: WORKBENCH_PROJECTION_KEY,
    config: knobs,
    stateOf: session => handle.stateOf(session),
  })

  ctx.effect(() => ctx.connection.fetch.register({
    path: ROUTE,
    methods: ['GET'],
    requestBody: 'buffered',
    fetch: () => readBoardState(ctx, knobs, sampler)
      .then(state => Response.json(state, { headers: NO_STORE }))
      .catch((error) => {
        ctx.logger?.warn?.('agent-workbench: state route failed: %s', error instanceof Error ? error.message : String(error))
        return Response.json({ error: error instanceof Error ? error.message : String(error) },
          { status: 500, headers: NO_STORE })
      }),
  }), 'agent-workbench: state route')

  // The heartbeat is Host-owned. Each team/task mutation reconciles one
  // Session; a newly available schedule service adopts persisted schedules
  // and then reconciles live Sessions. Cold Sessions keep their persisted
  // schedules so the next Host start can still wake them.
  let queue = Promise.resolve()
  const enqueue = (task) => {
    queue = queue.then(task).catch((error) => {
      ctx.logger?.warn?.('agent-workbench: heartbeat reconciliation failed: %s',
        error instanceof Error ? error.message : String(error))
    })
    return queue
  }
  const liveRootSessions = () => {
    const sessions = ctx.get('sessions')
    if (sessions === undefined || typeof sessions.list !== 'function') return []
    return sessions.list().filter(session => session.header.origin !== 'subagent')
  }
  ctx.inject(['schedule'], (scope) => {
    enqueue(async () => {
      await adoptHeartbeats(scope.schedule, heartbeats)
      for (const session of liveRootSessions()) {
        await reconcileSession(ctx, heartbeats, session, knobs)
      }
    })
  })
  ctx.on('session/created', (session) => {
    enqueue(() => reconcileSession(ctx, heartbeats, session, knobs))
  }, { global: true })
  ctx.on('session/event', (session, event) => {
    if (event.type === 'team/task') {
      enqueue(() => reconcileSession(ctx, heartbeats, session, knobs))
    }
  }, { global: true })
}
