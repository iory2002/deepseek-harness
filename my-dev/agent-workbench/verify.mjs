/**
 * Local verification for the workbench bundle. It imports only Node builtins
 * and the bundle's own modules, so it runs without a Harness process.
 */

import assert from 'node:assert/strict'
import {
  WORKBENCH_PROJECTION_KEY,
  applySetToItems,
  createEmptyWorkbenchState,
  createWorkbenchProjectionDefinition,
  normalizeSetArgs,
} from './projection.js'
import { apply as applyTools } from './tools.js'

const definition = createWorkbenchProjectionDefinition({ indexCap: 3 })
const args = {
  id: 'jira:SSO-142',
  title: '登录超时后客户端反复重试',
  priority: 'P1',
  status: 'captured',
  source_system: 'jira',
  source_key: 'SSO-142',
  source_url: 'https://jira.example.com/browse/SSO-142',
  team_task_ids: [],
  note: '先收下',
}
const call = (callId, value = args) => ({
  type: 'tool/call',
  time: 1_000,
  data: { name: 'workbench_item_set', callId, arguments: JSON.stringify(value) },
})
const result = (callId, isError = false) => ({
  type: 'tool/result',
  time: 2_000,
  data: { message: { toolCallId: callId, isError } },
})

let state = definition.apply(definition.init(), call('call-1'))
assert.equal(definition.wire.view(state).items.length, 0, 'a pending call must not enter the index')
const pendingView = definition.wire.view(state)
state = definition.apply(state, call('call-2'))
assert.equal(definition.wire.view(state), pendingView, 'pending-only state must keep the same view')
state = definition.apply(state, result('call-1'))
assert.equal(definition.wire.view(state).items.length, 1, 'a successful result enters the index')
assert.equal(state.items[0].revision, 1)
assert.equal(state.items[0].source.key, 'SSO-142')

const failed = { ...state, items: state.items, pending: {} }
const failedState = definition.apply(
  definition.apply(failed, call('call-failed')),
  result('call-failed', true),
)
assert.equal(failedState.items.length, 1, 'a failed result must not change the index')

const invalid = definition.apply(
  definition.apply(failed, call('call-invalid', { id: 'not-an-id' })),
  result('call-invalid'),
)
assert.equal(invalid.items.length, 1, 'invalid arguments must be ignored')

assert.throws(
  () => normalizeSetArgs({ ...args, id: 'jira:OTHER' }),
  /WB_INVALID_ARGUMENT/,
  'id and source fields must agree',
)

assert.throws(
  () => applySetToItems(state.items, normalizeSetArgs(args), 3_000, 3),
  /WB_EXPECTED_REVISION_REQUIRED/,
  'an update needs the current revision',
)
assert.throws(
  () => applySetToItems(state.items, normalizeSetArgs({ ...args, expected_revision: 9 }), 3_000, 3),
  /WB_STALE_REVISION/,
  'a stale revision must fail',
)

const updatedArgs = normalizeSetArgs({
  ...args,
  status: 'running',
  expected_revision: 1,
})
const updated = applySetToItems(state.items, updatedArgs, 3_000, 3)
assert.equal(updated[0].revision, 2)
assert.equal(updated[0].status, 'running')
assert.equal(updated[0].capturedAt, state.items[0].capturedAt, 'capturedAt is preserved across updates')
assert.equal(updated[0].snapshotAt, new Date(3_000).toISOString())

const three = [
  { ...state.items[0], id: 'jira:A', status: 'done', capturedAt: '2026-01-01T00:00:00.000Z' },
  { ...state.items[0], id: 'jira:B', status: 'running', capturedAt: '2026-01-02T00:00:00.000Z' },
  { ...state.items[0], id: 'jira:C', status: 'done', capturedAt: '2026-01-03T00:00:00.000Z' },
]
const evicted = applySetToItems(three, normalizeSetArgs({
  ...args,
  id: 'jira:D',
  source_key: 'D',
}), 4_000, 3)
assert.deepEqual(evicted.map(item => item.id), ['jira:B', 'jira:C', 'jira:D'], 'oldest terminal item is evicted')
const full = three.map(item => ({ ...item, status: 'running' }))
assert.throws(
  () => applySetToItems(full, normalizeSetArgs({ ...args, id: 'jira:E', source_key: 'E' }), 4_000, 3),
  /WB_INDEX_FULL/,
  'a full active index rejects creation',
)

assert.equal(definition.key, WORKBENCH_PROJECTION_KEY)
assert.equal(definition.wire.summary, true)
assert.throws(() => definition.stateSchema.parse({ items: [], pending: { bad: {} } }), /WB_INVALID_STATE/)

// Tool registration and execution with a minimal Host context.
const tools = new Map()
const sections = []
let promptSection
let current = createEmptyWorkbenchState()
const toolCtx = {
  agentWorkbench: {
    config: { indexCap: 200, concurrency: 3, heartbeatPeriodSeconds: 600, stuckThresholdSeconds: 900, retryLimit: 1 },
    stateOf: () => current,
  },
  systemPrompt: {
    getSectionOrder: () => 600,
    section: (section) => { promptSection = section; sections.push(section); return () => {} },
  },
  tools: {
    register: (tool) => { tools.set(tool.name, tool); return () => {} },
  },
  effect: (callback) => {
    const dispose = callback()
    return typeof dispose === 'function' ? dispose : () => {}
  },
}
applyTools(toolCtx)
assert.equal(tools.size, 4)
assert.deepEqual([...tools.keys()].sort(), [
  'list_roles',
  'workbench_item_list',
  'workbench_item_set',
  'workbench_jira_list',
])
assert.deepEqual(sections[0].text({}).includes('Host owns the workbench heartbeat'), true)

const roles = await tools.get('list_roles').execute({}, {})
assert.equal(roles.roles.length, 4)
assert.deepEqual(roles.roles.map(role => role.id), ['wb-code', 'wb-design', 'wb-docs', 'wb-review'])
assert.equal(roles.roles[0].name, '代码')

const tickets = await tools.get('workbench_jira_list').execute({}, {})
assert.equal(tickets.tickets.length, 5)
assert.equal(tickets.tickets.find(ticket => ticket.key === 'SSO-142').suggestedPriority, 'P0')

const created = await tools.get('workbench_item_set').execute({
  ...args,
  id: 'jira:SSO-150',
  source_key: 'SSO-150',
  title: '单点登出接入说明',
  priority: 'P3',
  status: 'captured',
}, { agent: { session: {} } })
assert.equal(created.item.revision, 1)
current = { items: [created.item], pending: {} }
const listed = await tools.get('workbench_item_list').execute({}, { agent: { session: {} } })
assert.equal(listed.items.length, 1)
assert.equal(listed.items[0].id, 'jira:SSO-150')

console.log('agent-workbench verification passed')
