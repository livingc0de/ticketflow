#!/usr/bin/env node
/** Run a noisy deterministic command without flooding the agent context. Full log is private and retained on disk. */
import { spawnSync } from 'node:child_process'
import { closeSync, fstatSync, mkdtempSync, openSync, readSync, writeFileSync, readFileSync, existsSync, lstatSync, readdirSync, rmSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, basename, dirname, delimiter } from 'node:path'
import { checkLoop, repoRoot } from '../lib/adaptive-efficiency.mjs'
import { loadConfig, configPath } from '../lib/config.mjs'
import { hookDecision } from '../lib/guard.mjs'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const stale = (file) => Date.now() - file.mtimeMs >= 7 * 86400000
// On Windows invoke the Node-distributed npm/npx JS entrypoint directly, never cmd.exe or shell interpolation.
function directCommand(argv) {
    if (process.platform !== 'win32' || !/^(?:npm|npx)(?:\.cmd)?$/i.test(argv[0])) return argv
    const name = argv[0].replace(/\.cmd$/i, '').toLowerCase()
    const dirs = [dirname(process.execPath), ...(process.env.PATH ?? '').split(delimiter).filter(Boolean)]
    for (const dir of dirs) {
        const entry = join(dir, 'node_modules', 'npm', 'bin', name + '-cli.js')
        if (existsSync(entry)) return [process.execPath, entry, ...argv.slice(1)]
    }
    return argv // if not a standard install, run the check directly rather than guessing a shell
}
// Explicit cleanup only: never delete another user's files, active/new logs, or unrelated directory entries.
if (args.length === 1 && args[0] === '--prune') {
    let count = 0
    for (const entry of readdirSync(tmpdir(), { withFileTypes: true })) {
        if (!entry.isDirectory() || !/^ticketflow-check-[a-zA-Z0-9]{6}$/.test(entry.name)) continue
        const dir = join(tmpdir(), entry.name), log = join(dir, 'output.log'), active = join(dir, 'active')
        try {
            const d = lstatSync(dir), f = lstatSync(log)
            if (!d.isDirectory() || !f.isFile() || d.uid !== f.uid || (process.getuid && d.uid !== process.getuid()) ||
                !stale(f)) continue
            const entries = readdirSync(dir)
            if (entries.length !== 1) {
                if (entries.length !== 2 || !entries.includes('active')) continue
                const a = lstatSync(active)
                if (!a.isFile() || a.uid !== d.uid || !stale(a) || a.size > 64) continue
                const pid = Number(readFileSync(active, 'utf8'))
                if (!Number.isSafeInteger(pid) || pid <= 0) continue
                try { process.kill(pid, 0); continue } catch (e) { if (e.code !== 'ESRCH') continue }
                // A wrapper can die before its child; only report, never automatically delete uncertain live output.
                console.log('capture: abandoned marker (inspect and remove manually if no child is running): ' + dir)
                continue
            }
            rmSync(log); rmdirSync(dir); count++
        } catch { /* leave anything ambiguous or concurrently removed */ }
    }
    console.log('capture: pruned ' + count + ' logs older than seven days')
    process.exit(0)
}
let turn = null, standalone = false, showOutput = false
while (args[0]?.startsWith('--') && args[0] !== '--') {
    const option = args.shift()
    if (option === '--turn' && turn === null) turn = args.shift()
    else if (option === '--standalone' && !standalone) standalone = true
    else if (option === '--show-output' && !showOutput) showOutput = true
    else { console.error('capture: invalid or repeated option ' + option); process.exit(2) }
}
if (turn !== null && !/^[a-zA-Z0-9_.:-]{1,100}$/.test(turn ?? '')) {
    console.error('capture: invalid turn identifier')
    process.exit(2)
}
if (args[0] !== '--' || !args[1]) {
    console.error('usage: capture.mjs [--show-output] [--turn <unique-prompt-turn>] [--standalone] -- <command> [args...] | --prune')
    process.exit(2)
}
// Capture is for deterministic checks, not a way to bypass an enabled guard or its approval prompt.
let config = null, invalidConfig = false
try {
    const file = join(repoRoot(), '.ticketflow/config.json')
    if (existsSync(file)) { try { config = loadConfig(file) } catch { invalidConfig = true } }
} catch { /* outside a repository */ }
if (!config && !invalidConfig) {
    try { config = loadConfig(configPath(fileURLToPath(new URL('.', import.meta.url)))) } catch { /* standalone outside a configured repository */ }
}
const command = args.slice(1)
// Normalize the executable only for guard matching; execute the original argv.
const checked = [basename(command[0]).replace(/\.exe$/i, ''), ...command.slice(1)]
try {
    const configs = config ? [config] : ['main', 'master'].map((default_branch) => ({ default_branch }))
    for (const cfg of configs) {
        const protectionScript = command.some((arg) => /(?:^|[\\/])(?:\.ticketflow|core)[\\/]scripts[\\/]protect\.mjs$/i.test(arg)) && command.includes('--apply')
        if (cfg.mode !== 'off' && protectionScript) { console.error('capture: protected operation; run protect directly'); process.exit(2) }
        const decision = hookDecision({ tool_name: 'Bash', tool_input: { command: checked } }, cfg, { cwd: process.cwd(), scriptsDir: fileURLToPath(new URL('.', import.meta.url)).replace(/\\/g, '/').includes('/core/scripts/') ? 'core/scripts' : '.ticketflow/scripts' })
        if (decision.block || decision.ask) {
            console.error('capture: protected operation; run it directly through the normal workflow or host approval, not through capture. ' + decision.reason)
            process.exit(2)
        }
    }
} catch (e) { console.error('capture: cannot check command: ' + e.message); process.exit(2) }
const dir = mkdtempSync(join(tmpdir(), 'ticketflow-check-'))
const log = join(dir, 'output.log'), active = join(dir, 'active')
writeFileSync(active, String(process.pid), { flag: 'wx', mode: 0o600 })
const fd = openSync(log, 'w+', 0o600)
try {
    const start = Date.now()
    const executable = directCommand(command)
    const result = spawnSync(executable[0], executable.slice(1), { stdio: ['ignore', fd, fd], shell: false })
    const size = fstatSync(fd).size
    const excerpt = (offset, length) => {
        const buf = Buffer.alloc(length)
        return buf.subarray(0, readSync(fd, buf, 0, length, offset)).toString('utf8')
    }
    const status = result.status ?? 1
    console.log(`capture: exit=${status} bytes=${size} elapsed_ms=${Date.now() - start} log=${log}`)
    if (result.error) {
        console.error(`capture: ${result.error.message}`)
        if (process.platform === 'win32') console.error('capture: if this is a batch shim, run the original check directly or pass its real executable/Node entrypoint; no shell fallback')
    }
    if (result.signal) console.error(`capture: signal ${result.signal}`)
    if ((status !== 0 || showOutput) && size) {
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
    rmSync(active, { force: true })
}
