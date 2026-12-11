import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PRACTICES } from '../core/lib/config.mjs'
import { catalog, recommend, PRESETS } from '../core/lib/practices.mjs'
import { tempDir, rawConfig } from './helpers.mjs'

const script = new URL('../core/scripts/practices.mjs', import.meta.url).pathname
test('all practices appear in the catalog; presets are advisory and valid', () => {
    assert.deepEqual(catalog().map(p => p.name), PRACTICES)
    for (const names of Object.values(PRESETS)) for (const name of names) assert.ok(PRACTICES.includes(name))
    assert.ok(recommend([]).every(p => p.suggestion === 'optional'))
    const rows = recommend([], { preset: 'platform', enabled: ['i18n'] })
    assert.equal(rows.find(p => p.name === 'i18n').suggestion, 'keep')
    assert.equal(rows.find(p => p.name === 'embedded-ui').suggestion, 'consider')
    assert.throws(() => recommend([], { preset: 'unknown' }), /unknown preset/)
})
test('real path evidence and one provider dependency are enough; managed/generated paths are ignored', () => {
    const rows = recommend(['src/providers/mail.ts', 'config/settings.json', 'src/embed.ts', '.ticketflow/practices/database/schema.sql', 'node_modules/foo/i18n/en.json'], { dependencies: ['stripe'] })
    for (const n of ['provider-adapters', 'config-driven', 'runtime-settings', 'embedded-ui']) assert.equal(rows.find(p => p.name === n).suggestion, 'consider')
    for (const n of ['database', 'i18n', 'adaptive-efficiency']) assert.equal(rows.find(p => p.name === n).suggestion, 'optional')
    assert.ok(rows.find(p => p.name === 'provider-adapters').evidence.includes('dependency: stripe'))
})
test('CLI detects untracked manifests, reports selected versus active, and never writes config', () => {
    const dir = tempDir('practice-discovery-')
    assert.equal(spawnSync('git', ['init', '-q'], { cwd: dir }).status, 0)
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: { stripe: '1' } }))
    mkdirSync(join(dir, '.ticketflow'), { recursive: true })
    const file = join(dir, '.ticketflow/config.json')
    const original = JSON.stringify(rawConfig({ practices: ['provider-adapters'], mode: 'off' }))
    writeFileSync(file, original)
    const run = (...args) => spawnSync(process.execPath, [script, ...args, '--json'], { cwd: dir, encoding: 'utf8' })
    let r = run('recommend'); assert.equal(r.status, 0, r.stderr)
    let row = JSON.parse(r.stdout).practices.find(p => p.name === 'provider-adapters')
    assert.equal(row.suggestion, 'keep'); assert.ok(row.evidence.includes('dependency: stripe'))
    r = run('status'); assert.equal(r.status, 0, r.stderr)
    row = JSON.parse(r.stdout).practices.find(p => p.name === 'provider-adapters')
    assert.equal(row.enabled, true); assert.equal(row.active, false)
    assert.equal(readFileSync(file, 'utf8'), original)
    assert.equal(run('recommend', '--preset', 'wrong').status, 2)
})
