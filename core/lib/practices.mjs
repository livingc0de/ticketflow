// Advisory catalog and bounded, filename-based detection. Never modifies config or application code.
import { PRACTICES } from './config.mjs'

const CATALOG = {
    'live-verify': ['Quality', 'Prove important UI flows in a running application, not just unit tests.', /(^|\/)(playwright\.config[^/]*|cypress\.config[^/]*|e2e\/|cypress\/)/i],
    'runtime-settings': ['Architecture', 'Change operational values without redeploying, with safe validation and rollout.', /(^|\/)(settings\/|settings[^/]*\.(sql|json|ts|js|py)|runtime[-_]config[^/]*)/i],
    i18n: ['Application', 'Keep translated copy and locale behavior consistent when adding languages.', /(^|\/)(locales|i18n|translations|messages)\/|(^|\/)i18n\.[^/]+$/i],
    database: ['Application', 'Change persistent data safely, including schemas, migrations and permissions.', /(^|\/)(migrations|prisma|supabase)\/|(^|\/)(schema\.sql|schema\.prisma|drizzle\.config[^/]*)$/i],
    'provider-adapters': ['Architecture', 'Replace external vendors without rewriting features; keep vendor code isolated.', /(^|\/)(providers|adapters|integrations)\/|(^|\/)(stripe|twilio|openai|resend|mailer)[^/]*\.(ts|js|mjs|py)$/i],
    'api-endpoints': ['Integration', 'Build consistent, validated, authorized APIs and tests.', /(^|\/)(api|routes|controllers)\/|(^|\/)openapi[^/]*\.(json|ya?ml)$/i],
    'ui-screens': ['Application', 'Keep UI accessible, responsive and consistent with existing components.', /(^|\/)(components|screens|pages|views)\/|\.([jt]sx|vue|svelte|astro)$/i],
    'domain-guides': ['Architecture', 'Route agents to small, relevant domain rules rather than loading large instructions.', /(^|\/)(docs\/agents\/|[^/]+\/AGENTS\.md$|CONTEXT\.md$)/i],
    'deploy-gating': ['Quality', 'Deploy the verified commit rather than trusting an unrelated green check.', /(^|\/)\.github\/workflows\/[^/]*(deploy|release|publish)[^/]*\.ya?ml$/i],
    'analytics-events': ['Application', 'Keep product event names, payloads and privacy rules consistent.', /(^|\/)(analytics|telemetry|tracking)\/|(^|\/)analytics\.[^/]+$/i],
    'adaptive-efficiency': ['Quality', 'Optionally learn from approved local session evidence to reduce repeated work.', null],
    'config-driven': ['Architecture', 'Change settings, rules or branding in their canonical data, not feature code.', /(^|\/)(config\/|config\.(json|ya?ml|toml)|settings\/|settings\.json|branding\/|[^/]+\.config\.json)/i],
    'integration-contracts': ['Integration', 'Keep independently released services, SDKs and consumers compatible.', /(^|\/)(contracts|schemas|callbacks|webhooks)\/|(^|\/)(openapi|asyncapi)[^/]*\.(json|ya?ml)$|(^|\/)[^/]+\.proto$/i],
    'reusable-engine': ['Architecture', 'Reuse a generic engine across products or tenants without consumer-specific forks.', /(^|\/)(engine|tenants|profiles|white-label|whitelabel)\/|(^|\/)[^/]*(tenant|host|engine)[-_]profile[^/]*\.(json|ts|js)$/i],
    'embedded-ui': ['Integration', 'Embed UI into host applications with validated branding, theme, locale and events.', /(^|\/)(embed|embeds|web-components|custom-elements)\/|(^|\/)[^/]*embed[^/]*\.(ts|tsx|js|mjs|html|astro)$/i],
}
export const PRESETS = Object.freeze({
    minimal: [],
    modular: ['config-driven', 'provider-adapters', 'domain-guides'],
    web: ['ui-screens', 'api-endpoints', 'i18n', 'live-verify', 'config-driven'],
    saas: ['config-driven', 'runtime-settings', 'provider-adapters', 'api-endpoints', 'database', 'ui-screens', 'live-verify'],
    platform: ['config-driven', 'provider-adapters', 'integration-contracts', 'reusable-engine', 'embedded-ui', 'domain-guides'],
})

export function catalog() {
    return PRACTICES.map(name => {
        const [group, benefit] = CATALOG[name]
        return { name, group, benefit }
    })
}

// Exclude generated/managed and dependency paths. A tracked filename is evidence, not proof.
const excluded = /(^|\/)(\.git|\.ticketflow|\.worktrees|node_modules|vendor|dist|build|coverage|\.next|\.cache)(\/|$)|^(\.agents|\.claude|\.codex|\.cursor|\.gemini|\.antigravity)\//i
export function recommend(paths, { preset, enabled = [], dependencies = [] } = {}) {
    if (preset !== undefined && !Object.hasOwn(PRESETS, preset)) throw new Error('unknown preset: ' + preset)
    const source = [...new Set(paths.filter(p => !excluded.test(p)))].sort()
    const providers = dependencies.filter(p => /^(stripe|twilio|resend|openai|@anthropic-ai\/sdk|@aws-sdk\/|@google-cloud\/|posthog|@sendgrid\/|@supabase\/)/i.test(p))
    return catalog().map(row => {
        const pattern = CATALOG[row.name][2]
        const evidence = pattern ? source.filter(p => pattern.test(p)).slice(0, 3) : []
        if (row.name === 'provider-adapters') evidence.push(...providers.slice(0, 3).map(p => 'dependency: ' + p))
        const planned = preset !== undefined && PRESETS[preset].includes(row.name)
        return { ...row, enabled: enabled.includes(row.name), suggestion: enabled.includes(row.name) ? 'keep' : evidence.length || planned ? 'consider' : 'optional', evidence, ...(planned ? { preset } : {}) }
    })
}
