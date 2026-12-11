/**
 * Where the one full verification runs in tiered mode.
 * Only a complete PR with safe labels and file metadata qualifies for local verification.
 * Unknown information and sensitive paths require Actions. The route is re-read before local status posting
 * and again at merge, so changing labels without changing the head cannot weaken a green gate.
 */
import { api } from './gh.mjs'
import { names, ticketsOf } from './risk.mjs'
import { NEVER_DOCS } from './config.mjs'

export const localGate = (description = '') =>
    /^Local (?:quick )?run on |^Local check on |^Inherited from /.test(description)
export const ciGate = (description = '') =>
    /^Actions (?:quick )?run #\d+\b|^Local fallback (?:(?:quick )?run|check) on /.test(description)
/** A gate that ran only the selected tests (`verify.quick_command`): valid only while the pull request's flow is quick. */
export const QUICK_GATE = /^(?:Actions|Local(?: fallback)?) quick run\b/

/** The gate description must match the selected route. A normal local run cannot authorize a High/Critical merge. */
export function validGateSource(route, description) {
    return route === 'local' ? localGate(description) : ciGate(description)
}

/** Configured CI-only paths require a real full Actions run, even in local mode. Unknown metadata cannot waive the policy. */
export function requiresRealCI(cfg, pull, files) {
    const patterns = cfg.verify.ci_only_paths ?? []
    if (!patterns.length) return false
    return !Number.isSafeInteger(pull?.changed_files) || pull.changed_files < 1 || !Array.isArray(files) || files.length !== pull.changed_files || files.some((f) => typeof f?.filename !== 'string' || !f.filename || (f.status === 'renamed' && (typeof f.previous_filename !== 'string' || !f.previous_filename)) || names(f).some((n) => patterns.some((re) => re.test(n))))
}
export const realCIGate = (description = '') => /^Actions run #\d+\b/.test(description) && !/docs only/i.test(description)

/** Pure decision. Tier labels are the policy; only changes to the verification machinery itself override them. */
export function verificationRoute(cfg, pull, files, issues) {
    if (cfg.mode === 'off') return { route: 'ci', reason: 'mode off' }   // TicketFlow is off: the full suite runs in Actions
    if (requiresRealCI(cfg, pull, files)) return { route: 'ci', reason: 'configured CI-only paths or incomplete metadata', realCI: true }
    if (cfg.verify.mode === 'local') {
        // Local verification is only safe for heads in the configured repository.
        if (!pull?.head?.repo?.full_name || pull.head.repo.full_name !== pull.base?.repo?.full_name)
            return { route: 'ci', reason: 'fork or unavailable head repository' }
        return { route: 'local', reason: 'configured local mode' }
    }
    if (cfg.verify.mode !== 'tiered') return { route: 'ci', reason: 'configured CI mode' }
    // The normal local runner cannot safely execute fork heads; they must use Actions.
    if (!pull?.head?.repo?.full_name || pull.head.repo.full_name !== pull.base?.repo?.full_name)
        return { route: 'ci', reason: 'fork or unavailable head repository' }
    const tickets = ticketsOf(pull)
    if ((!tickets.length && cfg.ticketless_policy !== 'risk-based') || issues.length !== tickets.length || issues.some((x) => !x || x.pull_request || !Array.isArray(x.labels)))
        return { route: 'ci', reason: 'ticket or labels unavailable' }
    if (!Number.isSafeInteger(pull.changed_files) || pull.changed_files < 1 ||
        !Array.isArray(files) || files.length !== pull.changed_files ||
        files.some((f) => typeof f?.filename !== 'string' || f.filename.length === 0 || !Number.isInteger(f.additions) || !Number.isInteger(f.deletions)))
        return { route: 'ci', reason: 'incomplete or invalid changed files' }
    const labels = issues.flatMap((x) => x.labels.map((l) => typeof l === 'string' ? l : l?.name))
    if (labels.some((l) => typeof l !== 'string' || l === 'Security' || l.startsWith('Needs:') || (l.startsWith('Tier: ') && l !== 'Tier: Low' && l !== 'Tier: Normal')))
        return { route: 'ci', reason: 'high risk or unresolved decision' }
    // Repo/application-specific review paths must not silently change where full verification runs.
    // Only the universal verification configuration/workflow paths override the ticket tier.
    if (files.some((f) => names(f).some((n) => NEVER_DOCS.some((re) => re.test(n)))))
        return { route: 'ci', reason: 'verification configuration or workflow changed' }
    return { route: 'local', reason: 'Low/Normal ticket with no CI-only paths' }
}

/** Read the exact PR, file list and named tickets; an unreadable input is never assumed safe for local. */
export function routeOfPull(cfg, pull, pr, read = api) {
    if (cfg.mode === 'off') return { route: 'ci', reason: 'mode off' }
    const configured = Boolean(cfg.verify.ci_only_paths?.length)
    if (cfg.verify.mode !== 'tiered' && !configured) return verificationRoute(cfg, pull, null, null)
    const tickets = ticketsOf(pull)
    if (!configured && !tickets.length && cfg.ticketless_policy !== 'risk-based') return { route: 'ci', reason: 'no named ticket' }
    const files = read(`repos/${cfg.repo}/pulls/${pr}/files`, { paginate: true })
    if (requiresRealCI(cfg, pull, files) || cfg.verify.mode !== 'tiered') return verificationRoute(cfg, pull, files, [])
    const issues = tickets.map((n) => read(`repos/${cfg.repo}/issues/${n}`))
    return verificationRoute(cfg, pull, files, issues)
}
