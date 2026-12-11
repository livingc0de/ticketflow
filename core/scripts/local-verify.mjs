#!/usr/bin/env node
/**
 * The normal local gate in local mode or tiered mode (Low/Normal safe PRs), or the refused-Actions fallback: run the configured verify command on the exact, up-to-date head of a pull request (or on a
 * default-branch commit) in a clean worktree, then post the result as the commit status `gate.context` (and, for a PR, one comment).
 * Run by the implementing agent, never by a timer: either the tiered route permits local or `pr-wait` reports `Fallback: allowed`.
 *
 * Usage: local-verify.mjs <pr | 40-hex sha>
 * Exit: 0 = success posted; 1 = failure posted, or nothing posted (timeout, head moved, behind, a doubt); 2 = usage or config error;
 *       3 = refused (the fallback is not allowed, a fork, another base, or this runtime differs from origin/<default_branch>).
 *
 * Fail-closed: the selected tiered local route or the refused-Actions fallback must still apply before and after running on the same head.
 * A failure is posted too (the status stays the last verdict, so a merge gate sees red at once); a `failure local ...` status
 * stays re-runnable while Actions still refuses the job. A red that got a runner or ran a step on Actions is never replaced.
 * The verify runs the code under test as you, with your HOME: only run branches you would run anyway, and run the default branch's copy of this script.
 * Needs `timeout` (coreutils; on macOS: brew install coreutils) and `gh` >= 2.48.
 */

import { spawnSync } from 'node:child_process'
import { closeSync, mkdirSync, openSync, readdirSync, realpathSync, rmSync, statSync, existsSync } from 'node:fs'
import { homedir, hostname, machine } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { configPath, loadConfig } from '../lib/config.mjs'
import { docsOnly } from '../lib/docs-only.mjs'
import { description as inheritedDescription, inherit } from '../lib/inherit.mjs'
import { api as paginatedApi } from '../lib/gh.mjs'
import { quickTests } from '../lib/quick.mjs'
import { routeOfPull } from '../lib/verification.mjs'

class Exit extends Error {
    constructor(code, message) { super(message); this.code = code }
}
const stop = (code, message) => { throw new Exit(code, message) }

const here = dirname(fileURLToPath(import.meta.url))
let cfg, target, root
try {
    const { positionals } = parseArgs({ options: {}, allowPositionals: true })
    ;[target] = positionals
    if (positionals.length !== 1 || !/^(\d+|[0-9a-f]{40})$/.test(target)) throw new Error('usage: local-verify.mjs <pr | 40-hex sha>')
    const path = configPath(here)   // always the checked-out config: it is verified below to equal origin's
    cfg = loadConfig(path)
    if (cfg.mode === 'off') throw Error('TicketFlow is off; run ordinary repository checks instead')
    root = dirname(dirname(path))
} catch (e) {
    console.error(`local-verify: ${e.message}`)
    process.exit(2)
}
const isPr = /^\d+$/.test(target)
const rt = relative(root, dirname(realpathSync(here)))   // the runtime folder: .ticketflow, or core in the ticketflow repo
const base = cfg.default_branch
const origin = `refs/remotes/origin/${base}`   // fully qualified: a tag called origin/<branch> must not shadow it
const host = hostname().split('.')[0]

const run = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26, ...opts })
const git = (...args) => run('git', ['-C', root, ...args], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })
const ghApi = (path) => {
    const r = run('gh', ['api', path])
    if (r.status !== 0) throw new Error(`gh api ${path} failed`)
    return JSON.parse(r.stdout)
}
// In local mode, or tiered mode for a Low/Normal same-repo PR, this is a normal local gate without an Actions refusal.
// High/Critical paths must still pass the refused-Actions guard; configured CI-only paths never permit fallback.
const localRoute = () => {
    if (!isPr || !['local', 'tiered'].includes(cfg.verify.mode)) return false
    try {
        return routeOfPull(cfg, ghApi(`repos/${cfg.repo}/pulls/${target}`), target).route === 'local'
    } catch { return false }
}
const waitCi = () => {
    const r = run(process.execPath, [join(here, 'pr-wait.mjs'), target, '--once', '--ci-only'])
    const behindNote = `${base} moved: gh pr update-branch ${target} (new head, new CI)`
    return { status: r.status, behind: r.status === 1 && (r.stdout ?? '').split(/\r?\n/).includes(behindNote) }
}
const allowed = () => {
    if (localRoute()) {
        // Tiered local verification may not replace a runner-backed Actions failure. Pending, green and refused-before-run results remain valid local paths.
        if ((cfg.verify.mode === 'tiered' || cfg.verify.ci_only_paths?.length)) {
            const ci = waitCi()
            if (ci.status === 1 && !ci.behind) return null
        }
        return 'routine'
    }
    return waitCi().status === 3 ? 'fallback' : null
}

/** Checks the agent stubs and (unless `stubsOnly`) verifies in a clean worktree of `sha`; returns { state, log, stale }. A timeout or a signal posts nothing. */
function checkHead(sha, stubsOnly = false, quick = null) {
    const wt = join(homedir(), '.cache', 'ticketflow-verify', cfg.repo.replace('/', '__'), sha.slice(0, 12))
    const log = `${wt}.log`
    mkdirSync(dirname(wt), { recursive: true, mode: 0o700 })
    const lock = `${wt}.lock`
    try { mkdirSync(lock, { mode: 0o700 }) } catch (e) {
        if (e.code === 'EEXIST') stop(1, 'verification already running for this head (or an abandoned lock); check the existing run before retrying')
        throw e
    }
    try {
        // A run killed outright (SIGKILL, a stopped background task) cannot remove its checkout: drop this repo's other checkouts older than a day
        // (a run is limited to 6 hours) and logs older than a week. Pruning never blocks a run.
        try {
            for (const name of readdirSync(dirname(wt))) {
                const p = join(dirname(wt), name)
                if (p === wt || p === log || !/^[0-9a-f]{12}(?:\.log)?$/.test(name) || existsSync(`${p.replace(/\.log$/, '')}.lock`)) continue
                const age = Date.now() - statSync(p).mtimeMs
                if (name.endsWith('.log')) { if (age > 7 * 86_400_000) rmSync(p, { force: true }) }
                else if (age > 86_400_000) { git('worktree', 'remove', '--force', p); rmSync(p, { recursive: true, force: true }) }
            }
        } catch { /* a leftover that cannot be removed is left for the next run */ }
        git('worktree', 'remove', '--force', wt); rmSync(wt, { recursive: true, force: true }); git('worktree', 'prune')   // a run killed earlier left one
        if (git('worktree', 'add', '-q', '--detach', wt, sha).status !== 0) stop(1, 'cannot create the worktree; nothing posted')
        // The previous log may have permissive permissions; replace it rather than opening it in place.
        rmSync(log, { force: true })
        const fd = openSync(log, 'wx', 0o600)
        try {
            // The agent stubs first, like the CI job: the checked-out generator against the checked-out runtime.
            const stubs = run(process.execPath, [join(rt, 'scripts', 'gen-stubs.mjs'), rt, '.', '--check'], { cwd: wt, env: { HOME: homedir(), PATH: process.env.PATH, CI: 'true' }, stdio: ['ignore', fd, fd] })
            if (stubs.error || stubs.signal) stop(1, `the stub check did not finish (${stubs.error?.message ?? stubs.signal}); nothing posted (log: ${log})`)
            if (stubs.status !== 0) return { state: 'failure', log, stale: true }
            if (stubsOnly) return { state: 'success', log }
            const { install, command, quick_command, timeout_min: min } = cfg.verify
            const cmd = quick ? quick_command : command   // a quick run: the selected tests only, in $TICKETFLOW_TESTS
            // A clean environment with CI=true: the caller's other variables stay out of the install scripts and tests of the code under test.
            const r = run('timeout', ['-k', '30', String(min * 60), 'bash', '-c', install ? `(${install}) && (${cmd})` : cmd], {
                cwd: wt, env: { HOME: homedir(), PATH: process.env.PATH, CI: 'true', ...(quick ? { TICKETFLOW_TESTS: quick.tests.join(' ') } : {}) }, stdio: ['ignore', fd, fd],
            })
            if (r.error) stop(1, `cannot run timeout (coreutils): ${r.error.message}; nothing posted`)
            if (r.status === 124) stop(1, `timed out after ${min} min; nothing posted (log: ${log})`)
            if (r.signal) stop(1, `killed by ${r.signal}; nothing posted (log: ${log})`)
            return { state: r.status === 0 ? 'success' : 'failure', log }
        } finally {
            closeSync(fd)
            git('worktree', 'remove', '--force', wt)
        }
    } finally { rmSync(lock, { recursive: true, force: true }) }
}

function main() {
    // 1-3. Refuse to run a runtime that differs from the default branch's: a pull request must not widen or neuter its own fallback.
    if (git('fetch', '-q', 'origin', `+refs/heads/${base}:${origin}`).status !== 0) stop(1, `cannot fetch origin ${base}; nothing posted`)
    const runtime = [join(rt, 'scripts'), join(rt, 'lib'), '.ticketflow/config.json']
    const diff = git('diff', '--quiet', origin, '--', ...runtime)
    const extra = git('ls-files', '--others', '--', ...runtime)   // `diff` ignores untracked files (ignored ones too, listed without --exclude-standard)
    if (extra.status === 0 && extra.stdout.trim()) diff.status = 1
    else if (extra.status !== 0) diff.status = extra.status
    if (diff.status === 1) stop(3, `this runtime differs from origin/${base}: run it from a checkout whose ticketflow runtime equals origin/${base}, e.g. the default branch's worktree${extra.stdout.trim() ? `; untracked files: ${extra.stdout.trim().split('\n').join(', ')}` : ''}`)
    if (diff.status !== 0) stop(1, 'cannot compare the runtime with origin; nothing posted')

    // 4. Guard.
    const method = allowed()
    const fallbackWording = method === 'fallback' && cfg.verify.mode === 'tiered'   // the tiered Actions route accepts only fallback wording
    if (!method) stop(3, `neither tiered local verification nor the refused-Actions fallback is allowed; nothing posted`)

    // 5. The target is runnable and up to date.
    let sha = target
    const readHead = () => {
        const p = ghApi(`repos/${cfg.repo}/pulls/${target}`)
        return { sha: p.head.sha, same: p.head.repo?.full_name === p.base.repo.full_name, base: p.base.ref, draft: p.draft === true }
    }
    if (isPr) {
        let pr
        try { pr = readHead() } catch (e) { stop(1, `${e.message}; nothing posted`) }
        if (!pr.same) stop(3, 'a fork head (or a deleted fork) never runs locally')
        if (pr.base !== base) stop(3, `the base is not ${base}; nothing posted`)
        sha = pr.sha
        if (git('fetch', '-q', 'origin', `refs/pull/${target}/head`).status !== 0) stop(1, 'cannot fetch the pull request head; nothing posted')
        if (git('rev-parse', 'FETCH_HEAD').stdout.trim() !== sha) stop(1, 'the head moved while fetching: run again')
        const behind = git('merge-base', '--is-ancestor', origin, sha).status
        if (behind === 1) {   // 1 = not an ancestor; any other code is an error, not "behind"
            const up = run('gh', ['pr', 'update-branch', target, '-R', cfg.repo])
            stop(1, up.status === 0 ? `the head was behind ${base}; updated the branch, wait for the new head and run again` : `the head is behind ${base} and gh pr update-branch failed; nothing posted`)
        }
        if (behind !== 0) stop(1, `cannot compare the head with ${base} (git exit ${behind}); nothing posted`)
    } else if (git('merge-base', '--is-ancestor', sha, origin).status !== 0) stop(1, `${sha} is not on origin/${base}; nothing posted`)

    // 6. Decide the result: inherit, docs-only, or a full run (always, for a sha).
    let desc, how, state = 'success', log = '', stale = false
    if (isPr && cfg.gate.inherit && (method === 'routine' || cfg.verify.mode !== 'tiered')) {
        try {
            const r = inherit(ghApi, cfg, target, sha)
            if (r.root) { desc = inheritedDescription(cfg, r.root); how = `${desc}; inherited, agent stubs checked, no verify run` }
        } catch { /* any doubt is a full run */ }
    }
    if (desc) ({ state, log, stale } = checkHead(sha, true))   // inherited: the stubs are still checked, as in CI
    if (!desc && isPr) {
        const d = git('diff', '-z', '--no-renames', '--name-only', origin, sha)
        if (d.status === 0 && docsOnly(d.stdout.split('\0').filter(Boolean), cfg)) {
            desc = `${fallbackWording ? 'Local fallback check' : 'Local check'} on ${host}, docs only`; how = `${desc}; agent stubs checked, no verify run`
            ;({ state, log, stale } = checkHead(sha, true))
        }
    }
    // The quick flow: only the selected tests (verify.quick_command), when the ticket's flow is quick and the selection is determinable; any doubt is the full command.
    const quickPlan = () => {
        if (!isPr || cfg.verify.quick_command === null) return null
        try {
            const changed = git('diff', '-z', '--no-renames', '--name-only', origin, sha), tracked = git('ls-tree', '-r', '-z', '--name-only', sha)
            if (changed.status !== 0 || tracked.status !== 0) return null
            return quickTests(cfg, ghApi(`repos/${cfg.repo}/pulls/${target}`), target, changed.stdout.split('\0').filter(Boolean), tracked.stdout.split('\0').filter(Boolean), (path, opts) => opts?.paginate ? paginatedApi(path, opts) : ghApi(path))
        } catch { return null }
    }
    let quick = null
    if (!desc) {
        quick = quickPlan()
        desc = `${fallbackWording ? 'Local fallback' : 'Local'} ${quick ? 'quick run' : 'run'} on ${host} (${machine()}, Node ${process.versions.node})`
        how = `${desc}, ${quick ? `quick command on ${quick.tests.length} selected test file(s)` : "verify command"} on the exact head, ${method === 'fallback' ? 'Actions refused the job' : 'local verification'}`
        ;({ state, log, stale } = checkHead(sha, false, quick))
    }
    if (stale) { desc = `Local check on ${host}, agent stubs out of date`; how = `${desc} (run gen-stubs), no verify run` }

    // 7. Recheck right before posting: the head is unchanged and the guard still says so.
    const where = log && ` (log: ${log})`
    if (allowed() !== method) stop(1, `the verification route or fallback eligibility changed; nothing posted${where}`)
    if (quick && !stale && !quickPlan()) stop(1, `the flow changed while the quick run was going (a label, the mode or the test selection); nothing posted${where}`)
    let now = null
    if (isPr) {   // after the guard, so the guard cannot have judged a newer head than the one confirmed here
        try { now = readHead() } catch { stop(1, `cannot re-read the head; nothing posted${where}`) }
        if (now.sha !== sha || !now.same || now.base !== base) stop(1, `the head or its base changed; nothing posted${where}`)
    }

    // 8. Publish: the PR comment (PR mode), then the status that links it.
    let url = ''
    if (isPr) {
        const body = `### ${cfg.gate.context}: ${state === 'success' ? 'Passed' : 'Failed'}\n\nCommit ${sha.slice(0, 7)}, **${state}**. ${how}.\n${state === 'success' ? '' : '\nRaw command output is retained in the private local verification log; inspect it locally.\n'}`
        const c = run('gh', ['pr', 'comment', target, '-R', cfg.repo, '--body-file', '-'], { input: body })
        if (c.status !== 0) stop(1, `cannot post the comment; nothing posted${where}`)
        url = c.stdout.trim()
    }
    const post = run('gh', ['api', `repos/${cfg.repo}/statuses/${sha}`, '-f', `state=${state}`, '-f', `context=${cfg.gate.context}`, '-f', `description=${desc.slice(0, 140)}`, ...(url ? ['-f', `target_url=${url}`] : [])])
    if (post.status !== 0) stop(1, `cannot post the status${isPr ? ' (the comment was posted)' : ''}${where}`)
    console.log(`${cfg.gate.context}=${state} posted on ${sha.slice(0, 7)}${log && ` (log: ${log})`}`)
    if (state !== 'success') return 1

    // The gate is posted first, so the run that "ready for review" starts finds it; a ready PR with no gate fails its Actions check for good.
    if (isPr && method === 'routine' && now?.draft) {
        const ready = run('gh', ['pr', 'ready', target, '-R', cfg.repo])
        console.log(ready.status === 0 ? `marked #${target} ready` : `not marked ready: gh pr ready ${target} -R ${cfg.repo}`)
    }

    // 9. A passing default-branch commit moves the deploy branch: a plain push, never forced.
    const deploy = cfg.deploy_branch
    if (!isPr && deploy) {
        git('fetch', '-q', 'origin', `+refs/heads/${deploy}:refs/remotes/origin/${deploy}`)   // so a stale local view of the branch is not mistaken for "already past"
        const p = git('push', '--porcelain', 'origin', `${sha}:refs/heads/${deploy}`)
        if (p.status === 0) console.log(`${deploy} -> ${sha.slice(0, 7)}`)
        // only a plain "[rejected]" (non-fast-forward) is "not moved"; "[remote rejected]" (a hook or protection declined) is an error
        else if (/\t\[rejected\] \((non-fast-forward|fetch first)\)/.test(p.stdout)) console.log(`${deploy} not moved: already past or diverged from ${sha.slice(0, 7)}`)
        else stop(1, `${cfg.gate.context} is posted but ${deploy} was not moved: git push origin ${sha}:refs/heads/${deploy}\n${p.stdout}${p.stderr}`)
    }
    return 0
}

try {
    process.exitCode = main()
} catch (e) {
    if (!(e instanceof Exit)) throw e
    console.error(`local-verify: ${e.message}`)
    process.exitCode = e.code
}
