/**
 * Work item index folded from successful `workbench_item_set` tool calls.
 *
 * The module imports nothing from the Harness: a profile-installed bundle
 * cannot resolve Harness package names. The projection runtime only requires
 * a schema with `parse`, so the validators here are small local objects and
 * not `zod` schemas.
 */

/** Client-visible session projection key owned by this bundle. */
export const WORKBENCH_PROJECTION_KEY = 'agentWorkbench'

/** Bump whenever the persisted state fields or fold rules change. */
export const WORKBENCH_STATE_VERSION = 1

/** Work item priorities, highest first. */
export const WORK_ITEM_PRIORITIES = ['P0', 'P1', 'P2', 'P3']

/** Intent statuses written by the lead. */
export const WORK_ITEM_STATUSES = ['captured', 'split', 'running', 'awaiting', 'done', 'failed', 'held']

/** Terminal statuses whose oldest item may be evicted when the index reaches its cap. */
export const WORK_ITEM_TERMINAL_STATUSES = new Set(['done', 'failed'])

/** Default maximum number of retained work items. */
export const WORKBENCH_DEFAULT_INDEX_CAP = 200

/** Upper bound for unmatched tool calls kept only to pair a later result. */
const MAX_PENDING_CALLS = 100

/** Source:key identity used by accepted work items. */
const ITEM_ID_PATTERN = /^[^:\s]+:[^:\s]+$/u

/**
 * Create a coded Error carried through the tool pipeline message.
 * @param {string} code - stable workbench error code.
 * @param {string} message - operator-readable detail.
 * @returns {Error} an Error whose name and message both carry the code.
 */
function codedError(code, message) {
  const error = new Error(`${code}: ${message}`)
  error.name = code
  error.code = code
  return error
}

/**
 * Whether a value is a plain JSON object.
 * @param {unknown} value - candidate value.
 * @returns {boolean} true for a non-array object.
 */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Read a non-empty string.
 * @param {unknown} value - candidate value.
 * @param {string} field - diagnostic field name.
 * @returns {string} the string value.
 */
function requireString(value, field) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw codedError('WB_INVALID_ARGUMENT', `${field} must be a non-empty string`)
  }
  return value
}

/**
 * Read an optional string with a default.
 * @param {unknown} value - candidate value.
 * @param {string} fallback - value when absent.
 * @param {string} field - diagnostic field name.
 * @returns {string} the string value.
 */
function optionalString(value, fallback, field) {
  if (value === undefined) return fallback
  if (typeof value !== 'string') {
    throw codedError('WB_INVALID_ARGUMENT', `${field} must be a string`)
  }
  return value
}

/**
 * Read an ISO timestamp from an internal millisecond value.
 * @param {number} at - Unix epoch milliseconds.
 * @returns {string} an ISO timestamp.
 */
function isoAt(at) {
  return new Date(at).toISOString()
}

/**
 * Validate an ISO timestamp.
 * @param {unknown} value - candidate value.
 * @param {string} field - diagnostic field name.
 * @returns {string} the timestamp.
 */
function requireIso(value, field) {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
    throw codedError('WB_INVALID_STATE', `${field} must be an ISO timestamp`)
  }
  return value
}

/**
 * Validate one priority.
 * @param {unknown} value - candidate priority.
 * @returns {string} the priority.
 */
function requirePriority(value) {
  if (!WORK_ITEM_PRIORITIES.includes(value)) {
    throw codedError('WB_INVALID_ARGUMENT', `priority must be one of ${WORK_ITEM_PRIORITIES.join(', ')}`)
  }
  return value
}

/**
 * Validate one work item status.
 * @param {unknown} value - candidate status.
 * @returns {string} the status.
 */
function requireStatus(value) {
  if (!WORK_ITEM_STATUSES.includes(value)) {
    throw codedError('WB_INVALID_ARGUMENT', `status must be one of ${WORK_ITEM_STATUSES.join(', ')}`)
  }
  return value
}

/**
 * Read a unique list of task ids.
 * @param {unknown} value - candidate array.
 * @returns {string[]} deduplicated task ids.
 */
function readTaskIds(value) {
  if (value === undefined) return []
  if (!Array.isArray(value)) {
    throw codedError('WB_INVALID_ARGUMENT', 'team_task_ids must be an array of strings')
  }
  const ids = []
  const seen = new Set()
  for (const entry of value) {
    const id = requireString(entry, 'team_task_ids[]')
    if (!seen.has(id)) {
      seen.add(id)
      ids.push(id)
    }
  }
  return ids
}

/**
 * Parse raw `workbench_item_set` arguments into the internal write shape.
 * @param {unknown} raw - parsed JSON arguments.
 * @returns {object} normalized arguments.
 * @throws When a field violates its declared contract.
 */
export function normalizeSetArgs(raw) {
  if (!isRecord(raw)) {
    throw codedError('WB_INVALID_ARGUMENT', 'workbench_item_set arguments must be an object')
  }
  const id = requireString(raw.id, 'id')
  if (!ITEM_ID_PATTERN.test(id)) {
    throw codedError('WB_INVALID_ARGUMENT', 'id must be "<source>:<key>"')
  }
  const sourceSystem = requireString(raw.source_system, 'source_system').trim()
  const sourceKey = requireString(raw.source_key, 'source_key').trim()
  if (id !== `${sourceSystem}:${sourceKey}`) {
    throw codedError('WB_INVALID_ARGUMENT', 'id must equal source_system + ":" + source_key')
  }
  const expectedRevision = raw.expected_revision
  if (expectedRevision !== undefined
    && (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0)) {
    throw codedError('WB_INVALID_ARGUMENT', 'expected_revision must be a non-negative integer')
  }
  return {
    id,
    title: requireString(raw.title, 'title').trim(),
    priority: requirePriority(raw.priority),
    status: requireStatus(raw.status),
    source: {
      system: sourceSystem,
      key: sourceKey,
      url: requireString(raw.source_url, 'source_url').trim(),
    },
    teamTaskIds: readTaskIds(raw.team_task_ids),
    note: optionalString(raw.note, '', 'note').trim(),
    ...(expectedRevision === undefined ? {} : { expectedRevision }),
  }
}

/**
 * Validate an already-normalized argument object from a persisted pending call.
 * @param {unknown} value - candidate value.
 * @returns {object} the same value.
 * @throws When the value is malformed.
 */
function requireNormalizedArgs(value) {
  if (!isRecord(value)) {
    throw codedError('WB_INVALID_STATE', 'pending call arguments must be an object')
  }
  const source = value.source
  if (!isRecord(source)) {
    throw codedError('WB_INVALID_STATE', 'pending source must be an object')
  }
  const expectedRevision = value.expectedRevision
  if (expectedRevision !== undefined
    && (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0)) {
    throw codedError('WB_INVALID_STATE', 'pending expectedRevision must be a non-negative integer')
  }
  const id = requireString(value.id, 'pending.id')
  if (!ITEM_ID_PATTERN.test(id)) {
    throw codedError('WB_INVALID_STATE', 'pending.id must be "<source>:<key>"')
  }
  requireString(value.title, 'pending.title')
  requirePriority(value.priority)
  requireStatus(value.status)
  requireString(source.system, 'pending.source.system')
  requireString(source.key, 'pending.source.key')
  requireString(source.url, 'pending.source.url')
  readTaskIds(value.teamTaskIds)
  if (typeof value.note !== 'string') {
    throw codedError('WB_INVALID_STATE', 'pending.note must be a string')
  }
  return value
}

/**
 * Validate one work item stored in the index.
 * @param {unknown} value - candidate item.
 * @returns {object} the item.
 * @throws When a field is malformed.
 */
function requireWorkItem(value) {
  if (!isRecord(value)) {
    throw codedError('WB_INVALID_STATE', 'work item must be an object')
  }
  const id = requireString(value.id, 'item.id')
  if (!ITEM_ID_PATTERN.test(id)) {
    throw codedError('WB_INVALID_STATE', 'item.id must be "<source>:<key>"')
  }
  requireString(value.title, 'item.title')
  requirePriority(value.priority)
  requireStatus(value.status)
  const source = value.source
  if (!isRecord(source)) {
    throw codedError('WB_INVALID_STATE', 'item.source must be an object')
  }
  requireString(source.system, 'item.source.system')
  requireString(source.key, 'item.source.key')
  requireString(source.url, 'item.source.url')
  readTaskIds(value.teamTaskIds)
  const snapshot = value.snapshot
  if (!isRecord(snapshot)) {
    throw codedError('WB_INVALID_STATE', 'item.snapshot must be an object')
  }
  requireString(snapshot.title, 'item.snapshot.title')
  requirePriority(snapshot.priority)
  requireStatus(snapshot.status)
  requireIso(value.snapshotAt, 'item.snapshotAt')
  requireIso(value.capturedAt, 'item.capturedAt')
  if (typeof value.note !== 'string') {
    throw codedError('WB_INVALID_STATE', 'item.note must be a string')
  }
  if (!Number.isSafeInteger(value.revision) || value.revision < 1) {
    throw codedError('WB_INVALID_STATE', 'item.revision must be a positive integer')
  }
  return value
}

/**
 * Build one work item from normalized arguments.
 * @param {object} args - normalized arguments.
 * @param {number} revision - new item revision.
 * @param {number} at - event time in Unix epoch milliseconds.
 * @param {string | undefined} capturedAt - creation timestamp to preserve.
 * @returns {object} the work item.
 */
function buildWorkItem(args, revision, at, capturedAt) {
  const timestamp = isoAt(at)
  return {
    id: args.id,
    title: args.title,
    priority: args.priority,
    status: args.status,
    source: { ...args.source },
    teamTaskIds: [...args.teamTaskIds],
    snapshot: {
      title: args.title,
      priority: args.priority,
      status: args.status,
    },
    snapshotAt: timestamp,
    capturedAt: capturedAt ?? timestamp,
    note: args.note,
    revision,
  }
}

/**
 * Create empty projection state.
 * @returns {{items: object[], pending: Record<string, {args: object, at: number}>}} empty state.
 */
export function createEmptyWorkbenchState() {
  return { items: [], pending: {} }
}

/**
 * Locate the oldest terminal item eligible for eviction.
 * @param {readonly object[]} items - current work items.
 * @returns {number} index, or -1 when none is terminal.
 */
function oldestTerminalIndex(items) {
  let index = -1
  let timestamp = Number.POSITIVE_INFINITY
  for (let candidate = 0; candidate < items.length; candidate += 1) {
    const item = items[candidate]
    if (!WORK_ITEM_TERMINAL_STATUSES.has(item.status)) continue
    const time = Date.parse(item.capturedAt)
    if (time < timestamp) {
      timestamp = time
      index = candidate
    }
  }
  return index
}

/**
 * Apply one successful set to the item list.
 *
 * Creating an item needs no revision. Updating one requires the current
 * revision. A full index evicts its oldest done or failed item; when every
 * item is still active, creation fails with `WB_INDEX_FULL`.
 * @param {readonly object[]} current - current items.
 * @param {object} args - normalized arguments.
 * @param {number} at - event time in Unix epoch milliseconds.
 * @param {number} cap - maximum retained items.
 * @returns {object[]} the next items array.
 * @throws With `WB_EXPECTED_REVISION_REQUIRED`, `WB_STALE_REVISION`, or `WB_INDEX_FULL`.
 */
export function applySetToItems(current, args, at, cap) {
  const index = current.findIndex(item => item.id === args.id)
  if (index >= 0) {
    const existing = current[index]
    if (args.expectedRevision === undefined) {
      throw codedError('WB_EXPECTED_REVISION_REQUIRED', `updating ${args.id} needs expected_revision ${existing.revision}`)
    }
    if (args.expectedRevision !== existing.revision) {
      throw codedError('WB_STALE_REVISION', `expected revision ${args.expectedRevision}, current revision ${existing.revision}`)
    }
    const items = current.slice()
    items[index] = buildWorkItem(args, existing.revision + 1, at, existing.capturedAt)
    return items
  }
  if (args.expectedRevision !== undefined && args.expectedRevision !== 0) {
    throw codedError('WB_STALE_REVISION', `item ${args.id} does not exist at revision ${args.expectedRevision}`)
  }
  let items = current.slice()
  while (items.length >= cap) {
    const evict = oldestTerminalIndex(items)
    if (evict < 0) {
      throw codedError('WB_INDEX_FULL', `index holds ${items.length} active items; finish or release one before adding ${args.id}`)
    }
    items = items.filter((_item, index) => index !== evict)
  }
  items.push(buildWorkItem(args, 1, at, undefined))
  return items
}

/**
 * Remove the oldest pending calls after a prior process left them unmatched.
 * @param {Record<string, {args: object, at: number}>} pending - pending calls.
 * @returns {Record<string, {args: object, at: number}>} bounded pending calls.
 */
function prunePending(pending) {
  const entries = Object.entries(pending)
  if (entries.length <= MAX_PENDING_CALLS) return pending
  entries.sort((left, right) => left[1].at - right[1].at)
  return Object.fromEntries(entries.slice(entries.length - MAX_PENDING_CALLS))
}

/**
 * Build the client-safe work item view for an item array.
 * @param {readonly object[]} items - items.
 * @returns {{items: object[]}} the view.
 */
function buildView(items) {
  return {
    items: items.map(item => ({
      ...item,
      source: { ...item.source },
      teamTaskIds: [...item.teamTaskIds],
      snapshot: { ...item.snapshot },
    })),
  }
}

/** Cached view per item array so internal-only pending changes publish nothing. */
const viewCache = new WeakMap()

/**
 * Project one state's items to the client view.
 * @param {{items: readonly object[]}} state - projection state.
 * @returns {{items: object[]}} a reference-stable view.
 */
function viewOf(state) {
  let view = viewCache.get(state.items)
  if (view === undefined) {
    view = buildView(state.items)
    viewCache.set(state.items, view)
  }
  return view
}

/**
 * Validate persisted projection state.
 * @param {unknown} value - candidate state.
 * @returns {object} the validated state.
 * @throws When the state cannot seed a fold.
 */
function parseState(value) {
  if (!isRecord(value)) {
    throw codedError('WB_INVALID_STATE', 'workbench projection state must be an object')
  }
  if (!Array.isArray(value.items) || !isRecord(value.pending)) {
    throw codedError('WB_INVALID_STATE', 'workbench projection state needs items and pending')
  }
  for (const item of value.items) requireWorkItem(item)
  for (const entry of Object.values(value.pending)) {
    if (!isRecord(entry) || !Number.isFinite(entry.at)) {
      throw codedError('WB_INVALID_STATE', 'pending calls must carry an argument object and time')
    }
    requireNormalizedArgs(entry.args)
  }
  return value
}

/**
 * Validate a client workbench view.
 * @param {unknown} value - candidate view.
 * @returns {object} the validated view.
 * @throws When the view is malformed.
 */
function parseView(value) {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    throw codedError('WB_INVALID_STATE', 'workbench view must contain items')
  }
  for (const item of value.items) requireWorkItem(item)
  return value
}

/** Schema surface consumed by the session-projection runtime. */
const stateSchema = { parse: parseState }

/** Client view schema surface consumed by the session-projection runtime. */
const viewSchema = { parse: parseView }

/**
 * Build the workbench projection unit with the configured index cap.
 * @param {{indexCap?: number}} [options] - index cap and future knobs.
 * @returns {object} projection definition.
 */
export function createWorkbenchProjectionDefinition(options = {}) {
  const cap = Number.isSafeInteger(options.indexCap) && options.indexCap > 0
    ? options.indexCap
    : WORKBENCH_DEFAULT_INDEX_CAP
  return {
    key: WORKBENCH_PROJECTION_KEY,
    stateVersion: WORKBENCH_STATE_VERSION,
    stateSchema,
    init: () => createEmptyWorkbenchState(),
    apply(state, event) {
      if (event.type === 'tool/call') {
        if (event.data.name !== 'workbench_item_set') return state
        let args
        try {
          args = normalizeSetArgs(JSON.parse(event.data.arguments))
        } catch {
          // An unsuccessful or malformed call never enters the index.
          return state
        }
        const pending = prunePending({
          ...state.pending,
          [event.data.callId]: { args, at: event.time },
        })
        return { items: state.items, pending }
      }
      if (event.type !== 'tool/result') return state
      const message = event.data.message
      const callId = message?.toolCallId ?? message?.source?.callId
      if (typeof callId !== 'string' || !Object.hasOwn(state.pending, callId)) return state
      const call = state.pending[callId]
      const pending = { ...state.pending }
      delete pending[callId]
      if (message?.isError === true) return { items: state.items, pending }
      let items
      try {
        items = applySetToItems(state.items, call.args, event.time, cap)
      } catch {
        // A successful tool result must have passed the same revision and cap
        // checks; if the log disagrees, keep the index and let the tool read
        // path report the current revision.
        return { items: state.items, pending }
      }
      return { items, pending }
    },
    wire: {
      viewSchema,
      view: viewOf,
      summary: true,
    },
  }
}
