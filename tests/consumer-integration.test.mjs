// Synthetic consumer profiles. No product-specific assumptions or live services.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { config, rawConfig } from './helpers.mjs'
import { validate } from '../core/lib/config.mjs'
import { docsOnly } from '../core/lib/docs-only.mjs'
import { laneOfPull } from '../core/lib/risk.mjs'
import { quickTests, quickGateAllowed } from '../core/lib/quick.mjs'
import { realCIGate, routeOfPull } from '../core/lib/verification.mjs'
import { FILES, renderFile, templateVars } from '../core/lib/render.mjs'

const file = (filename, extra = {}) => ({ filename, additions: 4, deletions: 1, status: 'modified', ...extra })
const pr = (files, title = 'Ticket #7') => ({ title, body: '', changed_files: files.length, head: { sha: 'a'.repeat(40), repo: { full_name: 'o/r' } }, base: { repo: { full_name: 'o/r' } } })
const readFor = (files, labels = [], tracked = files.map(f => f.filename)) => (path) => {
    if (path.endsWith('/files')) return files
    if (path.endsWith('/issues/7')) return { labels: labels.map(name => ({ name })) }
    if (path.includes('/git/trees/')) return { truncated: false, tree: tracked.map(path => ({ type: 'blob', path })) }
    throw new Error('Unexpected read: ' + path)
}
const quickConfig = (over = {}) => config({ mode: 'quick', verify: { mode: 'tiered', quick_command: 'npm test -- $TICKETFLOW_TESTS', ...over } })

test('consumer policies are opt-in and typed', () => {
    const defaults = config()
    assert.equal(defaults.ticketless_policy, 'review')
    assert.deepEqual(defaults.verify.ci_only_paths, [])
    assert.equal(defaults.verify.full_before_merge, false)
    assert.throws(() => validate(rawConfig({ ticketless_policy: 'skip' })), /ticketless_policy/)
    assert.throws(() => validate(rawConfig({ verify: { ci_only_paths: ['['] } })), /ci_only_paths/)
    assert.throws(() => validate(rawConfig({ verify: { full_before_merge: 'yes' } })), /full_before_merge/)
})

test('single package: existing quick behavior, no added metadata read by default', () => {
    const files = [file('src/calc.js')], tracked = ['src/calc.js', 'test/calc.test.js']
    const cfg = quickConfig()
    const reader = path => { assert.match(path, /issues\/7$/); return { labels: [] } }
    assert.deepEqual(quickTests(cfg, pr(files), 1, files.map(f => f.filename), tracked, reader).tests, ['test/calc.test.js'])
})

test('monorepo deploying on main: uncovered, new-only, shared and high-risk work goes full before merge', () => {
    const cfg = quickConfig({ full_before_merge: true })
    const tracked = ['packages/a/src/calc.js', 'packages/a/test/calc.test.js', 'packages/b/src/shared.js', 'package.json']
    const covered = [file(tracked[0])]
    const check = (files, labels = []) => {
        const pull = pr(files), read = readFor(files, labels, tracked)
        const selection = quickTests(cfg, pull, 1, files.map(f => f.filename), tracked, read)
        const found = laneOfPullFixture(cfg, pull, files, labels)
        assert.equal(quickGateAllowed(cfg, pull, found, read), Boolean(selection))
        return selection
    }
    assert.ok(check(covered))
    assert.equal(check([...covered, file(tracked[2])]), null)
    assert.equal(check([...covered, file('package.json')]), null)
    assert.equal(check(covered, ['Tier: High']), null)
    assert.equal(check([...covered, file(tracked[1], { status: 'added' })]), null)
    assert.equal(check([file(tracked[0], { additions: 300 })]), null)
    const incomplete = pr(covered)
    incomplete.changed_files = 2
    assert.equal(quickTests(cfg, incomplete, 1, [tracked[0]], tracked, readFor(covered)), null)
})
// The merge/wait call sites pass laneOfPull's facts; model that return contract without live GitHub.
const laneOfPullFixture = (cfg, pull, files, labels) => ({ flow: 'quick', files, labels })

test('specialized CI checks: all enabled routes require real full Actions for configured paths', () => {
    const files = [file('src/check.js', { status: 'renamed', previous_filename: 'integration/check.js' })]
    const pull = pr(files)
    for (const mode of ['ci', 'tiered', 'local']) {
        const cfg = config({ mode: 'quick', verify: { mode, ci_only_paths: ['^integration/'], quick_command: 'npm test -- $TICKETFLOW_TESTS' }, docs_only: { docs: ['.*'] } })
        assert.equal(routeOfPull(cfg, pull, 1, readFor(files)).realCI, true)
        assert.equal(docsOnly(['integration/guide.md'], cfg), false)
        assert.equal(quickTests(cfg, pull, 1, ['src/check.js', 'integration/check.js'], ['src/check.js', 'test/check.test.js'], readFor(files)), null)
        assert.equal(quickGateAllowed(cfg, pull, { flow: 'quick', files, labels: [] }, readFor(files)), false)
        assert.equal(routeOfPull(cfg, { ...pull, changed_files: 2 }, 1, readFor(files)).realCI, true)
    }
    for (const desc of ['Actions quick run #7', 'Actions run #7, docs only', 'Local fallback run on host', 'Inherited from abcdef1: only docs']) assert.equal(realCIGate(desc), false)
    assert.equal(realCIGate('Actions run #7'), true)
})

test('ticketless repository: full verification and ordinary tiered routing without Projects or issue lookup', () => {
    const cfg = config({ mode: 'quick', ticketless_policy: 'risk-based', verify: { mode: 'tiered', quick_command: 'npm test -- $TICKETFLOW_TESTS' } })
    const files = [file('src/calc.js')], pull = pr(files, 'Fix rounding')
    const reader = path => { assert.match(path, /\/files$/); return files }
    assert.equal(routeOfPull(cfg, pull, 1, reader).route, 'local')
    assert.equal(quickTests(cfg, pull, 1, ['src/calc.js'], ['test/calc.test.js'], reader), null)
    assert.equal(routeOfPull(config({ verify: { mode: 'tiered' } }), pull, 1, reader).route, 'ci')
    assert.equal(routeOfPull(cfg, pr([file('.github/workflows/ci.yml')], 'Change CI'), 1, readFor([file('.github/workflows/ci.yml')])).route, 'ci')
})

test('custom existing workflow keeps toolchain and CI-only checks when route rendering changes', () => {
    const cfg = config({ mode: 'quick', verify: { mode: 'local', ci_only_paths: ['^integration/'], install: 'npm ci', command: 'npm test' } })
    const file = FILES.find(f => f.src === 'ci.yml')
    const tpl = readFileSync(new URL('../core/templates/ci.yml', import.meta.url), 'utf8')
    const runtimeRel = '.ticketflow'
    const render = (cfg, existing) => renderFile(file, tpl, existing, { cfg, vars: templateVars(cfg, { runtimeRel }), runtimeRel }).text
    const existing = render(config({ mode: 'quick', verify: { mode: 'local', install: 'npm ci', command: 'npm test' } }), null)
    const custom = existing.replace('      - name: "Install Dependencies"', '      - name: Integration Environment\n        if: steps.scope.outputs.skip != \'true\'\n        run: docker compose up -d\n\n      - name: "Install Dependencies"')
    assert.match(custom, /docker compose up/)
    const rendered = render(cfg, custom)
    assert.match(rendered, /verify-route\.mjs/)
    assert.match(rendered, /docker compose up -d/)
    assert.match(rendered, /Validate Local Gate/)
    assert.match(rendered, /npm test/)
})
