/**
 * Temporary Jira source for the workbench.
 *
 * The bundle ships five synthetic tickets and a matching demo board. The lead
 * receives tickets through `workbench_jira_list`; the board reads the same
 * fixture only while the real work item index is empty, and labels that data
 * as a demo. A later MCP-backed Jira source replaces this module without
 * changing the board or the work item tools.
 */

import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const FIXTURE_PATH = join(HERE, 'jira-fixture.json')

/**
 * Read and validate the bundled fixture.
 * @returns {Promise<object>} the parsed fixture.
 * @throws When the file is unreadable or is not the expected fixture document.
 */
export async function loadJiraFixture() {
  const parsed = JSON.parse(await readFile(FIXTURE_PATH, 'utf8'))
  if (typeof parsed !== 'object' || parsed === null
    || !Array.isArray(parsed.tickets)
    || typeof parsed.demo !== 'object' || parsed.demo === null
    || !Array.isArray(parsed.demo.workItems)
    || !Array.isArray(parsed.demo.tasks)
    || !Array.isArray(parsed.demo.agents)) {
    throw new TypeError('agent-workbench: jira-fixture.json is missing tickets or demo arrays')
  }
  return parsed
}

/**
 * Project fixture tickets into the fields the lead needs to accept them.
 * @param {object} fixture - parsed fixture.
 * @returns {object[]} synthetic Jira tickets.
 */
export function jiraTickets(fixture) {
  return fixture.tickets.map(ticket => ({
    key: String(ticket.key),
    summary: String(ticket.summary),
    priority: String(ticket.priority),
    suggestedPriority: String(ticket.suggestedPriority),
    status: String(ticket.status),
    url: String(ticket.url),
    assignee: String(ticket.assignee),
    labels: Array.isArray(ticket.labels) ? ticket.labels.map(String) : [],
    description: String(ticket.description),
  }))
}

/**
 * Convert an offset in minutes into an ISO timestamp relative to `now`.
 * @param {number} now - current Unix epoch milliseconds.
 * @param {unknown} minutesAgo - non-negative minute offset, or absent.
 * @returns {string | null} the timestamp, or null for absent.
 */
function ago(now, minutesAgo) {
  return typeof minutesAgo === 'number' && Number.isFinite(minutesAgo)
    ? new Date(now - Math.max(0, minutesAgo) * 60_000).toISOString()
    : null
}

/**
 * Build the demo board from the fixture's relative timestamps.
 * @param {object} fixture - parsed fixture.
 * @param {number} [now] - current Unix epoch milliseconds.
 * @returns {{workItems: object[], tasks: object[], agents: object[]}} demo data.
 * @throws When a demo item names a ticket absent from the fixture.
 */
export function buildDemoState(fixture, now = Date.now()) {
  const tickets = new Map(fixture.tickets.map(ticket => [String(ticket.key), ticket]))
  const workItems = fixture.demo.workItems.map((item) => {
    const ticket = tickets.get(String(item.ticketKey))
    if (ticket === undefined) {
      throw new TypeError(`agent-workbench: demo item references unknown ticket ${String(item.ticketKey)}`)
    }
    const priority = String(item.priority)
    const status = String(item.status)
    const title = String(ticket.summary)
    const snapshotAt = ago(now, item.snapshotMinutesAgo)
    const capturedAt = ago(now, item.capturedMinutesAgo)
    if (snapshotAt === null || capturedAt === null) {
      throw new TypeError(`agent-workbench: demo item ${String(item.ticketKey)} needs both timestamps`)
    }
    return {
      id: `jira:${String(ticket.key)}`,
      title,
      priority,
      status,
      source: {
        system: 'jira',
        key: String(ticket.key),
        url: String(ticket.url),
      },
      teamTaskIds: Array.isArray(item.teamTaskIds) ? item.teamTaskIds.map(String) : [],
      snapshot: { title, priority, status },
      snapshotAt,
      capturedAt,
      note: typeof item.note === 'string' ? item.note : '',
      revision: Number.isSafeInteger(item.revision) && item.revision > 0 ? item.revision : 1,
    }
  })
  const tasks = fixture.demo.tasks.map(task => ({
    id: String(task.id),
    subject: String(task.subject),
    description: typeof task.description === 'string' ? task.description : '',
    status: String(task.status),
    blockedBy: Array.isArray(task.blockedBy) ? task.blockedBy.map(String) : [],
    writeScopes: Array.isArray(task.writeScopes) ? task.writeScopes.map(String) : [],
    ...(typeof task.ownerName === 'string' ? { ownerName: task.ownerName } : {}),
    role: typeof task.role === 'string' ? task.role : '',
    lastActiveAt: ago(now, task.lastActiveMinutesAgo),
  }))
  const agents = fixture.demo.agents.map(agent => ({
    id: String(agent.id),
    name: typeof agent.name === 'string' ? agent.name : String(agent.id),
    role: typeof agent.role === 'string' ? agent.role : '',
    preset: typeof agent.preset === 'string' ? agent.preset : '',
    status: typeof agent.status === 'string' ? agent.status : 'inactive',
    lastActiveAt: ago(now, agent.lastActiveMinutesAgo),
    settledMs: Number.isFinite(agent.settledMs) ? Math.max(0, agent.settledMs) : 0,
    turns: Number.isFinite(agent.turns) ? agent.turns : undefined,
    tokens: Number.isFinite(agent.tokens) ? agent.tokens : undefined,
  }))
  return { workItems, tasks, agents }
}
