#!/usr/bin/env node
/** Run a noisy deterministic command without flooding the agent context. Full log is private and retained on disk. */
import { spawnSync } from 'node:child_process'
import { closeSync, fstatSync, mkdtempSync, openSync, readSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const args = process.argv.slice(2)
if (args[0] !== '--' || !args[1]) {
    console.error('usage: capture.mjs -- <command> [args...]')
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
    process.exitCode = status
} finally {
    closeSync(fd)
}
