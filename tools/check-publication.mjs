#!/usr/bin/env node
/** Publication checks for §65's documentation and §72.1's repository boundary. */
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const read = path => readFileSync(join(root, path), 'utf8')
const problems = []
const sources = JSON.parse(read('LICENSES/sources.json'))
for (const source of sources) {
  const file = `LICENSES/${source.localPath}`
  if (!existsSync(join(root, file))) { problems.push(`missing ${file}`); continue }
  const actual = createHash('sha256').update(readFileSync(join(root, file))).digest('hex')
  if (actual !== source.sha256) problems.push(`${file}: changed from its pinned upstream bytes`)
  if (!/^[a-f0-9]{40}$/.test(source.commit)) problems.push(`${file}: source is not pinned to a commit`)
}
const covered = new Set(sources.flatMap(source => source.covers))
for (const name of readdirSync(join(root, 'drivers/ros2_control/urdf')).filter(name => name.endsWith('.urdf'))) {
  const header = read(`drivers/ros2_control/urdf/${name}`).slice(0, 2200)
  if (/Skynet's provenance/.test(header) && !covered.has(name)) problems.push(`${name}: no upstream notice in LICENSES/sources.json`)
}
const bundle = read('packaging/bundle.sh')
if (!bundle.includes('"$REPO/NOTICE"') || !bundle.includes('"$REPO/LICENSES"')) problems.push('release bundle omits NOTICE or LICENSES')
const executable = execFileSync('git', ['ls-files', '--stage', 'packaging/bundle.sh'], { cwd: root, encoding: 'utf8' })
if (!executable.startsWith('100755 ')) problems.push('packaging/bundle.sh is not executable in Git; the Linux package job cannot start it')
const readme = read('README.md')
if (!readme.slice(0, 1400).includes('does not block unsafe commands')) problems.push('README opening omits the Guest-tier limit')
if (/curl[^\n]+get\.sh/.test(readme)) problems.push('README advertises the binary installer before the first release')
for (const name of readdirSync(join(root, 'drivers'), { withFileTypes: true }).filter(entry => entry.isDirectory())) {
  const path = `drivers/${name.name}/README.md`
  if (!existsSync(join(root, path))) continue
  if (/DRY-COVERAGE|Phase\s+\d|this session|the owner|owner's/.test(read(path).split('\n').slice(0, 12).join('\n'))) problems.push(`${path}: opens with internal development history`)
}
// Check every public Markdown document, including driver guides outside the smaller golden path.
const tracked = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean)
for (const path of [...new Set(tracked)].filter(path => path.endsWith('.md') && existsSync(join(root, path)))) {
  const body = read(path).replace(/```[^\n]*\n[\s\S]*?```/g, '')
  for (const [, target] of body.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    if (/^(?:[a-z]+:|#|\/)/i.test(target)) continue
    const destination = resolve(root, dirname(path), decodeURIComponent(target.split('#')[0]))
    if (!existsSync(destination)) problems.push(`${path}: broken link ${target}`)
  }
}
if (problems.length) {
  for (const problem of problems) console.error(`::error::${problem}`)
  process.exit(1)
}
console.log(`Publication checks pass: ${sources.length} pinned attribution files, all driver introductions and Markdown links checked.`)
