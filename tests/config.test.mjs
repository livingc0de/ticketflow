import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { AGENTS, ConfigError, PRACTICES, SCHEMA_VERSION, configPath, loadConfig, migrate, refreshReview, REVIEW_LIMITS, validate } from '../core/lib/config.mjs'
import { BASE_CONFIG, rawConfig, tempDir, writeConfig } from './helpers.mjs'

const bad = (over, re) => assert.throws(() => validate(rawConfig(over)), (e) => e instanceof ConfigError && re.test(e.message), JSON.stringify(over))

test('a minimal config loads, with defaults applied and deeply frozen', () => {
    const dir = tempDir()
    const cfg = loadConfig(writeConfig(dir))
    const { review, ...rest } = cfg
    assert.deepEqual(
        rest,
        { schema_version: 2, repo: 'o/r', default_branch: 'main', mode: 'advanced', ticketless_policy: 'review', verify: { mode: 'ci', install: '', command: 'npm test', timeout_min: 45, quick_command: null, ci_only_paths: [], full_before_merge: false },
            gate: { context: 'CI / Gate', check: 'Verify', inherit: false, ci_files: [] }, docs_only: { docs: [], code: [] }, deploy_branch: null, project: null, agents: [], models: {}, plans_dir: 'docs/plans', worktrees_dir: '.worktrees', live_verify_skill: null, deferred_checks_issue: null, areas: [], environments: [], practices: [], ci: { push_paths: null } })
    assert.ok(Object.isFrozen(cfg) && Object.isFrozen(cfg.verify) && Object.isFrozen(cfg.gate) && Object.isFrozen(cfg.gate.ci_files))
    assert.deepEqual({ ...review, always_review: undefined }, { self_check: true, ...REVIEW_LIMITS, custom_limits: false, default_always_review: true, ignore_bots: [], always_review: undefined })
    assert.ok(review.always_review.length > 0 && review.always_review.every((r) => r instanceof RegExp) && review.always_review.some((r) => r.test('package.json')))
    assert.throws(() => { 'use strict'; cfg.repo = 'x/y' }, TypeError)
})

test('new installations default to tiered; local is the explicit local-only mode', () => {
    const template = JSON.parse(readFileSync(new URL('../core/templates/config.json', import.meta.url), 'utf8'))
    assert.equal(template.verify.mode, 'tiered')
    assert.equal(validate(template).verify.mode, 'tiered')
    assert.equal(validate(rawConfig({ verify: { mode: 'local' } })).verify.mode, 'local')
    assert.throws(() => validate(rawConfig({ verify: { mode: 'local-first' } })), /verify.mode must be one of/)
    assert.equal(validate(rawConfig({ verify: { mode: 'ci' } })).verify.mode, 'ci')
    assert.equal(validate(rawConfig({ verify: { mode: 'tiered' } })).verify.mode, 'tiered')
})

test('a full config compiles its regexes', () => {
    const cfg = validate(rawConfig({
        gate: { ci_files: ['^scripts/'], inherit: true }, docs_only: { docs: ['\\.md$'], code: ['^x'] }, deploy_branch: 'deploy',
    }))
    assert.ok(cfg.gate.ci_files[0] instanceof RegExp && cfg.docs_only.docs[0].test('a.md'))
    assert.equal(cfg.deploy_branch, 'deploy')
})

test('a missing or unreadable file and bad JSON fail closed', () => {
    const dir = tempDir()
    assert.throws(() => loadConfig(join(dir, 'nope.json')), ConfigError)
    assert.throws(() => loadConfig(dir), ConfigError)   // a directory is unreadable
    writeFileSync(join(dir, 'bad.json'), '{')
    assert.throws(() => loadConfig(join(dir, 'bad.json')), /not valid JSON/)
    writeFileSync(join(dir, 'arr.json'), '[]')
    assert.throws(() => loadConfig(join(dir, 'arr.json')), ConfigError)
})

test('unknown keys, missing required keys and wrong types fail closed', () => {
    bad({ extra: 1 }, /unknown key extra/)
    for (const k of ['constructor', 'toString', 'hasOwnProperty', '__proto__']) assert.throws(() => validate(JSON.parse(`{"${k}":{},"schema_version":2,"repo":"o/r","default_branch":"main","verify":{"mode":"ci","command":"x"}}`)), /unknown key/, k)
    bad({ verify: { constructor: 1 } }, /unknown key verify\.constructor/)
    bad({ verify: { extra: 1 } }, /unknown key verify\.extra/)
    bad({ gate: { extra: 1 } }, /unknown key gate\.extra/)
    bad({ reviewers: [] }, /unknown key reviewers/)   // removed in schema 2: external reviewers are observed, not configured
    for (const k of ['repo', 'default_branch', 'verify']) bad({ [k]: undefined }, new RegExp(`missing ${k}`))
    bad({ verify: { mode: undefined } }, /missing verify\.mode/)
    bad({ verify: { command: undefined } }, /missing verify\.command/)
    bad({ verify: { command: '' } }, /verify\.command/)
    for (const v of [' ', '\n\t ']) bad({ verify: { command: v } }, /verify\.command must not be blank/)
    bad({ verify: { mode: 'both' } }, /verify\.mode/)
    bad({ verify: { install: 3 } }, /verify\.install/)
    for (const t of [0, 361, 1.5, '45', null]) bad({ verify: { timeout_min: t } }, /timeout_min/)
    bad({ gate: { inherit: 'yes' } }, /gate\.inherit/)
    bad({ gate: { context: '' } }, /gate\.context/)
    bad({ gate: { ci_files: '^a' } }, /gate\.ci_files must be a list/)
    bad({ gate: { ci_files: [1] } }, /gate\.ci_files\[0\]/)
    bad({ docs_only: [] }, /docs_only must be an object/)
    for (const r of ['o/r/x', 'o', '../..', 'o/..', 'o r/x', '', 5]) bad({ repo: r }, /repo/)
    for (const b of ['-x', 'a..b', 'a/', 'a b', 'x.lock', 'a.lock/b', 'a/.b', 'a.', 'HEAD', 'a/HEAD', '', 'a//b']) bad({ default_branch: b }, /default_branch/)
})

test('a bad regex fails closed, in each place a regex is accepted', () => {
    bad({ gate: { ci_files: ['('] } }, /gate\.ci_files\[0\] is not a valid regex/)
    bad({ docs_only: { docs: ['['] } }, /docs_only\.docs\[0\]/)
    bad({ docs_only: { code: ['*'] } }, /docs_only\.code\[0\]/)
})

test('the schema version must equal the core: older says run sync, newer says core older than config', () => {
    assert.equal(SCHEMA_VERSION, 2)
    bad({ schema_version: 1 }, /older.*run sync/)
    bad({ schema_version: 3 }, /newer.*core older than config: sync/)
    bad({ schema_version: '2' }, /schema_version/)
    bad({ schema_version: undefined }, /missing schema_version/)
})

test('deploy_branch and gate.context have cross-field checks', () => {
    bad({ deploy_branch: 'main' }, /deploy_branch must differ/)
    bad({ gate: { context: 'Verify' } }, /context must differ/)
    bad({ gate: { context: 'X', check: 'X' } }, /context must differ/)
    bad({ deploy_branch: 'a b' }, /deploy_branch/)
})

test('migrate applies the steps in order and throws on a gap; loadConfig never migrates', () => {
    const steps = { 1: (c) => ({ ...c, a: 1 }), 2: (c) => ({ ...c, b: c.a + 1 }) }
    assert.deepEqual(migrate({ schema_version: 1 }, steps, 3), { schema_version: 3, a: 1, b: 2 })
    assert.deepEqual(migrate({ schema_version: 2, a: 5 }, steps, 3), { schema_version: 3, a: 5, b: 6 })
    assert.deepEqual(migrate({ schema_version: 3 }, steps, 3), { schema_version: 3 })
    assert.throws(() => migrate({ schema_version: 1 }, { 2: (c) => c }, 3), /no migration from schema_version 1/)
    assert.throws(() => migrate({ schema_version: 4 }, steps, 3), /newer/)
    assert.throws(() => migrate({ schema_version: 1 }, { 1: () => undefined }, 2), /did not return a config/)
    assert.throws(() => migrate({}, steps, 3), /integer/)
    assert.deepEqual(migrate({ ...BASE_CONFIG }), BASE_CONFIG)   // already at the current schema
    const dir = tempDir()
    writeFileSync(join(dir, 'old.json'), JSON.stringify({ ...BASE_CONFIG, schema_version: 0 }))
    assert.throws(() => loadConfig(join(dir, 'old.json')), /run sync/)
})

test('schema 1 -> 2 drops the reviewers key, keeps the rest and validates; reviewers is unknown in 2', () => {
    const v1 = { ...BASE_CONFIG, schema_version: 1, reviewers: [{ name: 'bot', login: 'review-bot[bot]', rereview_comment: '/review', stale_after_min: 30 }], areas: ['Docs'] }
    assert.throws(() => validate(v1), /older.*run sync/)
    const next = migrate(v1)
    assert.deepEqual(next, { ...BASE_CONFIG, areas: ['Docs'] })
    assert.equal(validate(next).areas[0], 'Docs')
    assert.equal(v1.reviewers.length, 1)   // the input is not touched
    assert.deepEqual(migrate({ ...BASE_CONFIG, schema_version: 1 }), BASE_CONFIG)   // no reviewers key: still fine
})

test('configPath is .ticketflow/config.json in the git toplevel, from any subdirectory', () => {
    const dir = tempDir()
    spawnSync('git', ['init', '-q', dir])
    mkdirSync(join(dir, 'a', 'b'), { recursive: true })
    const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, encoding: 'utf8' }).stdout.trim()
    assert.equal(configPath(join(dir, 'a', 'b')), join(top, '.ticketflow', 'config.json'))
    assert.throws(() => configPath(tempDir('nogit-')), ConfigError)
})

test('project: owner and number are required, title is required while the number is 0, views are a unique subset', () => {
    const ok = validate(rawConfig({ project: { owner: 'octo', number: 3 } }))
    assert.deepEqual(ok.project, { owner: 'octo', number: 3, title: null, views: [] })
    assert.deepEqual(validate(rawConfig({ project: { owner: 'octo', number: 0, title: 't', views: ['All Work', 'P0/P1 Open'] } })).project.views, ['All Work', 'P0/P1 Open'])
    bad({ project: { owner: 'octo', number: 0 } }, /project\.title is required/)
    bad({ project: { owner: 'octo' } }, /missing project\.number/)
    bad({ project: { number: 1 } }, /missing project\.owner/)
    bad({ project: { owner: 'octo', number: -1 } }, /project\.number must be an integer/)
    bad({ project: { owner: 'octo', number: 1, views: ['Roadmap'] } }, /project\.views\[0\] must be one of/)
    bad({ project: { owner: 'octo', number: 1, views: ['All Work', 'All Work'] } }, /duplicate/)
    bad({ project: { owner: 'octo', number: 1, extra: 1 } }, /unknown key project\.extra/)
})

test('agents are a unique list of known agents; each one needs a model per class (null inherits)', () => {
    const M = { strong: 'opus', standard: 'sonnet', light: null }
    const D = { strong: null, standard: null, light: null }
    const ok = validate(rawConfig({ agents: ['claude', 'codex'], models: { claude: M, codex: { strong: 'gpt-5.1-codex', standard: 'gpt-5:x[1m]', light: null } } }))
    assert.deepEqual(ok.models.claude, M)
    assert.deepEqual(validate(rawConfig({ agents: ['codex'], models: { codex: M } })).agents, ['codex'])
    assert.deepEqual(validate(rawConfig({ agents: ['codex'], models: { default: D } })).models.default, D)
    bad({ agents: ['claude', 'claude'] }, /agents has a duplicate/)
    bad({ agents: ['windsurf'] }, /agents\[0\] must be one of/)
    bad({ agents: ['claude'] }, /models\.claude or models\.default is required/)
    bad({ agents: ['claude'], models: { codex: M } }, /models\.claude or models\.default is required/)
    bad({ models: { windsurf: M } }, /unknown key models\.windsurf/)
    bad({ models: { claude: { strong: 'a', standard: 'b' } } }, /missing models\.claude\.light/)
    bad({ models: { default: { strong: 'a', standard: 'b' } } }, /missing models\.default\.light/)
    bad({ models: { claude: { ...M, extra: 'x' } } }, /unknown key models\.claude\.extra/)
    assert.equal(validate(rawConfig({ models: { claude: { ...M, light: 'GPT-5.6 Sol' } } })).models.claude.light, 'GPT-5.6 Sol')
    for (const m of ['', ' a', 'a ', 'a;b', 3, '$(x)', 'a\nb']) bad({ models: { claude: { ...M, light: m } } }, /models\.claude\.light must be a model id/)
    bad({ models: [] }, /models must be an object/)
})

test('all seven agents are accepted; AGENTS is exactly the shipped adapters; a new agent needs models like the others', () => {
    const M = { strong: null, standard: null, light: null }
    const all = ['claude', 'codex', 'cursor', 'gemini', 'opencode', 'antigravity', 'copilot']
    assert.deepEqual([...AGENTS], all)
    assert.deepEqual(validate(rawConfig({ agents: all, models: Object.fromEntries(all.map((a) => [a, M])) })).agents, all)
    assert.deepEqual(readdirSync(new URL('../core/adapters/', import.meta.url)).map((f) => f.replace(/\.json$/, '')).sort(), [...all].sort())
    bad({ agents: ['cursor'] }, /models\.cursor or models\.default is required/)
    bad({ agents: ['windsurf'], models: { windsurf: M } }, /agents\[0\] must be one of/)
    assert.equal(validate(rawConfig({ agents: ['antigravity'], models: { antigravity: { strong: 'pro', standard: 'flash', light: 'flash' } } })).models.antigravity.strong, 'pro')
    assert.equal(validate(rawConfig({ agents: ['opencode'], models: { opencode: { ...M, strong: 'anthropic/claude-opus' } } })).models.opencode.strong, 'anthropic/claude-opus')
})

test('plans_dir and worktrees_dir are safe relative paths; live_verify_skill is a skill name; deferred_checks_issue a positive integer', () => {
    const ok = validate(rawConfig({ plans_dir: 'plans', worktrees_dir: 'tmp/wt.1', live_verify_skill: 'browser-check', deferred_checks_issue: 7 }))
    assert.deepEqual([ok.plans_dir, ok.worktrees_dir, ok.live_verify_skill, ok.deferred_checks_issue], ['plans', 'tmp/wt.1', 'browser-check', 7])
    for (const k of ['plans_dir', 'worktrees_dir']) for (const v of ['', '/abs', '../x', 'a/../b', 'a//b', 'a/', '.', 'a b', 'a\nb', 3, null]) bad({ [k]: v }, new RegExp(k))
    for (const v of ['', 'Live', 'a b', 3]) bad({ live_verify_skill: v }, /live_verify_skill/)
    for (const v of [0, -1, 1.5, '3']) bad({ deferred_checks_issue: v }, /deferred_checks_issue/)
})

test('areas and environments are unique label values; ci.push_paths is null, [] or globs, and unfiltered while deploy_branch is set', () => {
    assert.deepEqual(validate(rawConfig({ areas: ['API & Data', 'Docs: "x"', 'a'.repeat(44)] })).areas.length, 3)
    for (const a of [[''], ['a'.repeat(45)], ['a,b'], ['a\nb'], ['{{x}}'], [3], ['a', 'a']]) bad({ areas: a }, /areas/)
    bad({ areas: 'x' }, /areas must be a list/)
    assert.deepEqual(validate(rawConfig({ environments: ['Production', 'Staging', 'a'.repeat(37)] })).environments.length, 3)
    for (const e of [[''], ['a'.repeat(38)], ['a,b'], ['a\nb'], ['{{x}}'], [3], ['a', 'a']]) bad({ environments: e }, /environments/)
    bad({ environments: 'x' }, /environments must be a list/)
    for (const v of [null, [], ['package-lock.json', 'src/**']]) assert.deepEqual(validate(rawConfig({ ci: { push_paths: v } })).ci.push_paths, v)
    for (const v of ['x', [''], [1], ['a\nb']]) bad({ ci: { push_paths: v } }, /ci\.push_paths/)
    bad({ ci: { extra: 1 } }, /unknown key ci\.extra/)
    bad({ ci: { node: '22' } }, /unknown key ci\.node/)
    bad({ deploy_branch: 'deploy', ci: { push_paths: ['x'] } }, /push_paths must be null or \[\]/)
    validate(rawConfig({ deploy_branch: 'deploy', ci: { push_paths: [] } }))
    validate(rawConfig({ deploy_branch: 'deploy' }))
})

test('values written into the CI workflow are refused when they could break out of their line or run an expression', () => {
    for (const v of ['CI / Gate\u0085env: {X: 1}', 'a\nb', 'a"b', '${{ secrets.X }}', 'a$b', 'a{b', 'a\u2028b', 'a`b']) { bad({ gate: { context: v } }, /gate\.context/); bad({ gate: { check: v } }, /gate\.check/) }
    validate(rawConfig({ gate: { context: 'CI / Gate (main) #1', check: 'Verify & Build' } }))
    for (const v of ['npm test\r      - name: x', 'a\u0085b', 'a\u2028b', 'a\u0007b', 'echo ${{ secrets.X }}']) { bad({ verify: { command: v } }, /verify\.command/); bad({ verify: { install: v } }, /verify\.install/) }
    validate(rawConfig({ verify: { command: 'npm ci\r\nnpm test\n\techo "a b" $HOME', install: 'a\tb' } }))
    bad({ areas: ['None'] }, /areas/)
})

test('ci.push_paths, areas and gate names refuse expressions, line breaks and padding', () => {
    for (const g of ['${{ github.token }}', 'a\u0085b', 'a\u2028b']) bad({ ci: { push_paths: [g] } }, /push_paths/)
    for (const a of [' x', 'x ', ' None ', 'none', ' ', 'a\u0085b']) bad({ areas: [a] }, /areas/)
    for (const e of [' x', 'x ', ' ', 'a\u0085b']) bad({ environments: [e] }, /environments/)
    for (const g of [' Verify', 'Verify ', ' ']) bad({ gate: { check: g } }, /gate\.check/)
})

test('practices is a unique list of practice names, default []', () => {
    assert.deepEqual(validate(rawConfig({ practices: ['i18n', 'live-verify'] })).practices, ['i18n', 'live-verify'])
    for (const v of [[''], ['I18n'], ['a b'], ['../x'], [3], ['a', 'a']]) bad({ practices: v }, /practices/)
    bad({ practices: 'x' }, /practices must be a list/)
})

const cli = (...args) => spawnSync(process.execPath, [new URL('../core/lib/config.mjs', import.meta.url).pathname, ...args], { encoding: 'utf8' })

test('config.mjs validate: ok exits 0 and prints config valid; a bad key exits 2 naming the key', () => {
    const dir = tempDir()
    const ok = cli('validate', writeConfig(dir))
    assert.equal(ok.status, 0, ok.stderr); assert.equal(ok.stdout, 'config valid\n')
    const file = join(dir, 'bad.json')
    writeFileSync(file, JSON.stringify({ ...BASE_CONFIG, bogus_key: 1 }))
    const r = cli('validate', file)
    assert.equal(r.status, 2); assert.match(r.stderr, /bogus_key/)
    assert.equal(cli('validate', join(dir, 'missing.json')).status, 2)
    assert.equal(cli('validate').status, 2); assert.equal(cli('frob', file).status, 2); assert.equal(cli('validate', file, '--write').status, 2)
})

test('config.mjs migrate: a current config is left byte for byte; a gap or a newer schema exits 2 and writes nothing', () => {
    const dir = tempDir()
    const file = join(dir, 'config.json')
    const put = (obj) => writeFileSync(file, JSON.stringify(obj) + '\n')
    const current = { ...BASE_CONFIG, review: { ...REVIEW_LIMITS, custom_limits: false } }
    put(current)
    const before = readFileSync(file, 'utf8')
    for (const flags of [[], ['--write']]) {
        const r = cli('migrate', file, ...flags)
        assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /already at schema_version 2/)
        assert.equal(readFileSync(file, 'utf8'), before)
    }
    for (const version of [0, 3]) {
        put({ ...BASE_CONFIG, schema_version: version })
        const stale = readFileSync(file, 'utf8')
        const r = cli('migrate', file, '--write')
        assert.equal(r.status, 2, `schema_version ${version}`); assert.match(r.stderr, /schema_version/)
        assert.equal(readFileSync(file, 'utf8'), stale)
    }
    writeFileSync(file, '{nope')
    assert.equal(cli('migrate', file, '--write').status, 2)
})

test('config.mjs migrate --write refreshes default review limits and keeps custom ones', () => {
    const file = join(tempDir(), 'config.json')
    const run = (review) => { writeFileSync(file, JSON.stringify({ ...BASE_CONFIG, review })); const r = cli('migrate', file, '--write'); assert.equal(r.status, 0, r.stderr); return JSON.parse(readFileSync(file, 'utf8')).review }
    assert.deepEqual(run({ self_check_max_files: 4, self_check_max_lines: 80, self_check_untested_lines: 10, fix_check_max_lines: 30, custom_limits: false }), { ...REVIEW_LIMITS, custom_limits: false })
    assert.deepEqual(run({ self_check_max_files: 8, custom_limits: true }), { self_check_max_files: 8, custom_limits: true })
})

test('config.mjs migrate --write turns a schema 1 file with reviewers into a valid schema 2 file; without --write it only prints', () => {
    const dir = tempDir()
    const file = join(dir, 'config.json')
    writeFileSync(file, JSON.stringify({ ...BASE_CONFIG, schema_version: 1, reviewers: [{ name: 'bot', login: 'review-bot[bot]' }] }))
    const before = readFileSync(file, 'utf8')
    const dry = cli('migrate', file)
    assert.equal(dry.status, 0, dry.stderr); assert.equal(JSON.parse(dry.stdout).schema_version, 2); assert.equal(readFileSync(file, 'utf8'), before)
    const r = cli('migrate', file, '--write')
    assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /migrated .* to schema_version 2/)
    const out = JSON.parse(readFileSync(file, 'utf8'))
    assert.equal(out.schema_version, 2); assert.ok(!('reviewers' in out))
    assert.equal(cli('validate', file).stdout, 'config valid\n')
})

test('the CLI also runs through a symlinked path (macOS temp directories are under /var, a symlink)', () => {
    const dir = tempDir()
    const link = join(dir, 'link')
    symlinkSync(new URL('../core/lib', import.meta.url).pathname, link)
    const bad = join(dir, 'bad.json')
    writeFileSync(bad, JSON.stringify({ ...BASE_CONFIG, bogus_key: 1 }))
    const r = spawnSync(process.execPath, [join(link, 'config.mjs'), 'validate', bad], { encoding: 'utf8' })
    assert.equal(r.status, 2); assert.match(r.stderr, /bogus_key/)
    assert.equal(spawnSync(process.execPath, [join(link, 'config.mjs'), 'validate', writeConfig(dir)], { encoding: 'utf8' }).stdout, 'config valid\n')
})

test('practices only accepts the shipped practice names', () => {
    assert.equal(PRACTICES.length, 15); assert.ok(Object.isFrozen(PRACTICES))
    assert.deepEqual(validate(rawConfig({ practices: [...PRACTICES] })).practices, [...PRACTICES])
    bad({ practices: ['nope'] }, /practices\[0\] must be one of live-verify/)
})

test('review limits: the template stores the current ones; sync refreshes them unless custom_limits is true, and infers a legacy config', () => {
    const template = JSON.parse(readFileSync(new URL('../core/templates/config.json', import.meta.url), 'utf8'))
    const limits = (c) => Object.fromEntries(Object.keys(REVIEW_LIMITS).map((k) => [k, c.review[k]]))
    assert.deepEqual(limits(template), REVIEW_LIMITS)
    assert.equal(template.review.custom_limits, false)
    assert.equal(refreshReview(template), template)   // current: nothing to write
    const withReview = (review) => ({ ...template, review })
    const legacy = { self_check_max_files: 4, self_check_max_lines: 80, self_check_untested_lines: 10, fix_check_max_lines: 30 }
    // default (flag false or an unflagged legacy config holding only the old defaults): refreshed to this release's values
    assert.deepEqual(limits(refreshReview(withReview({ ...legacy, custom_limits: false }))), REVIEW_LIMITS)
    assert.deepEqual(refreshReview(withReview(legacy)).review.custom_limits, false)
    assert.deepEqual(limits(refreshReview(withReview(legacy))), REVIEW_LIMITS)
    assert.deepEqual(limits(refreshReview(withReview({}))), REVIEW_LIMITS)   // a config without the values gets them stored
    // custom: kept, whatever the release's defaults are
    assert.equal(refreshReview(withReview({ self_check_untested_lines: 20 })).review.self_check_untested_lines, 40)
    const mine = { ...legacy, self_check_max_files: 9, custom_limits: true }
    assert.equal(refreshReview(withReview(mine)).review, mine)
    assert.equal(refreshReview(withReview({ ...REVIEW_LIMITS, custom_limits: true })).review.self_check_max_lines, 120)
    const unflagged = refreshReview(withReview({ self_check_max_lines: 200, always_review: ['^x/'] }))   // a legacy edit is recognized and flagged
    assert.deepEqual([unflagged.review.self_check_max_lines, unflagged.review.custom_limits, unflagged.review.always_review], [200, true, ['^x/']])
    assert.equal(refreshReview(withReview({ self_check_untested_lines: null })).review.custom_limits, true)
    assert.deepEqual(limits(refreshReview(withReview({ ...legacy, self_check_max_lines: 200, custom_limits: false }))), REVIEW_LIMITS)   // an explicit false is trusted, not inferred
    assert.equal(refreshReview(withReview({ ...legacy, custom_limits: false, self_check: false })).review.self_check, false)   // other review keys are the owner's
    validate(refreshReview(withReview(legacy)))
})

test('review: every key is validated, always_review adds to the defaults, default_always_review: false drops them, a bad regex fails closed', () => {
    const hits = (cfg, path) => cfg.review.always_review.some((r) => r.test(path))
    const off = validate(rawConfig({ review: { self_check: false, self_check_untested_lines: null, default_always_review: false } }))
    assert.deepEqual({ ...off.review, always_review: undefined },
        { self_check: false, ...REVIEW_LIMITS, self_check_untested_lines: null, custom_limits: false, default_always_review: false, ignore_bots: [], always_review: undefined })
    assert.deepEqual(off.review.always_review, [])   // switched off and nothing added
    const defaults = validate(rawConfig({}))
    const both = validate(rawConfig({ review: { always_review: ['^src/auth/'] } }))
    assert.ok(hits(defaults, 'package.json') && hits(defaults, 'db/migrations/1.sql') && !hits(defaults, 'src/auth/x.js'))
    assert.ok(hits(both, 'src/auth/x.js') && hits(both, 'package.json') && hits(both, 'x.sql'), 'a configured list adds to the defaults')
    assert.equal(validate(rawConfig({ review: { always_review: [] } })).review.always_review.length, defaults.review.always_review.length)   // [] is the neutral value
    const only = validate(rawConfig({ review: { default_always_review: false, always_review: ['^src/auth/'] } }))
    assert.ok(hits(only, 'src/auth/x.js') && !hits(only, 'package.json'), 'defaults off: only the configured paths')
    assert.ok(Object.isFrozen(both.review.always_review))
    bad({ review: { default_always_review: 'no' } }, /review\.default_always_review must be true or false/)
    bad({ review: [] }, /review must be an object/)
    bad({ review: { self_check: 'yes' } }, /review\.self_check must be true or false/)
    bad({ review: { self_check_max_files: 0 } }, /review\.self_check_max_files must be an integer from 1 to 50/)
    bad({ review: { self_check_max_lines: 2001 } }, /review\.self_check_max_lines/)
    bad({ review: { self_check_untested_lines: 0 } }, /review\.self_check_untested_lines/)
    bad({ review: { fix_check_max_lines: 1.5 } }, /review\.fix_check_max_lines/)
    assert.deepEqual(validate(rawConfig({ review: { ignore_bots: ['deployment[bot]'] } })).review.ignore_bots, ['deployment[bot]'])
    bad({ review: { ignore_bots: 'x' } }, /review\.ignore_bots must be a list/)
    bad({ review: { always_review: 'x' } }, /review\.always_review must be a list/)
    bad({ review: { always_review: ['['] } }, /review\.always_review\[0\] is not a valid regex/)
    bad({ review: { nope: 1 } }, /unknown key review\.nope/)
})
