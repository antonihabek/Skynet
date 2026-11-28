#!/usr/bin/env node
/**
 * Every driver that commands a physical robot says how far it has been tested, and says it
 * truthfully: alpha, beta or stable, with what the stage rests on.
 *
 * # Why this exists
 *
 * DRY-COVERAGE-PLAN.md *Decisions* 19, the owner's instruction of 2026-09-25: no driver that has
 * not run on a real robot is described as working, and none is described as fake either. A driver
 * that was dry-tested as far as it can be is named by a release stage:
 *
 * | Stage | Means | Rests on |
 * |---|---|---|
 * | alpha | never run on a physical robot | counterparts written in this repository (F118's rung 4) |
 * | beta | never run on a physical robot | software this repository did not write that speaks the robot's own interface — the maker's controller software, the maker's simulator, or an independent implementation (F118's rungs 1–3) |
 * | stable | has run on a physical robot | a run nobody has made — *Decisions* 18 rules there will be no robot |
 *
 * The source of truth is `drivers/models.json`, because it is what `skynet setup --robot` reads and
 * prints at install time; `docs/status.md` restates it for readers. A stage written in two places
 * is two stages the first time one is edited, so this holds them to each other.
 *
 * # What it refuses
 *
 * 1. A model that commands a physical robot with no stage, or with a stage that is not one of the
 *    three, or with nothing saying what it was tested against. (`sim`, `host` and `library` models
 *    and `"hardware": false` bodies command nothing and must carry none.)
 * 2. `stable`, while this repository records no run on a physical robot. The day one exists, this
 *    check is where the record it needs gets defined — not a word someone typed.
 * 3. `beta` without a `substrate` — the command that re-runs it — or with one whose Makefile target
 *    does not exist, or that the nightly substrate workflow (`.github/workflows/substrates.yml`,
 *    Phase 8 item 8.11) does not run. A beta nobody re-measures is a beta that decays silently
 *    when the maker ships a release; this is what makes the label a measurement rather than a
 *    memory.
 *    The same refusal covers a beta whose substrate runs one model where the Makefile has a
 *    `check-<name>-models` target that runs all of them.
 * 4. A driver directory with no manifest entry, a manifest entry with no directory, and for a
 *    driver that hosts other vendors' code per body (`ros2_control`), a body with no description
 *    in the tree or a provisioned description with no body.
 * 5. A `docs/status.md` driver row that does not name its stage in bold, or names the other one.
 * 7. A driver that commands a physical robot with no `transport` (ip, can or raw, or empty), and a
 *    Python driver with no `python` block naming a module and package directories that exist: what
 *    `skynet setup --robot` and `install.sh` need to install a robot that can reach its hardware (F185).
 * 6. The word *fake* in the three places that describe drivers to the people who install them —
 *    `README.md`, `docs/status.md` and `drivers/models.json`. The test counterparts written here
 *    are described by what they are (a simulated controller written in this repository), and a
 *    driver is never called one.
 * 8. A substrate row whose command does not reach make as it is written: the workflow's run step is
 *    run under bash for every row at both versions, as GitHub pastes the matrix into it, and make must
 *    be given the row's own words and one `NAME=value` per assignment its `latest` writes; then every
 *    command `make -n` says it would run for those words must parse in the Makefile's shell. Needs bash and make.
 *
 *   node tools/check-release-stages.mjs
 */

import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const read = (path) => readFileSync(join(ROOT, path), 'utf8')

const STAGED_KINDS = ['prebuilt', 'sdk', 'cargo', 'python']
const UNSTAGED_KINDS = ['sim', 'host', 'library', 'unmapped']
const STAGES = ['alpha', 'beta', 'stable']
const RECORD_FIELDS = ['stage', 'tested_against', 'substrate']
const FAKE = /\bfak(e|es|ed|ing)\b/i
const WORKFLOW = '.github/workflows/substrates.yml'

const failures = []
const fail = (message) => failures.push(message)

const manifest = JSON.parse(read('drivers/models.json'))
const models = manifest.models ?? {}
const workflow = existsSync(join(ROOT, WORKFLOW)) ? read(WORKFLOW) : null
if (workflow === null) {
  fail(`${WORKFLOW} is missing, so no beta driver is re-measured anywhere.`)
} else if (!/^\s*schedule:/m.test(workflow)) {
  fail(`${WORKFLOW} has no schedule, so "nightly" is a name and not a fact.`)
}

/** The targets a Makefile defines, by the plain `name:` lines make itself reads. */
function makeTargets(dir) {
  const path = join(ROOT, 'drivers', dir, 'Makefile')
  if (!existsSync(path)) return new Set()
  const targets = new Set()
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const match = /^([A-Za-z0-9_.-]+)\s*:(?!=)/.exec(line)
    if (match) targets.add(match[1])
  }
  return targets
}

/** One stage record — a model's, or one body's. */
function checkRecord(where, record) {
  const { stage, tested_against: testedAgainst, substrate } = record
  if (!STAGES.includes(stage)) {
    fail(`${where}: release stage is ${JSON.stringify(stage)}; it must be one of ${STAGES.join(', ')} (DRY-COVERAGE-PLAN.md Decisions 19).`)
    return
  }
  if (stage === 'stable') {
    fail(`${where}: "stable" means a run on a physical robot, and this repository records none (Decisions 18 and 19). Until a bench run is recorded and this check reads it, the most a driver can be is beta.`)
  }
  if (typeof testedAgainst !== 'string' || testedAgainst.trim() === '') {
    fail(`${where}: says it is ${stage} but not what it was tested against (tested_against).`)
  }
  if (stage === 'alpha' && substrate !== undefined) {
    fail(`${where}: is alpha and names a substrate. A substrate is software this repository did not write; a driver re-measured against one is beta. Drop the substrate or raise the stage.`)
  }
  if (stage !== 'beta') return
  if (substrate === undefined || typeof substrate !== 'object') {
    fail(`${where}: is beta with no substrate. Name the rung (1 the maker's controller software, 2 the maker's simulator, 3 an independent implementation) and the command that re-runs it.`)
    return
  }
  if (![1, 2, 3].includes(substrate.rung)) {
    fail(`${where}: substrate rung is ${JSON.stringify(substrate.rung)}; beta rests on rung 1, 2 or 3 (F118). Rung 4 — a counterpart written here — is alpha.`)
  }
  const run = /^make -C drivers\/([A-Za-z0-9_-]+) ([A-Za-z0-9_-]+)$/.exec(substrate.run ?? '')
  if (!run) {
    fail(`${where}: substrate.run is ${JSON.stringify(substrate.run)}; it must be \`make -C drivers/<dir> <target>\`, the form the nightly workflow runs.`)
    return
  }
  const [, dir, target] = run
  if (!makeTargets(dir).has(target)) {
    fail(`${where}: substrate.run names \`${target}\`, and drivers/${dir}/Makefile defines no such target.`)
  }
  if (workflow !== null && !workflow.includes(substrate.run)) {
    fail(`${where}: is beta on \`${substrate.run}\`, and ${WORKFLOW} never runs it. A beta nobody re-measures is not one — add it to the workflow's matrix.`)
  }
  // A driver whose substrate can be started as each model it names has one target per model and one
  // that runs them all. The nightly must run the second: the UR3e, UR10e, UR16e, UR20 and UR30 rows
  // were beta on a single manual run while the nightly ran the UR5 alone (DRY-COVERAGE-PLAN.md 12.A.5).
  const stem = /^check-(.+)-docker$/.exec(target)?.[1]
  if (stem !== undefined && makeTargets(dir).has(`check-${stem}-models`)) {
    fail(`${where}: is beta on \`${substrate.run}\`, which runs one model, and drivers/${dir}/Makefile defines \`check-${stem}-models\`, which runs every model the driver names. Point the substrate at \`check-${stem}-models\` so the nightly re-measures each row and not one of them.`)
  }
}

// ── 1–3: every model ────────────────────────────────────────────────────────────────────────────
const staged = new Map()
for (const [model, entry] of Object.entries(models)) {
  const { kind, dir } = entry
  if (![...STAGED_KINDS, ...UNSTAGED_KINDS].includes(kind)) {
    fail(`${model}: unknown kind ${JSON.stringify(kind)}.`)
    continue
  }
  if (entry.hardware !== undefined && !(entry.hardware === false && kind === 'prebuilt')) {
    fail(`${model}: "hardware" is only ever false, and only on a prebuilt body that drives nothing (the mock, the pendant).`)
  }
  const commandsHardware = STAGED_KINDS.includes(kind) && entry.hardware !== false
  const recordFields = [...RECORD_FIELDS, 'bodies'].filter((field) => field in entry)
  if (!commandsHardware) {
    if (recordFields.length > 0) {
      fail(`${model}: commands no physical robot (kind ${kind}${entry.hardware === false ? ', hardware false' : ''}) and carries ${recordFields.join(', ')}. A release stage is about a robot.`)
    }
    continue
  }
  if ('bodies' in entry) {
    const extra = RECORD_FIELDS.filter((field) => field in entry)
    if (extra.length > 0) {
      fail(`${model}: carries bodies and also ${extra.join(', ')} of its own. Per-body stages are the whole statement; a second one beside them is a second answer.`)
    }
    const bodies = Object.entries(entry.bodies ?? {})
    if (bodies.length === 0) fail(`${model}: bodies is empty.`)
    for (const [body, record] of bodies) checkRecord(`${model}/${body}`, record)
    staged.set(dir, [...new Set([...(staged.get(dir) ?? []), ...bodies.map(([, record]) => record.stage)])])
  } else if (!('stage' in entry)) {
    fail(`${model}: commands a physical robot and records no release stage. Every such driver is alpha, beta or stable (DRY-COVERAGE-PLAN.md Decisions 19).`)
  } else {
    checkRecord(model, entry)
    // A directory can be named by more than one model (the Booster driver is the T1's and, told `model: k1`, the K1's): its row says every stage any of them is at.
    staged.set(dir, [...new Set([...(staged.get(dir) ?? []), entry.stage])])
  }
}

// ── 4: the manifest and the tree agree ──────────────────────────────────────────────────────────
const driverDirs = readdirSync(join(ROOT, 'drivers')).filter((name) => {
  const path = join(ROOT, 'drivers', name)
  return statSync(path).isDirectory() && (existsSync(join(path, 'Makefile')) || existsSync(join(path, 'Cargo.toml')))
})
const mappedDirs = new Set(Object.values(models).map((entry) => entry.dir))
for (const dir of driverDirs) {
  if (!mappedDirs.has(dir)) fail(`drivers/${dir} has no entry in drivers/models.json, so \`skynet setup --robot\` cannot name it and nothing says how far it was tested.`)
}
for (const [model, entry] of Object.entries(models)) {
  if (!existsSync(join(ROOT, 'drivers', entry.dir ?? ''))) fail(`${model}: drivers/${entry.dir} does not exist.`)
}
for (const [model, entry] of Object.entries(models)) {
  if (!entry.bodies) continue
  const urdfDir = join(ROOT, 'drivers', entry.dir, 'urdf')
  const files = existsSync(urdfDir) ? readdirSync(urdfDir) : []
  for (const body of Object.keys(entry.bodies)) {
    const described = files.some((file) => file === `${body}.provisioned.json` || (file.startsWith(`${body}_`) && file.endsWith('.urdf')))
    if (!described) fail(`${model}/${body}: nothing in drivers/${entry.dir}/urdf/ describes this body (no ${body}.provisioned.json and no ${body}_*.urdf).`)
  }
  for (const file of files.filter((name) => name.endsWith('.provisioned.json'))) {
    const body = file.slice(0, -'.provisioned.json'.length)
    if (!(body in entry.bodies)) fail(`drivers/${entry.dir}/urdf/${file} is a provisioned body with no stage in drivers/models.json (${model}.bodies.${body}).`)
  }
}

// ── 5: docs/status.md says the same stage ───────────────────────────────────────────────────────
const status = read('docs/status.md')
const rows = status.split('\n').filter((line) => line.startsWith('| `drivers/'))
for (const [dir, stages] of staged) {
  const row = rows.find((line) => line.split('|')[1].includes(`\`drivers/${dir}\``))
  if (!row) {
    fail(`docs/status.md has no row naming \`drivers/${dir}\`.`)
    continue
  }
  for (const stage of stages) {
    if (!row.includes(`**${stage}**`)) fail(`docs/status.md: the row for drivers/${dir} does not say **${stage}**, which drivers/models.json records.`)
  }
  for (const other of STAGES.filter((stage) => !stages.includes(stage))) {
    if (row.includes(`**${other}**`)) fail(`docs/status.md: the row for drivers/${dir} says **${other}**, and drivers/models.json records ${stages.join(' and ')}.`)
  }
}

// ── 6: nothing that describes a driver to its user calls anything fake ──────────────────────────
for (const path of ['README.md', 'docs/status.md', 'drivers/models.json']) {
  read(path).split('\n').forEach((line, index) => {
    if (FAKE.test(line)) {
      fail(`${path}:${index + 1} says "${FAKE.exec(line)[0]}". Name the counterpart for what it is — a simulated controller written in this repository — and the driver by its release stage (Decisions 19).`)
    }
  })
}

// ── 7: what an installed robot needs — how it is reached, and the Python it runs ───────────────────
// `skynetk.service` sets PrivateNetwork=yes, so a driver that talks to its robot over a network is
// unreachable unless `install.sh` opens exactly that (F185). The manifest is where the installer learns
// which, so a hardware driver that does not say is refused here, and a Python driver must name the
// module python-host serves and packages that exist.
const TRANSPORTS = ['ip', 'can', 'raw']
for (const [model, entry] of Object.entries(models)) {
  const commandsHardware = STAGED_KINDS.includes(entry.kind) && entry.hardware !== false
  if (!commandsHardware) continue
  if (!Array.isArray(entry.transport) || entry.transport.some((word) => !TRANSPORTS.includes(word))) {
    fail(`${model}: says no \`transport\`, or one that is not a list of ${TRANSPORTS.join(', ')}. \`skynet setup --robot\` opens skynetk's private network for exactly what this names, so a driver that talks to a robot over a network and does not say so installs into a unit that cannot reach it (F185). An empty list means no network device (a serial bus).`)
  }
  if (entry.kind !== 'python') continue
  const python = entry.python
  if (typeof python?.module !== 'string' || !Array.isArray(python?.packages) || python.packages.length === 0 || !Array.isArray(python?.requires)) {
    fail(`${model}: is a Python driver and names no \`python\` block with a module, its package directories and what the robot must already have (requires). Without it \`skynet setup --robot\` has nothing to put on the robot.`)
    continue
  }
  if (!python.packages.some((path) => path.endsWith(`/${python.module}`))) {
    fail(`${model}: python.module \`${python.module}\` is not one of its packages (${python.packages.join(', ')}); python-host would be pointed at a module the robot does not get.`)
  }
  for (const path of python.packages) {
    if (!existsSync(join(ROOT, 'drivers', path, '__init__.py'))) {
      fail(`${model}: python.packages names drivers/${path}, and there is no drivers/${path}/__init__.py. The installer would copy nothing.`)
    }
  }
}

// ── 8: every substrate row reaches make as the words it was written as ──────────────────────────────
// GitHub runs the step's script with each `${{ matrix.X }}` pasted in as text. Pasted inside `eval "..."`,
// a row's `latest` closed the string at its first quoted value, so every maker-latest row with a
// `DOCKER_BUILD_ARGS="--build-arg ..."` gave make `DOCKER_BUILD_ARGS=--build-arg` and never built its
// image, night after night. Here the step is run the same way, for every row at both versions, with
// `make` a function that prints what it was given, and that is held to the row: the command's own
// words, then one `NAME=value` per assignment the row's `latest` writes.
if (workflow !== null) checkSubstrateCommands(workflow)

/** The matrix's `include:` rows. They use plain and `>-` folded scalars only; anything else is refused, not guessed at. */
function matrixRows(lines) {
  const start = lines.findIndex((line) => /^ {8}include:\s*$/.test(line))
  const rows = []
  for (let i = start + 1; start >= 0 && i < lines.length; i += 1) {
    const line = lines[i]
    if (line.trim() === '' || /^\s*#/.test(line)) continue
    const item = /^ {10}- (\w+):\s*(.*)$/.exec(line)
    const key = item ?? /^ {12}(\w+):\s*(.*)$/.exec(line)
    if (!key) break
    if (item) rows.push({})
    let value = key[2]
    if (value === '>-') {
      const folded = []
      while (i + 1 < lines.length && /^ {14}\S/.test(lines[i + 1])) folded.push(lines[(i += 1)].trim())
      value = folded.join(' ')
    } else if (/^['"|>]/.test(value)) {
      fail(`${WORKFLOW}: a matrix row's \`${key[1]}\` is written as \`${value.slice(0, 20)}...\`; this check reads plain and \`>-\` scalars only, so it would be guessing. Write it as one of those.`)
    }
    rows[rows.length - 1][key[1]] = value
  }
  return rows
}

/** The `- name: ${{ matrix.run }}` step: its `env:` mapping and its `run: |` script, as written. */
function runStep(lines) {
  const start = lines.findIndex((line) => line === '      - name: ${{ matrix.run }}')
  const env = {}
  const script = []
  let block = null
  for (let i = start + 1; start >= 0 && i < lines.length; i += 1) {
    const line = lines[i]
    const field = /^ {8}(\w+):\s*(.*)$/.exec(line)
    if (field) {
      block = field[1]
      continue
    }
    if (line.trim() !== '' && !line.startsWith(' '.repeat(10))) break
    if (block === 'env' && line.trim() !== '') {
      const pair = /^ {10}(\w+):\s*(.*)$/.exec(line)
      if (pair) env[pair[1]] = pair[2]
    }
    if (block === 'run') script.push(line.slice(10))
  }
  return start < 0 ? null : { env, script: script.join('\n').trimEnd() }
}

/** The `NAME=value` assignments a row's `latest` writes, with the value where it is a literal. */
function assignments(latest) {
  const found = []
  const word = /\s*([A-Za-z_]\w*)=("[^"]*"|[^\s"]*)/y
  let match
  while ((match = word.exec(latest)) !== null) {
    const value = match[2].startsWith('"') ? match[2].slice(1, -1) : match[2]
    found.push({ name: match[1], value: /[$`\\]/.test(value) ? null : value })
    if (word.lastIndex === latest.length) return found
  }
  return latest.trim() === '' ? found : null
}

function checkSubstrateCommands(text) {
  const lines = text.split('\n')
  const rows = matrixRows(lines)
  const listed = /^ {8}substrate: \[([^\]]*)\]/m.exec(text)?.[1].split(',').map((name) => name.trim()) ?? []
  if (rows.length === 0 || rows.length !== listed.length) {
    fail(`${WORKFLOW}: read ${rows.length} matrix rows and the matrix lists ${listed.length} substrates. This check cannot see the rows it is meant to run, so it ran none of them.`)
    return
  }
  const step = runStep(lines)
  if (step === null) {
    fail(`${WORKFLOW}: no \`- name: \${{ matrix.run }}\` step, so nothing here can say what a row hands make.`)
    return
  }
  for (const row of rows) {
    const expected = assignments(row.latest ?? '')
    if (expected === null) {
      fail(`${WORKFLOW}: ${row.substrate}'s latest is \`${row.latest}\`, which is not a list of NAME=value assignments for make.`)
      continue
    }
    for (const version of ['pinned', 'maker-latest']) {
      const paste = (source) => source.replace(/\$\{\{\s*matrix\.(\w+)\s*\}\}/g, (_, name) => (name === 'version' ? version : row[name] ?? ''))
      const env = { PATH: process.env.PATH }
      for (const [name, value] of Object.entries(step.env)) env[name] = paste(value)
      const ran = spawnSync('bash', ['-e', '-c', `make() { printf '%s\\0' "$@"; }\n${paste(step.script)}`], { env, encoding: 'utf8' })
      if (ran.error || ran.status !== 0) {
        fail(`${WORKFLOW}: ${row.substrate} (${version}): the step did not run under bash (${ran.error?.message ?? ran.stderr.trim()}). Not run is not passed.`)
        continue
      }
      const given = ran.stdout.split('\0').slice(0, -1)
      const command = row.run.split(/\s+/).slice(1)
      const wanted = version === 'pinned' ? [] : expected
      const sameCommand = command.every((word, index) => given[index] === word)
      const rest = given.slice(command.length)
      const sameAssignments = rest.length === wanted.length && wanted.every(({ name, value }, index) => (value === null ? rest[index].startsWith(`${name}=`) : rest[index] === `${name}=${value}`))
      if (!sameCommand || !sameAssignments) {
        fail(`${WORKFLOW}: ${row.substrate} (${version}) gives make ${JSON.stringify(given)}; the row writes \`${row.run}\`${version === 'pinned' ? '' : ` with ${wanted.map(({ name, value }) => `${name}=${value ?? '...'}`).join(', ') || 'nothing'}`}. Its quotes are not reaching the shell as quotes.`)
        continue
      }
      checkRecipes(`${row.substrate} (${version})`, given)
    }
  }
}

/** What make would run for those arguments (`make -n`, which runs nothing but recursive makes, themselves
 * dry), each command parsed by the shell make hands it to. A Makefile's own quoting is the second way a row
 * fails before it measures anything: `$(if ...)` splits on the comma in `lerobot[feetech,dynamixel]`, and the
 * shell was given half a quoted package name, at both versions, every night. */
function checkRecipes(where, args) {
  const dir = /^-C$/.test(args[0]) ? args[1] : '.'
  const shell = /^SHELL\s*:?=\s*(\S+)/m.exec(existsSync(join(ROOT, dir, 'Makefile')) ? read(join(dir, 'Makefile')) : '')?.[1] ?? 'sh'
  const dry = spawnSync('make', ['-n', ...args], { cwd: ROOT, encoding: 'utf8', timeout: 60_000 })
  if (dry.error || dry.status !== 0) {
    fail(`${WORKFLOW}: ${where}: \`make -n ${args.join(' ')}\` did not run (${dry.error?.message ?? dry.stderr.trim().split('\n').pop()}), so what it would run is unread. Not run is not passed.`)
    return
  }
  const commands = []
  let partial = ''
  for (const line of dry.stdout.split('\n')) {
    partial += `${line}\n`
    if (line.endsWith('\\')) continue
    if (partial.trim() !== '' && !/^make(\[\d+\])?: /.test(partial)) commands.push(partial)
    partial = ''
  }
  for (const command of commands) {
    const parsed = spawnSync(shell, ['-n', '-c', command], { encoding: 'utf8' })
    if (parsed.error || parsed.status !== 0) {
      fail(`${WORKFLOW}: ${where}: make would hand ${shell} \`${command.trim().slice(0, 160)}\`, which it cannot read (${parsed.error?.message ?? parsed.stderr.trim()}). The row fails here, before it measures anything.`)
    }
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`::error::${failure}`)
  console.error(`\n${failures.length} release-stage problem${failures.length === 1 ? '' : 's'}.`)
  process.exit(1)
}
const drivers = { alpha: 0, beta: 0 }
const bodies = { alpha: 0, beta: 0 }
for (const entry of Object.values(models)) {
  if (entry.bodies) for (const record of Object.values(entry.bodies)) bodies[record.stage] += 1
  else if (entry.stage) drivers[entry.stage] += 1
}
console.log(`Release stages hold: ${drivers.beta} drivers beta and ${drivers.alpha} alpha, ${bodies.beta} bodies beta and ${bodies.alpha} alpha behind drivers that stage per body, none stable; every beta re-run by ${WORKFLOW}.`)
