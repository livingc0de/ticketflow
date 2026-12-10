import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../core/scripts/capture.mjs', import.meta.url))
const run = (code) => spawnSync(process.execPath, [script, '--', process.execPath, '-e', code], { encoding: 'utf8' })
const logPath = (r) => / log=(.+)\r?\n/.exec(r.stdout)[1].trim()

test('successful noisy command returns a compact summary and retains complete log', () => {
    const r = run('console.log("x".repeat(20000))')
    const p = logPath(r)
    try {
        assert.equal(r.status, 0)
        assert.ok(r.stdout.length < 500)
        assert.equal(readFileSync(p, 'utf8').trim().length, 20000)
    } finally { rmSync(dirname(p), { recursive: true, force: true }) }
})

test('failure preserves the exit code and both ends of a long log', () => {
    const r = run('console.log("START"); console.log("x".repeat(20000)); console.error("END"); process.exit(7)')
    const p = logPath(r)
    try {
        assert.equal(r.status, 7)
        assert.match(r.stdout, /START/)
        assert.match(r.stdout, /END/)
        assert.match(r.stdout, /full log on disk/)
        assert.ok(r.stdout.length < 9000)
        assert.match(readFileSync(p, 'utf8'), /END/)
    } finally { rmSync(dirname(p), { recursive: true, force: true }) }
})

 test('capture refuses a protected operation instead of bypassing a prompt', () => {
    const r = spawnSync(process.execPath, [script, '--', 'gh', 'pr', 'merge', '42'], { encoding: 'utf8' })
    assert.equal(r.status, 2)
    assert.match(r.stderr, /protected operation/)
    assert.doesNotMatch(r.stdout, /log=/)
})

test('show-output retains a bounded successful warning', () => {
    const r = spawnSync(process.execPath, [script, '--show-output', '--', process.execPath, '-e', 'console.warn("warning"); console.log("ok")'], { encoding: 'utf8' })
    const p = logPath(r)
    try { assert.equal(r.status, 0); assert.match(r.stdout, /warning/) }
    finally { rmSync(dirname(p), { recursive: true, force: true }) }
})
