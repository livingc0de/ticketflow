/** Snapshot a bounded set of repository files for local management-command rollback. No remote writes. */
import { lstatSync, readFileSync, writeFileSync, chmodSync, mkdirSync, rmSync, rmdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { relPath } from './manifest.mjs'

export function snapshotFiles(root, paths) {
    const files = new Map(), missingDirs = new Set()
    const stat = (p) => lstatSync(p, { throwIfNoEntry: false })
    const inspect = (rel) => {
        relPath(rel, 'transaction path')
        const parts = rel.split('/')
        for (let i = 1; i < parts.length; i++) {
            const p = join(root, ...parts.slice(0, i)), st = stat(p)
            if (st && !st.isDirectory()) throw Error(rel + ': unsafe parent')
            if (!st) missingDirs.add(p)
        }
        const p = join(root, rel), st = stat(p)
        if (st && !st.isFile()) throw Error(rel + ': not a regular file')
        return { p, st }
    }
    for (const rel of new Set(paths)) {
        const { p, st } = inspect(rel)
        files.set(rel, st ? { bytes: readFileSync(p), mode: st.mode & 0o777 } : null)
    }
    return {
        restore() {
            const failures = []
            for (const [rel, old] of files) {
                try {
                    const { p, st } = inspect(rel)
                    if (old) {
                        mkdirSync(dirname(p), { recursive: true })
                        writeFileSync(p, old.bytes)
                        chmodSync(p, old.mode)
                    } else if (st) rmSync(p)
                } catch (e) { failures.push(rel + ': ' + e.message) }
            }
            for (const dir of [...missingDirs].sort((a, b) => b.length - a.length)) {
                try { rmdirSync(dir) } catch { /* missing or nonempty: preserve other content */ }
            }
            if (failures.length) throw Error('rollback incomplete: ' + failures.join('; '))
        },
    }
}
