#!/usr/bin/env node
// Read-only practice discovery from a source clone or installed runtime.
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, realpathSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { loadConfig } from '../lib/config.mjs'
import { catalog, recommend, PRESETS } from '../lib/practices.mjs'

function dependencies(root, paths) {
    const names = new Set()
    const realRoot = realpathSync(root)
    for (const p of paths.filter(p => /(^|\/)package\.json$/.test(p) && !/(^|\/)(node_modules|vendor|dist|build|\.ticketflow|\.worktrees)(\/|$)/.test(p)).slice(0, 20)) {
        const file = join(root, p)
        try {
            const real = realpathSync(file)
            const rel = relative(realRoot, real).split(sep).join('/')
            if (rel.startsWith('..') || rel !== p || !lstatSync(real).isFile() || lstatSync(real).size > 256000) continue
            const pkg = JSON.parse(readFileSync(real, 'utf8'))
            for (const key of ['dependencies', 'devDependencies', 'peerDependencies']) for (const name of Object.keys(pkg[key] ?? {})) names.add(name)
        } catch { /* unreadable manifests are not positive evidence */ }
    }
    return [...names].sort()
}
try {
    const { values, positionals } = parseArgs({ options: { json: { type: 'boolean' }, preset: { type: 'string' }, root: { type: 'string' } }, allowPositionals: true })
    const [command] = positionals
    if (positionals.length !== 1 || !['list', 'recommend', 'status'].includes(command) || (values.preset !== undefined && command !== 'recommend')) throw new Error('usage: practices list|recommend|status [--root DIR] [--json] (recommend: [--preset ' + Object.keys(PRESETS).join('|') + '])')
    const root = resolve(values.root ?? '.')
    const file = join(root, '.ticketflow/config.json')
    const cfg = command === 'list' || !existsSync(file) ? null : loadConfig(file)
    let rows = catalog()
    if (command === 'recommend') {
        const paths = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }).split('\0').filter(Boolean)
        rows = recommend(paths, { preset: values.preset, enabled: cfg?.practices, dependencies: dependencies(root, paths) })
    } else if (command === 'status') {
        if (!cfg) throw new Error('no .ticketflow/config.json: run init first')
        const source = existsSync(join(root, 'core/scripts/practices.mjs')) && existsSync(join(root, 'skills/init/SKILL.md'))
        const runtime = source ? '.' : '.ticketflow'
        rows = rows.map(row => ({ ...row, enabled: cfg.practices.includes(row.name), installed: existsSync(join(root, runtime, 'practices', row.name)), active: cfg.mode !== 'off' && cfg.practices.includes(row.name) && existsSync(join(root, runtime, 'practices', row.name)) }))
    }
    if (values.json) console.log(JSON.stringify({ mode: cfg?.mode ?? null, presets: PRESETS, practices: rows }, null, 2))
    else {
        for (const row of rows) {
            const state = command === 'status' ? row.active ? 'active' : row.enabled ? 'selected, not active' : 'off' : row.suggestion
            console.log((state ? '[' + state + '] ' : '') + row.name + ' (' + row.group + '): ' + row.benefit)
            if (row.evidence?.length) console.log('  Evidence: ' + row.evidence.join(', '))
            if (row.preset) console.log('  Planned: ' + row.preset + ' preset')
        }
        console.log('Advisory only. Nothing enabled or changed. Confirm choices with the owner; see docs/PRACTICES.md in the runtime and use init or configure/sync to apply.')
    }
} catch (error) {
    console.error('practices: ' + error.message)
    process.exitCode = 2
}
