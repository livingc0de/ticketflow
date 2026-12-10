import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const docs = ['README.md', 'START.md', ...readdirSync(join(root, 'core/docs')).filter((f) => f.endsWith('.md')).map((f) => `core/docs/${f}`)]

test('every relative link in README.md, START.md and core/docs/*.md resolves', () => {
    const broken = []
    for (const doc of docs) {
        const source = readFileSync(join(root, doc), 'utf8')
        const targets = [...source.matchAll(/\]\(([^)\s]+)\)/g), ...source.matchAll(/href="([^"]+)"/g)]
        for (const [, target] of targets) {
            if (/^[a-z]+:|^#/.test(target)) continue
            const path = join(root, dirname(doc), target.split('#')[0])
            // core/docs is copied into user repos: its links must stay inside it
            if (!existsSync(path) || (doc.startsWith('core/docs/') && relative(join(root, 'core/docs'), path).startsWith('..'))) broken.push(`${doc}: ${target}`)
        }
    }
    assert.deepEqual(broken, [])
})

test('documentation catalogs cover shipped commands, modules, skills, roles and practices', () => {
    const read = (file) => readFileSync(join(root, 'core/docs', file), 'utf8')
    const commands = read('COMMANDS.md'), developer = read('DEVELOPER.md')
    const agents = read('AGENT-GUIDE.md'), practices = read('PRACTICES.md')
    const missing = []
    const check = (entries, content, format, label) => {
        for (const name of entries) if (!content.includes(format(name))) missing.push(label + ': ' + name)
    }
    const names = (dir, suffix) => readdirSync(join(root, dir)).filter((n) => n.endsWith(suffix))
    const directories = (dir) => readdirSync(join(root, dir), { withFileTypes: true })
        .filter((entry) => entry.isDirectory()).map((entry) => entry.name)
    check(names('core/scripts', '.mjs'), commands, (n) => n, 'command')
    check(names('core/lib', '.mjs'), developer, (n) => '\`' + n.slice(0, -4) + '\`', 'module')
    for (const dir of ['skills', 'core/skills']) {
        check(directories(dir).filter((n) => existsSync(join(root, dir, n, 'SKILL.md'))),
            agents, (n) => 'skills/' + n + '/SKILL.md', 'skill')
    }
    check(names('core/agents', '.md'), agents, (n) => n.slice(0, -3), 'role')
    check(directories('practices'), practices, (n) => '\`' + n + '\`', 'practice')
    assert.deepEqual(missing, [])
})
