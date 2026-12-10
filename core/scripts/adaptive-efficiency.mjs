#!/usr/bin/env node
import { parseArgs } from 'node:util'
import { readFileSync, statSync, realpathSync } from 'node:fs'
import { join, isAbsolute } from 'node:path'
import { main } from '../lib/cli.mjs'
import { loadConfig } from '../lib/config.mjs'
import { repoRoot, commonDir, statePath, readState, changeState, parseCapture, addSessions, recommendations, refreshSource } from '../lib/adaptive-efficiency.mjs'

main('adaptive-efficiency', () => {
    const { values, positionals } = parseArgs({ options: {
        'confirm-repo': { type: 'boolean' }, standalone: { type: 'boolean' }, yes: { type: 'boolean' },
        candidate: { type: 'string', multiple: true },
    }, allowPositionals: true })
    const [action, ...files] = positionals
    if (!['import', 'report', 'clear', 'history-source'].includes(action) || (action === 'import' ? !files.length || files.length > 100 : action === 'history-source' ? files.length !== 1 : files.length)) {
        throw Error('usage: adaptive-efficiency.mjs import <capture>... [--confirm-repo] | report [--candidate mcp__...] | history-source <absolute-directory|none> --yes [--confirm-repo] | clear --yes [--standalone]')
    }
    const root = repoRoot(), path = statePath()
    if (!values.standalone) {
        const cfg = loadConfig(join(root, '.ticketflow/config.json'))
        if (cfg.mode === 'off' || !cfg.practices.includes('adaptive-efficiency')) throw Error('adaptive efficiency disabled; use --standalone only on explicit request')
    }
    if (action === 'history-source') {
        if (!values.yes) throw Error('confirm this directory contains only completed captures you authorize TicketFlow to read with --yes')
        if (files[0] === 'none') {
            changeState(path, (data) => { delete data.source })
            console.log('History source disabled; existing learned evidence retained.')
            return
        }
        if (!isAbsolute(files[0])) throw Error('history source requires an absolute directory')
        const directory = realpathSync(files[0])
        if (!statSync(directory).isDirectory()) throw Error('history source must be a directory')
        changeState(path, (data) => { data.source = { directory, confirmRepo: Boolean(values['confirm-repo']), seen: [] } })
        console.log('Approved history source saved locally; enabled reports refresh it, with no background scan.')
        return
    }
    if (action === 'clear') {
        if (!values.yes) throw Error('clear permanently removes local learned evidence; confirm with --yes')
        changeState(path, () => {}, { clear: true })
        console.log('Local efficiency state cleared.')
        return
    }
    if (action === 'import') {
        const repo = commonDir(), knownDirs = new Map()
        const belongs = (cwd) => {
            if (!knownDirs.has(cwd)) knownDirs.set(cwd, commonDir(cwd) === repo)
            return knownDirs.get(cwd)
        }
        const sessions = files.map((file, i) => {
            try {
                const s = statSync(file)
                if (!s.isFile() || s.size > 32 * 1024 * 1024) throw Error('not a regular capture or exceeds 32 MiB')
                return parseCapture(readFileSync(file, 'utf8'), { repo, belongs, confirmRepo: values['confirm-repo'] })
            } catch (e) { throw Error('capture ' + (i + 1) + ': ' + (e instanceof SyntaxError ? 'invalid JSON/JSONL' : e.message)) }
        })
        const added = changeState(path, (data) => addSessions(data, sessions))
        console.log('Imported ' + added + ' distinct sessions; ' + (sessions.length - added) + ' existing IDs not counted twice (longer captures refresh evidence). No raw transcripts retained.')
        return
    }
    if (!values.standalone) {
        try {
            const result = refreshSource(path, commonDir())
            if (result) console.log('History refresh: ' + result.checked + ' checked, ' + result.added + ' new sessions, ' + result.skipped + ' skipped.')
        } catch { console.log('History refresh unavailable; using existing evidence if readable.') }
    }
    const data = readState(path), { facts, pruning } = recommendations(data, values.candidate)
    console.log('Local efficiency: ' + data.sessions.length + ' sessions; suggestions are evidence, not instructions.')
    for (const f of facts) console.log(f.agent + ': Prefer ' + f.alt + ' when appropriate (' + f.base + ' previously unavailable; ' + f.count + ' observed successful sessions). Recheck if environment changes.')
    for (const p of pruning) console.log(p.agent + ': Optional pruning candidate ' + p.tool + ' (loaded and unused in ' + p.count + ' complete sessions); no settings changed.')
    if (pruning.length) console.log('Owner-only, fresh Claude CLI session: claude --disallowedTools ' + pruning.map((p) => JSON.stringify(p.tool)).join(' ') + ' (omit this flag next session to restore; review current task needs first).')
    if (!facts.length && !pruning.length) console.log('No sufficiently supported suggestions.')
})
