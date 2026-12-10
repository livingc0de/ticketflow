#!/usr/bin/env node
/** Run a noisy deterministic command without flooding the agent context. Full log is private and retained on disk. */
import { spawnSync } from 'node:child_process'
import { closeSync, fstatSync, mkdtempSync, openSync, readSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkLoop, repoRoot } from '../lib/adaptive-efficiency.mjs'
import { loadConfig } from '../lib/config.mjs'

const args = process.argv.slice(2)
let turn = null, standalone = false
if (args[0] === '--turn') { args.shift(); turn = args.shift() }
if (args[0] === '--standalone') { args.shift(); standalone = true }
if (turn !== null && !/^[a-zA-Z0-9_.:-]{1,100}$/.test(turn ?? '')) {
    console.error('capture: invalid turn identifier')
    process.exit(2)
}
if (args[0] !== '--' || !args[1]) {
    console.error('usage: capture.mjs [--turn <unique-prompt-turn> [--standalone]] -- <command> [args...]')
    process.exit(2)
}
const dir = mkdtempSync(join(tmpdir(), 'ticketflow-check-'))
const log = join(dir, 'output.log')
const fd = openSync(log, 'w+', 0o600)
try {
    const start = Date.now()
    const result = spawnSync(args[1], args.slice(2), { stdio: ['ignore', fd, fd], shell: false })
    const size = fstatSync(fd).size
    const excerpt = (offset, length) => {
        const buf = Buffer.alloc(length)
        return buf.subarray(0, readSync(fd, buf, 0, length, offset)).toString('utf8')
    }
    const status = result.status ?? 1
    console.log(`capture: exit=${status} bytes=${size} elapsed_ms=${Date.now() - start} log=${log}`)
    if (result.error) console.error(`capture: ${result.error.message}`)
    if (result.signal) console.error(`capture: signal ${result.signal}`)
    if (status !== 0 && size) {
        const limit = 4096
        if (size <= 2 * limit) console.log(excerpt(0, size))
        else console.log(excerpt(0, limit) + '\n[... full log on disk ...]\n' + excerpt(size - limit, limit))
    }
    if (turn) {
        try {
            const cfg = standalone ? null : loadConfig(join(repoRoot(), '.ticketflow/config.json'))
            if (standalone || (cfg.mode !== 'off' && cfg.practices.includes('adaptive-efficiency'))) {
                const evidence = [status, result.signal, result.error?.code, size, excerpt(0, Math.min(size, 4096)), excerpt(Math.max(0, size - 4096), Math.min(size, 4096))]
                if (checkLoop(process.cwd(), turn, args.slice(1), evidence, status === 0)) {
                    console.error('capture: repeated identical bounded failure evidence in this turn; stop blind retries, inspect the full log and try a different diagnosis. This is advisory, not a gate.')
                }
            }
        } catch { console.error('capture: optional loop tracking unavailable; command result unchanged') }
    }
    process.exitCode = status
} finally {
    closeSync(fd)
}
