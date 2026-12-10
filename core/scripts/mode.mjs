#!/usr/bin/env node
/**
 * The operating mode of TicketFlow: `advanced` (default), `quick` or `off`.
 *
 * Usage: mode.mjs [get] [--config f]       prints the mode
 *        mode.mjs set <mode> [--config f]  validates and writes `mode`, then renders the files that follow from it
 *
 * `set` changes the working tree only: commit the config and the rendered files on a branch and merge the pull request. The scripts and local-verify
 * read the default branch's config, and the CI scope step the base side of the pull request, so the mode takes effect there when it merges. Exit: 0 = done, 1 = a conflict or failed transition (restore previous files),
 * 2 = usage, config or recovery error.
 */

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cli, main } from '../lib/cli.mjs'
import { validate, writeConfigFile } from '../lib/config.mjs'
import { snapshotFiles } from '../lib/file-transaction.mjs'

const MODES = ['advanced', 'quick', 'off']
const { positionals, cfg, configFile } = cli(import.meta.url, 'mode', '[get] | set <advanced|quick|off> [--config f]', {},
    (p) => p.length === 0 || (p.length === 1 && p[0] === 'get') || (p.length === 2 && p[0] === 'set' && MODES.includes(p[1])))

main('mode', () => {
    if (positionals[0] !== 'set') return void console.log(cfg.mode)
    const top = dirname(dirname(configFile))
    if (basename(dirname(configFile)) !== '.ticketflow' || basename(configFile) !== 'config.json') throw new Error(`set needs <repo>/.ticketflow/config.json, got ${configFile}`)   // render reads that file
    const raw = JSON.parse(readFileSync(configFile, 'utf8'))
    const next = { ...raw, mode: positionals[1] }
    validate(next)
    const here = dirname(fileURLToPath(import.meta.url))
    const canonical = join(here, '..')
    const calls = [[join(here, 'render.mjs'), join(canonical, 'templates'), top]]
    if (existsSync(join(top, '.ticketflow', 'skills')) || existsSync(join(top, 'core', 'skills'))) {
        const installed = existsSync(join(top, '.ticketflow', 'skills')) ? join(top, '.ticketflow') : join(top, 'core')
        calls.push([join(here, 'gen-stubs.mjs'), installed, top])
    }
    const paths = ['.ticketflow/config.json']
    for (const args of calls) {
        const preview = spawnSync(process.execPath, [...args, '--preview-mode', next.mode], { encoding: 'utf8' })
        if (preview.stderr) process.stderr.write(preview.stderr)
        if (preview.status !== 0) { if (preview.stdout) process.stdout.write(preview.stdout); return 1 }
        const plan = preview.stdout.split(/\r?\n/).find((line) => line.startsWith('mode-plan: '))
        if (!plan) throw Error('mode preview did not return a file plan')
        paths.push(...JSON.parse(plan.slice('mode-plan: '.length)))
    }
    const snapshot = snapshotFiles(resolve(top), paths)
    try {
        writeConfigFile(configFile, next)
        for (const args of calls) {
            const result = spawnSync(process.execPath, args, { stdio: 'inherit' })
            if (result.status !== 0) throw Error('integration update failed')
        }
    } catch (e) {
        snapshot.restore()
        console.error('mode: restored previous files: ' + e.message)
        return 1
    }
    console.log(`mode: ${next.mode} written to ${configFile}`)
    console.log('next: commit the config and the rendered files on a branch and merge the pull request; CI and local-verify use the default branch until then.')
    if (positionals[1] === 'off') console.log('Required to finish the requested off switch (GitHub side): run `protect.mjs --apply --release-gate` after the merge; report any admin/API blocker rather than claiming fully off. Preserve unrelated protections. Back on: `protect.mjs` (plan), then `--apply`.')
    return 0
})
