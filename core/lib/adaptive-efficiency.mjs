// Local, deterministic learning from explicitly selected completed captures. No transcript content is persisted.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { lstatSync, readFileSync, realpathSync, mkdirSync, renameSync, writeFileSync, rmSync, rmdirSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const hash = (x) => createHash('sha256').update(x).digest('hex')
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
export const repoRoot = (cwd = process.cwd()) => realpathSync(git(cwd, 'rev-parse', '--show-toplevel'))
export const commonDir = (cwd = process.cwd()) => realpathSync(resolve(cwd, git(cwd, 'rev-parse', '--git-common-dir')))
export const statePath = (cwd = process.cwd()) => join(commonDir(cwd), 'ticketflow-efficiency.json')
// Hash worktree identity, not its contents or environment variables. A worktree can still change; advice remains advisory.
export const environmentKey = (cwd) => { try { return hash(repoRoot(cwd)) } catch { return hash(resolve(cwd)) } }
const empty = () => ({ version: 1, sessions: [], turns: [] })
const stat = (p) => lstatSync(p, { throwIfNoEntry: false })
export function readState(path) {
    const s = stat(path)
    if (!s) return empty()
    if (!s.isFile() || s.size > 16 * 1024 * 1024) throw Error('unsafe or oversized efficiency state')
    const data = JSON.parse(readFileSync(path, 'utf8'))
    if (data.version !== 1 || !Array.isArray(data.sessions) || !Array.isArray(data.turns)) throw Error('invalid efficiency state; inspect or explicitly clear it')
    return data
}
// One lock per repository, including linked worktrees. Never overwrite another writer.
export function changeState(path, update, { clear = false } = {}) {
    const lock = path + '.lock'
    mkdirSync(lock, { mode: 0o700 })
    const tmp = join(lock, 'state.json')
    try {
        if (clear) {
            if (stat(path) && !stat(path).isFile()) throw Error('unsafe efficiency state')
            rmSync(path, { force: true })
            return
        }
        const data = readState(path)
        const result = update(data)
        // Keep the most recent evidence; retention never requires resetting the entire learner.
        let serialized = JSON.stringify(data) + '\n'
        while (Buffer.byteLength(serialized) > 16 * 1024 * 1024 && data.sessions.length) {
            data.sessions.splice(0, Math.max(1, Math.ceil(data.sessions.length / 10)))
            serialized = JSON.stringify(data) + '\n'
        }
        if (Buffer.byteLength(serialized) > 16 * 1024 * 1024) throw Error('efficiency metadata exceeds state size limit')
        writeFileSync(tmp, serialized, { flag: 'wx', mode: 0o600 })
        renameSync(tmp, path)
        return result
    } finally {
        rmSync(tmp, { force: true })
        rmdirSync(lock)
    }
}

// Fixed vocabulary: no shell commands, env values, prompts, arbitrary facts or error text from logs are retained or replayed.
export const FORMS = [
    ['pytest', 'python -m pytest'],
    ['pytest', 'python3 -m pytest'],
    ['tsc --noEmit', './node_modules/.bin/tsc --noEmit'],
    ['eslint .', './node_modules/.bin/eslint .'],
    ['ruff check .', 'python -m ruff check .'],
]
const known = new Set(FORMS.flat())
const form = (command) => {
    if (typeof command !== 'string') return null
    const text = command.trim().replace(/^(?:\/bin\/)?(?:bash|sh|zsh) -lc (['"])([^'"]+)\1$/, '$2').replace(/\s+/g, ' ')
    return known.has(text) ? text : null
}
const toolName = (s) => typeof s === 'string' && /^[a-zA-Z][a-zA-Z0-9_.:-]{0,119}$/.test(s)
const strings = (x) => typeof x === 'string' ? x : Array.isArray(x) ? x.map((p) => typeof p?.text === 'string' ? p.text : '').join('\n') : ''
const missing = (s) => /(?:pytest|tsc|eslint|ruff)(?:['"])?\s*:\s*(?:command not found|not found)|(?:command not found|not found)\s*:\s*(?:pytest|tsc|eslint|ruff)\b|['"](?:pytest|tsc|eslint|ruff)['"] is not recognized as an internal or external command/i.test(s)
export function parseCapture(text, { repo, confirmRepo = false, confirmComplete = false, belongs = (cwd) => commonDir(cwd) === repo } = {}) {
    let events
    try { const whole = JSON.parse(text); events = Array.isArray(whole) ? whole : [whole] }
    catch { events = text.split(/\r?\n/).filter((x) => x.trim()).map((x) => JSON.parse(x)) }
    if (!events.length || events.some((e) => !e || typeof e !== 'object')) throw Error('invalid capture')
    const codex = events.some((e) => e.type === 'thread.started' || e.type === 'turn.completed')
    const agent = codex ? 'codex' : 'claude'
    const ids = [...new Set(events.map((e) => codex ? e.thread_id : e.session_id ?? e.sessionId).filter((x) => typeof x === 'string' && x.length))]
    if (ids.length !== 1) throw Error('capture must contain exactly one stable session ID')
    const cwds = [...new Set(events.map((e) => e.cwd).filter((x) => typeof x === 'string' && x.length))]
    if (cwds.length > 64) throw Error('too many recorded working directories')
    if (!cwds.length && !confirmRepo) throw Error('capture has no repository identity; use --confirm-repo only for known captures of this repository')
    if (cwds.some((cwd) => !belongs(cwd))) throw Error('capture references another repository or a missing checkout')
    const scopes = [...new Set(cwds.map(environmentKey))]
    const environment = scopes.length === 1 ? scopes[0] : scopes.length ? 'mixed' : 'unknown'
    let observedAt = null
    for (const e of events) {
        const t = typeof e.timestamp === 'string' ? Date.parse(e.timestamp) : NaN
        if (Number.isFinite(t) && (observedAt === null || t > observedAt)) observedAt = t
    }
    const calls = new Map(), pending = new Set(), used = new Set(), ok = new Set(), failed = new Set(), absent = new Set(), repairs = new Set()
    let catalog = null
    const observe = (cmd, success, output) => {
        if (!cmd) return
        if (success) {
            ok.add(cmd)
            for (const [a, b] of FORMS) if (cmd === b && absent.has(a)) repairs.add(b)
        } else {
            failed.add(cmd)
            if (missing(output)) absent.add(cmd)
        }
    }
    for (const e of events) {
        if (codex) {
            if (e.type === 'item.completed' && e.item?.type === 'command_execution' && Number.isInteger(e.item.exit_code)) {
                observe(form(e.item.command), e.item.exit_code === 0, strings(e.item.aggregated_output))
            }
            continue
        }
        if (e.type === 'system' && e.subtype === 'init' && Array.isArray(e.tools) && e.tools.length <= 500 && e.tools.every(toolName)) {
            const loaded = [...new Set(e.tools)]
            catalog = catalog === null ? loaded : catalog.filter((tool) => loaded.includes(tool))
        }
        const content = e.message?.content
        if (!Array.isArray(content)) continue
        for (const p of content) {
            if (p?.type === 'tool_use' && typeof p.id === 'string') {
                pending.add(p.id)
                if (toolName(p.name)) used.add(p.name)
                if (p.name === 'Bash') calls.set(p.id, form(p.input?.command))
            } else if (p?.type === 'tool_result') {
                pending.delete(p.tool_use_id)
                if (calls.has(p.tool_use_id)) {
                    const output = strings(p.content)
                    observe(calls.get(p.tool_use_id), p.is_error !== true && !missing(output), output)
                    calls.delete(p.tool_use_id)
                }
            }
        }
    }
    // Only terminal success plus no unresolved tool calls contributes positive evidence. Native logs lack a terminal stream event.
    const last = events.at(-1), stream = !codex && events.some((e) => (e.type === 'system' && e.subtype === 'init') || e.type === 'result')
    const streamComplete = !codex && last.type === 'result' && last.is_error === false && last.subtype === 'success' && !pending.size
    const completed = codex ? last.type === 'turn.completed' : streamComplete || (!stream && confirmComplete && !pending.size)
    if (used.size > 1000) throw Error('too many tool names in one capture')
    return { id: hash(agent + ':' + ids[0]), agent, eventCount: events.length, environment, observedAt, completed, ok: [...ok], failed: [...failed], repairs: [...repairs],
        catalog: streamComplete ? catalog : null, used: [...used] }
}
export function addSessions(data, sessions) {
    let added = 0
    for (const s of sessions) {
        const index = data.sessions.findIndex((previous) => previous.id === s.id)
        if (index >= 0) {
            // A resumed session can grow; replace its evidence without counting it as another session.
            const previous = data.sessions[index]
            const older = Number.isFinite(s.observedAt) && Number.isFinite(previous.observedAt) && s.observedAt < previous.observedAt
            if (!older && (s.eventCount > previous.eventCount || (s.eventCount === previous.eventCount && s.completed && !previous.completed))) {
                s.used = [...new Set([...previous.used, ...s.used])]
                // Negative evidence is conservative even when resumed logs are partial or overlap.
                s.ok = [...new Set([...previous.ok, ...s.ok].filter((x) => FORMS.some(([base]) => base === x) || s.ok.includes(x)))]
                s.failed = [...new Set([...previous.failed, ...s.failed])]
                if (previous.environment !== s.environment) s.environment = 'mixed'
                data.sessions[index] = s
            } else {
                previous.used = [...new Set([...previous.used, ...s.used])]
                previous.ok = [...new Set([...previous.ok, ...s.ok.filter((x) => FORMS.some(([base]) => base === x))])]
                previous.failed = [...new Set([...previous.failed, ...s.failed])]
                if (!older && Number.isFinite(s.observedAt)) previous.observedAt = s.observedAt
                if (!older && !s.completed) { previous.completed = false; previous.catalog = null }
                if (previous.environment !== s.environment) previous.environment = 'mixed'
            }
            continue
        }
        data.sessions.push(s); added++
    }
    // Stable sort preserves import order for undated evidence. Old dated reimports cannot displace newer evidence.
    data.sessions.sort((a, b) => (a.observedAt ?? 0) - (b.observedAt ?? 0))
    data.sessions = data.sessions.slice(-1000)
    return added
}
export function recommendations(data, candidates = [], { environment } = {}) {
    const facts = []
    // Never combine successes from different recorded worktrees. Unidentified captures are advisory and separate.
    const all = data.sessions.filter((s) => s.environment !== 'mixed')
    const scopes = environment === undefined ? [...new Set(all.map((s) => s.environment ?? 'unknown'))]
        : all.some((s) => s.environment === environment) ? [environment] : ['unknown']
    for (const agent of ['claude', 'codex']) for (const [base, alt] of FORMS) {
        for (const scope of scopes) {
            const group = all.filter((s) => s.agent === agent && (s.environment ?? 'unknown') === scope)
            const contradiction = (s) => s.ok.includes(base) || s.failed.includes(alt)
            // An undated contradiction cannot safely be ordered against a repair: withhold that suggestion.
            if (group.some((s) => !Number.isFinite(s.observedAt) && contradiction(s))) continue
            const timed = group.filter((s) => Number.isFinite(s.observedAt))
            const history = timed.length ? timed.sort((a, b) => a.observedAt - b.observedAt) : group
            let seenRepair = false, count = 0
            for (const s of history) {
                if (contradiction(s)) { seenRepair = false; count = 0; continue }
                if (!s.completed) continue
                if (s.repairs.includes(alt)) seenRepair = true
                if (seenRepair && s.ok.includes(alt)) count++
            }
            if (count >= 3) { facts.push({ agent, base, alt, count }); break }
        }
    }
    const pruning = []
    for (const tool of new Set(['NotebookEdit', ...candidates.filter((n) => toolName(n) && n.startsWith('mcp__'))])) {
        if (data.sessions.some((s) => s.agent === 'claude' && s.used.includes(tool))) continue
        for (const scope of scopes) {
            const claude = all.filter((s) => s.agent === 'claude' && s.completed && s.catalog && (s.environment ?? 'unknown') === scope)
            const recent = claude.slice().sort((a, b) => (a.observedAt ?? 0) - (b.observedAt ?? 0)).slice(-5)
            if (recent.length === 5 && recent.every((s) => s.catalog.includes(tool))) {
                pruning.push({ agent: 'claude', tool, count: 5 }); break
            }
        }
    }
    return { facts: facts.slice(0, 8), pruning: pruning.slice(0, 8) }
}
export function noteCheck(data, turn, signature, success) {
    let item = data.turns.find((x) => x.id === turn)
    if (!item) { item = { id: turn, signature: '', count: 0, warned: false }; data.turns.push(item); data.turns = data.turns.slice(-20) }
    if (success) { item.signature = ''; item.count = 0; return false }
    item.count = item.signature === signature ? item.count + 1 : 1
    item.signature = signature
    if (item.count >= 2 && !item.warned) { item.warned = true; return true }
    return false
}
export function checkLoop(cwd, turn, args, evidence, success) {
    if (!/^[a-zA-Z0-9_.:-]{1,100}$/.test(turn)) throw Error('invalid turn identifier')
    // Hash both worktree and turn; only hashes of command and bounded evidence reach local state.
    return changeState(statePath(cwd), (data) => noteCheck(data, hash(repoRoot(cwd) + ':' + turn), hash(JSON.stringify([args, evidence])), success))
}

// An owner may nominate a directory of completed captures. Refresh is foreground, bounded and only on an enabled report.
// Names, mtimes and sizes are hashed to skip unchanged captures without reading their content.
export function refreshSource(path, repo, now = Date.now(), { rescan = false } = {}) {
    const source = readState(path).source
    if (!source) return null
    if (!stat(source.directory)?.isDirectory()) throw Error('approved capture directory unavailable')
    const seen = new Set(rescan ? [] : source.seen ?? [])
    const cursor = rescan ? null : source.cursor
    const order = (a, b) => a.modified - b.modified || a.id.localeCompare(b.id)
    const candidates = readdirSync(source.directory, { withFileTypes: true })
        .filter((e) => e.isFile() && /\.jsonl?$/i.test(e.name))
        .map((e) => {
            const file = join(source.directory, e.name), s = stat(file)
            if (!s?.isFile() || now - s.mtimeMs < 120000) return null
            return { file, size: s.size, modified: s.mtimeMs, id: hash(JSON.stringify([e.name, s.size, s.mtimeMs])) }
        }).filter((e) => e && !seen.has(e.id) && (!cursor || order(e, cursor) > 0))
        .sort(order)
    if (!candidates.length) return null
    let bytes = 0, skipped = 0
    const sessions = [], processed = [], dirs = new Map()
    const belongs = (cwd) => {
        if (!dirs.has(cwd)) dirs.set(cwd, commonDir(cwd) === repo)
        return dirs.get(cwd)
    }
    for (const entry of candidates.slice(0, 20)) {
        if (entry.size > 32 * 1024 * 1024) { processed.push(entry); skipped++; continue }
        if (bytes + entry.size > 64 * 1024 * 1024) break
        bytes += entry.size
        try {
            const capture = parseCapture(readFileSync(entry.file, 'utf8'), { repo, belongs, confirmRepo: source.confirmRepo, confirmComplete: true })
            const after = stat(entry.file)
            if (!after?.isFile() || after.size !== entry.size || after.mtimeMs !== entry.modified) break
            sessions.push(capture)
        } catch { skipped++ }
        processed.push(entry)
    }
    if (!processed.length) return null
    return changeState(path, (data) => {
        if (!data.source || data.source.directory !== source.directory || data.source.confirmRepo !== source.confirmRepo) throw Error('approved history source changed')
        const added = addSessions(data, sessions)
        const last = processed.at(-1)
        const next = { modified: last.modified, id: last.id }
        if (rescan || !data.source.cursor || order(next, data.source.cursor) > 0) data.source.cursor = next
        // Older versions stored up to 5000 fingerprints. Keep them during migration only.
        if (rescan) data.source.seen = []
        else if (data.source.seen?.length) data.source.seen = data.source.seen.slice(-5000)
        return { added, checked: processed.length, skipped }
    })
}
