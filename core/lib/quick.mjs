/**
 * The quick flow's test selection and its post-merge full-run decision. Pure functions, plus a small CLI for CI.
 *
 * `selectTests` picks tracked tests by filename/stem; it is a heuristic, not a coverage proof. Unsafe or empty selections run full verification.
 * `fullRunReasons` decides whether a merged quick PR still needs the full suite, including unmatched paths.
 *
 * CLI (CI scope step): `quick.mjs <PR> [--config f] < changed-names-NUL-separated`  prints the selected tests, space-separated, or nothing;
 *      any error exits 2 with nothing on stdout (a full run).
 *      `quick.mjs --run [--config f]`  runs `verify.quick_command` (the tests are in $TICKETFLOW_TESTS) and passes its exit code through.
 */

import { spawnSync } from 'node:child_process'
import { readFileSync, realpathSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { configPath, DEFAULT_ALWAYS_REVIEW, loadConfig } from './config.mjs'
import { docsOnly } from './docs-only.mjs'
import { api } from './gh.mjs'
import { requiresRealCI } from './verification.mjs'
import { alwaysReviewHit, codeFiles, flowOf, names, TEST, TEST_FILE, tierOf, ticketsOf } from './risk.mjs'

// a test file proper: test_*, *.test.*, *_spec.*, ...; a path in a tests directory that is not one (a helper, a fixture) is shared support
const SAFE = /^[\w.@][\w./@+-]*$/   // no space, quote or glob character: the list is expanded unquoted in a shell command
const MAX_TESTS = 200   // shortcut: a command line limit; a change that selects more runs the full suite
const stem = (p) => p.split('/').at(-1).replace(/\..*$/, '').replace(/^test_/, '').replace(/[._-](test|spec)$/, '')
/** Config files at the repository root and `*.config.*`, `.*rc`: a change there can affect every test. shortcut: a heuristic, add your own paths to review.always_review */
const SHARED_CONFIG = [/^[^/]+$/, /(^|\/)[^/]*\.config\.[^/]+$/, /(^|\/)\.[\w-]*rc(\.\w+)?$/]

/** changed: repo paths of the pull request, tracked: every tracked path -> { ok, tests, unmatched, covers: { code path: its tests }, why } */
export function selectTests(changed, tracked, cfg) {
    const files = new Set(tracked)
    const tests = new Set(), unmatched = [], covers = {}
    let why = null
    const byStem = new Map()
    for (const t of files) if (TEST_FILE.test(t)) {
        const key = stem(t)
        if (!byStem.has(key)) byStem.set(key, [])
        byStem.get(key).push(t)
    }
    for (const p of changed) {
        if (docsOnly([p], cfg)) continue
        if (TEST.test(p)) {
            if (!TEST_FILE.test(p)) why ??= `a test helper or fixture changed (${p})`
            else if (files.has(p)) tests.add(p)
            else why ??= `a test was deleted (${p})`
        } else {
            const hit = byStem.get(stem(p)) ?? []
            if (hit.length) { hit.forEach((t) => tests.add(t)); covers[p] = hit } else unmatched.push(p)
        }
    }
    const list = [...tests].sort()
    why ??= !files.size ? 'no tracked files' : !list.length ? 'no test selected' : list.length > MAX_TESTS ? `more than ${MAX_TESTS} tests selected` : list.some((t) => !SAFE.test(t)) ? 'a selected path is not shell-safe' : null
    return { ok: why === null, tests: list, unmatched, covers, why }
}

/** The selected tests when this pull request runs the quick gate, else null. `read` is the gh api reader. */
export function quickTests(cfg, pull, pr, changed, tracked, read = api) {
    if (cfg.verify.quick_command === null || cfg.mode === 'off') return null
    const tickets = ticketsOf(pull)
    if (!tickets.length) return null
    const perTicket = tickets.map((n) => {
        const issue = read(`repos/${cfg.repo}/issues/${n}`)
        if (issue.pull_request || !Array.isArray(issue.labels)) throw new Error('unreadable ticket')
        return issue.labels.map((l) => l.name ?? l)
    })
    if (flowOf(cfg, perTicket) !== 'quick') return null
    const sel = selectTests(changed, tracked, cfg)
    if (!sel.ok) return null
    if (cfg.verify.ci_only_paths?.some((re) => changed.some((n) => re.test(n)))) return null
    if (cfg.verify.full_before_merge || cfg.verify.ci_only_paths?.length) {
        const files = read(`repos/${cfg.repo}/pulls/${pr}/files`, { paginate: true })
        if (!Array.isArray(files) || !Number.isSafeInteger(pull.changed_files) || files.length !== pull.changed_files || files.some((f) => typeof f?.filename !== 'string' || !f.filename || (f.status === 'renamed' && !f.previous_filename)) || requiresRealCI(cfg, pull, files)) return null
        if (cfg.verify.full_before_merge && fullRunReasons(files, perTicket.flat(), cfg, selectTests(files.flatMap(names), tracked, cfg)).length) return null
    }
    return sel
}

/**
 * Why a merged quick pull request still needs the full suite on the default branch (empty: it does not). `files` are the pull request's files
 * ({ filename, previous_filename?, additions, deletions }), `selection` is selectTests of its paths.
 */
export function fullRunReasons(files, labels, cfg, selection) {
    const out = []
    if (!files.every((f) => typeof f?.filename === 'string' && Number.isInteger(f.additions) && Number.isInteger(f.deletions))) return ['the file list could not be read']
    const tier = tierOf(labels)
    if (tier === 'High' || tier === 'Critical') out.push(`Tier: ${tier}`)
    const floors = [...DEFAULT_ALWAYS_REVIEW, /^\.github\//, /^\.ticketflow\//, ...cfg.gate.ci_files]
    for (const f of files) {
        const hit = alwaysReviewHit(f, cfg)
        if (hit) out.push(`path ${hit} always needs a review`)
        else {
            const n = names(f).find((x) => floors.some((re) => re.test(x)) || (!docsOnly([x], cfg) && SHARED_CONFIG.some((re) => re.test(x))))
            if (n) out.push(`shared or verification file ${n}`)
        }
    }
    const lines = codeFiles(files, cfg).reduce((n, f) => n + f.additions + f.deletions, 0)
    if (lines > cfg.review.self_check_max_lines) out.push(`${lines} changed code lines (limit ${cfg.review.self_check_max_lines})`)
    if (!selection.ok) out.push(`test selection undeterminable (${selection.why})`)
    // a test this pull request adds next to its own code is no evidence that the code was already covered
    const added = new Set(files.filter((f) => f.status === 'added').map((f) => f.filename))
    const stubbed = Object.entries(selection.covers ?? {}).filter(([, ts]) => ts.every((t) => added.has(t))).map(([p]) => p)
    const uncovered = [...selection.unmatched, ...stubbed]
    if (uncovered.length) out.push(`code without a matching existing test: ${uncovered.slice(0, 5).join(', ')}`)
    return [...new Set(out)]
}

/** Revalidate a quick status against current policy at wait and merge; no extra tree read unless opted in. */
export function quickGateAllowed(cfg, pull, found, read = api) {
    if (found.flow !== 'quick') return false
    if (requiresRealCI(cfg, pull, found.files)) return false
    if (!cfg.verify.full_before_merge) return true
    if (!Array.isArray(found.files) || !Number.isSafeInteger(pull.changed_files) || found.files.length !== pull.changed_files || found.files.some((f) => typeof f?.filename !== 'string' || !f.filename || (f.status === 'renamed' && !f.previous_filename))) return false
    const tree = read(`repos/${cfg.repo}/git/trees/${pull.head.sha}?recursive=1`)
    if (tree.truncated || !Array.isArray(tree.tree)) return false
    return fullRunReasons(found.files, found.labels, cfg, selectTests(found.files.flatMap(names), tree.tree.filter((t) => t.type === 'blob').map((t) => t.path), cfg)).length === 0
}

const isMain = () => { try { return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href } catch { return false } }
if (isMain()) {
    try {
        const { values, positionals } = parseArgs({ options: { config: { type: 'string' }, run: { type: 'boolean' } }, allowPositionals: true })
        const cfg = loadConfig(values.config ?? configPath(dirname(fileURLToPath(import.meta.url))))
        if (values.run) {
            if (positionals.length || cfg.verify.quick_command === null) throw new Error('usage: quick.mjs --run (needs verify.quick_command)')
            const r = spawnSync('bash', ['-c', cfg.verify.quick_command], { stdio: 'inherit' })
            process.exit(r.status ?? 1)
        }
        if (positionals.length !== 1 || !/^\d+$/.test(positionals[0])) throw new Error('usage: quick.mjs <PR> [--config f] < changed names | quick.mjs --run')
        const changed = readFileSync(0, 'utf8').split('\0').filter(Boolean)
        const tracked = spawnSync('git', ['ls-files', '-z'], { encoding: 'utf8', maxBuffer: 1 << 26 })
        if (tracked.status !== 0) throw new Error('git ls-files failed')
        const sel = quickTests(cfg, api(`repos/${cfg.repo}/pulls/${positionals[0]}`), positionals[0], changed, tracked.stdout.split('\0').filter(Boolean))
        if (sel) console.log(sel.tests.join(' '))
    } catch (e) {
        console.error(`quick: ${e.message}`)
        process.exit(2)
    }
}
