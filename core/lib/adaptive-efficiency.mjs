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
        const serialized = JSON.stringify(data) + '\n'
        if (Buffer.byteLength(serialized) > 16 * 1024 * 1024) throw Error('efficiency state size limit reached; archive or clear explicitly')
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
export function parseCapture(text, { repo, confirmRepo = false, belongs = (cwd) => commonDir(cwd) === repo } = {}) {
    let events
    try { const whole = JSON.parse(text); events = Array.isArray(whole) ? whole : [whole] }
    catch { events = text.split(/\r?\n/).filter((x) => x.trim()).map((x) => JSON.parse(x)) }
    if (!events.length || events.some((e) => !e || typeof e !== 'object')) throw Error('invalid capture')
    const codex = events.some((e) => e.type === 'thread.started' || e.type === 'turn.completed')
    const agent = codex ? 'codex' : 'claude'
    const ids = [...new Set(events.map((e) => codex ? e.thread_id : e.session_id ?? e.sessionId).filter((x) => typeof x === 'string' && x.length))]
    if (ids.length !== 1) throw Error('capture must contain exactly one stable session ID')
    const cwds = [...new Set(events.map((e) => e.cwd).filter((x) => typeof x === 'string' && x.length))]
    if (!cwds.length && !confirmRepo) throw Error('capture has no repository identity; use --confirm-repo only for known captures of this repository')
    if (cwds.some((cwd) => !belongs(cwd))) throw Error('capture references another repository or a missing checkout')
    const calls = new Map(), used = new Set(), ok = new Set(), failed = new Set(), absent = new Set(), repairs = new Set()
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
        if (e.type === 'system' && e.subtype === 'init' && Array.isArray(e.tools) && e.tools.length <= 500 && e.tools.every(toolName)) catalog = [...new Set(e.tools)]
        const content = e.message?.content
        if (!Array.isArray(content)) continue
        for (const p of content) {
            if (p?.type === 'tool_use' && typeof p.id === 'string') {
                if (toolName(p.name)) used.add(p.name)
                if (p.name === 'Bash') calls.set(p.id, form(p.input?.command))
            } else if (p?.type === 'tool_result' && calls.has(p.tool_use_id)) {
                const output = strings(p.content)
                observe(calls.get(p.tool_use_id), p.is_error !== true && !missing(output), output)
                calls.delete(p.tool_use_id)
            }
        }
    }
    // A native Claude transcript can provide command evidence, but only a complete stream with an explicit loaded catalog supports pruning.
    const complete = !codex && events.some((e) => e.type === 'result' && e.is_error === false && e.subtype === 'success')
    if (used.size > 1000) throw Error('too many tool names in one capture')
    return { id: hash(agent + ':' + ids[0]), agent, eventCount: events.length, ok: [...ok], failed: [...failed], repairs: [...repairs],
        catalog: complete ? catalog : null, used: [...used] }
}
export function addSessions(data, sessions) {
    let added = 0
    for (const s of sessions) {
        const index = data.sessions.findIndex((previous) => previous.id === s.id)
        if (index >= 0) {
            // A resumed session can grow; replace its evidence without counting it as another session.
            const previous = data.sessions[index]
            if (s.eventCount > previous.eventCount) {
                s.used = [...new Set([...previous.used, ...s.used])]
                data.sessions.splice(index, 1)
                data.sessions.push(s)
            }
            continue
        }
        if (data.sessions.length >= 1000) throw Error('1000-session local limit reached; clear or archive state explicitly before importing more')
        data.sessions.push(s); added++
    }
    return added
}
export function recommendations(data, candidates = []) {
    const facts = []
    // Agent-specific histories: a successful repair in three distinct sessions, reset by contradictory evidence.
    for (const agent of ['claude', 'codex']) for (const [base, alt] of FORMS) {
        let seenRepair = false, count = 0
        for (const s of data.sessions.filter((s) => s.agent === agent)) {
            if (s.ok.includes(base) || s.failed.includes(alt)) { seenRepair = false; count = 0; continue }
            if (s.repairs.includes(alt)) seenRepair = true
            if (seenRepair && s.ok.includes(alt)) count++
        }
        if (count >= 3) facts.push({ agent, base, alt, count })
    }
    const pruning = []
    const claude = data.sessions.filter((s) => s.agent === 'claude' && s.catalog)
    // Only optional notebook editing, plus explicitly nominated MCP tools. Never disable a tool, core capability or whole server.
    for (const tool of new Set(['NotebookEdit', ...candidates.filter((n) => toolName(n) && n.startsWith('mcp__'))])) {
        if (data.sessions.some((s) => s.agent === 'claude' && s.used.includes(tool))) continue
        const recent = claude.slice(-5)
        if (recent.length === 5 && recent.every((s) => s.catalog.includes(tool))) pruning.push({ agent: 'claude', tool, count: 5 })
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
export function refreshSource(path, repo, now = Date.now()) {
    const source = readState(path).source
    if (!source) return null
    if (!stat(source.directory)?.isDirectory()) throw Error('approved capture directory unavailable')
    const seen = new Set(source.seen ?? [])
    if (seen.size >= 5000) throw Error('history source fingerprint limit reached; reset source to continue')
    const candidates = readdirSync(source.directory, { withFileTypes: true })
        .filter((e) => e.isFile() && /\.jsonl?$/i.test(e.name))
        .map((e) => {
            const file = join(source.directory, e.name), s = stat(file)
            if (!s?.isFile() || now - s.mtimeMs < 120000) return null
            return { file, size: s.size, modified: s.mtimeMs, id: hash(JSON.stringify([e.name, s.size, s.mtimeMs])) }
        }).filter((e) => e && !seen.has(e.id))
        .sort((a, b) => a.modified - b.modified || a.file.localeCompare(b.file))
    if (!candidates.length) return null
    let bytes = 0, skipped = 0
    const sessions = [], processed = [], dirs = new Map()
    const belongs = (cwd) => {
        if (!dirs.has(cwd)) dirs.set(cwd, commonDir(cwd) === repo)
        return dirs.get(cwd)
    }
    for (const entry of candidates.slice(0, Math.min(20, 5000 - seen.size))) {
        if (entry.size > 32 * 1024 * 1024) { processed.push(entry.id); skipped++; continue }
        if (bytes + entry.size > 64 * 1024 * 1024) break
        bytes += entry.size
        try {
            const capture = parseCapture(readFileSync(entry.file, 'utf8'), { repo, belongs, confirmRepo: source.confirmRepo })
            const after = stat(entry.file)
            if (!after?.isFile() || after.size !== entry.size || after.mtimeMs !== entry.modified) continue
            sessions.push(capture)
        } catch { skipped++ }
        processed.push(entry.id)
    }
    if (!processed.length) return null
    return changeState(path, (data) => {
        if (!data.source || data.source.directory !== source.directory || data.source.confirmRepo !== source.confirmRepo) throw Error('approved history source changed')
        const added = addSessions(data, sessions)
        data.source.seen = [...new Set([...(data.source.seen ?? []), ...processed])].slice(0, 5000)
        return { added, checked: processed.length, skipped }
    })
}
