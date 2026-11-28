#!/usr/bin/env node
/** Regression coverage for §65's documented Windows contributor path. */
import { strict as assert } from 'node:assert'
import { spawnSync } from 'node:child_process'

if (process.platform !== 'win32') {
  console.log('WSL integration: run this test on Windows with WSL installed.')
  process.exit(0)
}

// This is an actual shell step, not one of the Node-only steps the runner executes on Windows.
// It failed before the fix because Bash received C:\\...\\.ci-step.sh as a Linux filename.
const result = spawnSync(process.execPath, [
  'tools/run-ci-job.mjs', 'invariants', '--wsl', '--only=release profile unwinds',
], { encoding: 'utf8' })
assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
assert.match(result.stdout, /1 of 1 step\(s\).*pass/)
assert.doesNotMatch(result.stderr, /No such file or directory/)
console.log('WSL integration: the documented shell check runs successfully.')
