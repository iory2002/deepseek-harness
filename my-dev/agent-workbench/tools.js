/**
 * Lead-only tools for the Agent Workbench.
 *
 * The lead preset mounts this plugin directly. Child role presets do not, so
 * neither the work item index nor the role cards are writable or even visible
 * from a child's tool catalog.
 */

import { readdir, readFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadJiraFixture, jiraTickets } from './jira.js'
import {
  WORK_ITEM_PRIORITIES,
  WORK_ITEM_STATUSES,
  applySetToItems,
  normalizeSetArgs,
} from './projection.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROLES_DIR = join(HERE, 'roles')

/** Stable plugin name. */
export const name = 'agent-workbench-tools'

/** Services required by the lead-only tools. */
export const inject = ['tools', 'systemPrompt', 'agentWorkbench']

/**
 * Create a coded tool failure.
 * @param {string} code - stable error code.
 * @param {string} message - operator-readable detail.
 * @returns {Error} an Error carrying the code in its name and message.
 */
function toolError(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.name = code
  error.code = code
  return error
}

/**
 * Sort work items by priority and capture time.
 * @param {readonly object[]} items - unsorted items.
 * @returns {object[]} a sorted copy.
 */
function sortedItems(items) {
  const rank = new Map(WORK_ITEM_PRIORITIES.map((priority, index) => [priority, index]))
  return items.slice().sort((left, right) => {
    const byPriority = (rank.get(left.priority) ?? 99) - (rank.get(right.priority) ?? 99)
    if (byPriority !== 0) return byPriority
    return Date.parse(left.capturedAt) - Date.parse(right.capturedAt)
  })
}

/** Repeated work item schema used in tool outputs. */
const ITEM_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'id', 'title', 'priority', 'status', 'source', 'teamTaskIds',
    'snapshot', 'snapshotAt', 'capturedAt', 'note', 'revision',
  ],
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    priority: { type: 'string', enum: WORK_ITEM_PRIORITIES },
    status: { type: 'string', enum: WORK_ITEM_STATUSES },
    source: {
      type: 'object',
      additionalProperties: false,
      required: ['system', 'key', 'url'],
      properties: {
        system: { type: 'string' },
        key: { type: 'string' },
        url: { type: 'string' },
      },
    },
    teamTaskIds: { type: 'array', items: { type: 'string' } },
    snapshot: {
      type: 'object',
      additionalProperties: false,
      required: ['title', 'priority', 'status'],
      properties: {
        title: { type: 'string' },
        priority: { type: 'string', enum: WORK_ITEM_PRIORITIES },
        status: { type: 'string', enum: WORK_ITEM_STATUSES },
      },
    },
    snapshotAt: { type: 'string' },
    capturedAt: { type: 'string' },
    note: { type: 'string' },
    revision: { type: 'integer' },
  },
}

/** Output schema for workbench_item_set. */
const SET_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['item'],
  properties: { item: ITEM_SCHEMA },
}

/** Output schema for workbench_item_list. */
const LIST_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    items: { type: 'array', items: ITEM_SCHEMA },
  },
}

/** Ticket shape returned by the temporary Jira source. */
const TICKET_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'key', 'summary', 'priority', 'suggestedPriority', 'status',
    'url', 'assignee', 'labels', 'description',
  ],
  properties: {
    key: { type: 'string' },
    summary: { type: 'string' },
    priority: { type: 'string' },
    suggestedPriority: { type: 'string' },
    status: { type: 'string' },
    url: { type: 'string' },
    assignee: { type: 'string' },
    labels: { type: 'array', items: { type: 'string' } },
    description: { type: 'string' },
  },
}

/** Output schema for workbench_jira_list. */
const JIRA_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['tickets'],
  properties: {
    tickets: { type: 'array', items: TICKET_SCHEMA },
  },
}

/** Role card shape returned by list_roles. */
const ROLE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['id', 'name', 'description', 'content'],
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    description: { type: 'string' },
    content: { type: 'string' },
  },
}

/** Output schema for list_roles. */
const ROLES_OUTPUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['roles'],
  properties: {
    roles: { type: 'array', items: ROLE_SCHEMA },
  },
}

/**
 * Read the role cards from `roles/*.md`.
 *
 * The file stem is the preset id, the first H1 is the display name, and the
 * first body paragraph is the one-line description. Adding a card therefore
 * needs no code change.
 * @returns {Promise<{id: string, name: string, description: string, content: string}[]>} cards.
 */
async function readRoleCards() {
  const files = (await readdir(ROLES_DIR))
    .filter(file => file.endsWith('.md'))
    .sort()
  const roles = []
  for (const file of files) {
    const content = await readFile(join(ROLES_DIR, file), 'utf8')
    const lines = content.split(/\r?\n/u)
    const name = lines.find(line => line.startsWith('# '))?.slice(2).trim() || basename(file, '.md')
    const description = lines
      .map(line => line.trim())
      .find(line => line.length > 0 && !line.startsWith('#') && !line.startsWith('---'))
      ?.replace(/^一句话职责：/u, '') ?? ''
    roles.push({ id: basename(file, '.md'), name, description, content })
  }
  return roles
}

/** Workbench lead prompt section, built from the live Host config. */
function leadPrompt(config) {
  return `## Agent Workbench

You are the lead of a single-user, local workbench. Work items are your intent; team tasks are execution facts. Keep decisions in the work item index and the team task board, not only in your context.

Tools:
- \`workbench_jira_list\` returns the bundled synthetic Jira tickets. This source is temporary local fake data, not a live Jira connection. Call it before accepting work from Jira.
- \`workbench_item_set\` creates or updates one accepted work item. Keep the id as \`<source>:<key>\`; create without \`expected_revision\`, and pass the current revision on every update. On \`WB_STALE_REVISION\`, call \`workbench_item_list\` and retry with the current revision. Do not mirror tickets you have not accepted.
- \`workbench_item_list\` rebuilds your view after compaction, a restart, or a stale revision.
- \`list_roles\` returns the role cards. Read them before delegating. Every \`subagent\` call must pass an \`agent_preset\` from that list; child role presets do not inherit your workbench tools, and they cannot edit the work item index.

Workflow:
- Accept only work you decide to do. The board is a work queue, not a Jira mirror.
- Split an accepted item into team tasks. Write dependencies and \`writeScopes\` when creating tasks. Code tasks that touch the same checkout are serial; design, docs, and review tasks may run in parallel.
- Dispatch ready, unowned tasks by work item priority (P0 highest), then by capture time, within the concurrency limit of ${config.concurrency}. Do not dispatch blocked tasks.
- Leave a dispatched task to its child to claim. Only the root may reassign or reopen a task. Use \`team_task_list\` to read the board and keep the board as the authority on ownership and status.
- A work item marked \`running\` must have an in-progress task. A running task under an item not marked \`running\` is also a mismatch. Fix the item status explicitly after inspecting the facts; never silently rewrite task state to match intent.
- Completion notifications wake you while online. The Host owns the workbench heartbeat schedule; do not create, pause, or delete heartbeat schedules. The heartbeat period is ${Math.round(config.heartbeatPeriodSeconds / 60)} minutes and exists only while a task is in progress.
- A child with no activity for more than ${Math.round(config.stuckThresholdSeconds / 60)} minutes is a stuck candidate, not a proven failure. Decide whether to interrupt, release, reassign, or mark the work failed. A failed child is retried at most ${config.retryLimit} time(s) in the same task before you record the failure.
- Do not open new work near the compaction threshold. Finish the current tail and rely on the work item index and task board to recover state.
- The board shows intent and facts side by side. Keep disagreements visible rather than hiding them.`
}

/**
 * Register the lead-only tools and their prompt section.
 * @param {object} ctx - Host context.
 * @returns {void}
 */
export function apply(ctx) {
  const workbench = ctx.agentWorkbench

  ctx.systemPrompt.section({
    name: 'agent-workbench:lead',
    order: ctx.systemPrompt.getSectionOrder('TEAM_POLICY') + 10,
    interpolate: false,
    text: () => leadPrompt(workbench.config),
  })

  ctx.effect(() => ctx.tools.register({
    name: 'workbench_item_set',
    description: 'Create or update one accepted work item in the Session work-item index. '
      + 'Use the source:key id. Omit expected_revision when creating; pass the current revision '
      + 'when updating. The index is rebuilt from successful calls to this tool.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['id', 'title', 'priority', 'status', 'source_system', 'source_key', 'source_url'],
      properties: {
        id: {
          type: 'string',
          description: 'Stable identity in the form "<source>:<key>", such as "jira:SSO-142".',
        },
        title: { type: 'string', description: 'Work item title.' },
        priority: {
          type: 'string',
          enum: WORK_ITEM_PRIORITIES,
          description: 'Lead-assigned priority, P0 highest.',
        },
        status: {
          type: 'string',
          enum: WORK_ITEM_STATUSES,
          description: 'Lead intent: captured, split, running, awaiting, done, failed, or held.',
        },
        source_system: { type: 'string', description: 'Source system, such as "jira".' },
        source_key: { type: 'string', description: 'Source key, such as "SSO-142".' },
        source_url: { type: 'string', description: 'URL of the source ticket.' },
        team_task_ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'Team task ids that belong to this work item.',
        },
        note: { type: 'string', description: 'One-line reason the lead accepted or changed this item.' },
        expected_revision: {
          type: 'integer',
          description: 'Current revision for an update. Omit on create; 0 is accepted as an explicit create.',
        },
      },
    },
    output: {
      schema: SET_OUTPUT_SCHEMA,
      render: (_args, value) => [{
        type: 'text',
        text: `${value.item.id} revision ${value.item.revision} · ${value.item.priority} · ${value.item.status} · ${value.item.title}`,
      }],
    },
    async execute(raw, exec) {
      if (exec.agent === undefined) {
        throw toolError('WB_NO_SESSION', 'workbench_item_set requires a calling Agent Session')
      }
      const args = normalizeSetArgs(raw)
      const current = workbench.stateOf(exec.agent.session)
      const items = applySetToItems(current.items, args, Date.now(), workbench.config.indexCap)
      const item = items.find(candidate => candidate.id === args.id)
      return { item }
    },
  }), 'agent-workbench: workbench_item_set')

  ctx.effect(() => ctx.tools.register({
    name: 'workbench_item_list',
    description: 'List accepted work items in this Session work-item index, sorted by priority and capture time.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
    output: {
      schema: LIST_OUTPUT_SCHEMA,
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    async execute(_args, exec) {
      if (exec.agent === undefined) {
        throw toolError('WB_NO_SESSION', 'workbench_item_list requires a calling Agent Session')
      }
      const current = workbench.stateOf(exec.agent.session)
      return { items: sortedItems(current.items) }
    },
  }), 'agent-workbench: workbench_item_list')

  ctx.effect(() => ctx.tools.register({
    name: 'list_roles',
    description: 'List the Agent Workbench role cards. Use these cards to choose the agent_preset for a child.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
    output: {
      schema: ROLES_OUTPUT_SCHEMA,
      render: (_args, value) => [{
        type: 'text',
        text: value.roles
          .map(role => `# ${role.id} — ${role.name}\n${role.content.trim()}`)
          .join('\n\n'),
      }],
    },
    async execute() {
      return { roles: await readRoleCards() }
    },
  }), 'agent-workbench: list_roles')

  ctx.effect(() => ctx.tools.register({
    name: 'workbench_jira_list',
    description: 'List the bundled fake Jira tickets. These are synthetic local fixtures for the workbench demo; they are not fetched from a live Jira server.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {},
    },
    output: {
      schema: JIRA_OUTPUT_SCHEMA,
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
    },
    async execute() {
      return { tickets: jiraTickets(await loadJiraFixture()) }
    },
  }), 'agent-workbench: workbench_jira_list')
}
