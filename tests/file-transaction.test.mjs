import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, chmodSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { tempDir } from './helpers.mjs'
import { snapshotFiles } from '../core/lib/file-transaction.mjs'

test('management rollback restores removed and changed bytes and modes, removes new files, preserves unrelated data', () => {
    const dir = tempDir(), a = join(dir, 'a'), b = join(dir, 'b')
    writeFileSync(a, 'before a'); chmodSync(a, 0o600); writeFileSync(b, 'before b')
    const snapshot = snapshotFiles(dir, ['a', 'b', 'new/stub'])
    rmSync(a); writeFileSync(b, 'changed'); mkdirSync(join(dir, 'new')); writeFileSync(join(dir, 'new/stub'), 'new')
    writeFileSync(join(dir, 'unrelated'), 'keep')
    snapshot.restore()
    assert.equal(readFileSync(a, 'utf8'), 'before a')
    assert.equal(readFileSync(b, 'utf8'), 'before b')
    if (process.platform !== 'win32') assert.equal(statSync(a).mode & 0o777, 0o600)
    assert.ok(!existsSync(join(dir, 'new')))
    assert.equal(readFileSync(join(dir, 'unrelated'), 'utf8'), 'keep')
})
