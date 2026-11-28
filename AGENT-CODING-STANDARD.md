# Agent Coding Standard

**A portable engineering standard for AI coding agents.**
Applies to every kind of software: web apps, backend services, CLIs, desktop apps, native mobile,
embedded and OS-level code, high-performance systems, video games, data pipelines, and throwaway
scripts that will not stay throwaway.

Written to be dropped into any repository and read by an agent before it writes code.
Owner: the human. The agent does not edit this file to make its own work easier.

---

## 0. How to use this file

- **Â§1â€“Â§3 are read before the first line of code in a new project.** They cover decisions that are
  cheap now and ruinous later.
- **Â§4â€“Â§6 are read before every task in an existing project.** They cover day-to-day choices.
- **Â§7 is read when the task touches that domain.**
- **Â§8 governs the agent's own conduct** regardless of task.
- **Â§9 is a checklist.** Run it at project start and at every architectural fork.

If this file conflicts with a project's own `CLAUDE.md`/`AGENTS.md`, **the project file wins on
project-specific facts** (its stack, its schema, its business rules) and **this file wins on
engineering method**. If the project file instructs something this file forbids, do the task and
raise the conflict in one sentence â€” do not silently follow either.

---

## 1. The three laws

Everything below is a consequence of these. When a rule seems inconvenient, re-read these before
deciding it does not apply.

### Law I â€” Optimise for reversal cost, not for typing speed

Every decision has a cost to reverse later. That cost is not proportional to the effort of making it
today; it is proportional to how much code will depend on it and how deep it sits.

| Decision | Cost to reverse at 100k LOC |
|---|---|
| Variable name | minutes |
| Function signature | hours |
| Module boundary | days |
| Error-handling model | weeks |
| Styling strategy | weeks |
| Async/concurrency model | weeks to months |
| Data representation for money, time, IDs | months, plus a data migration |
| Adding i18n to a monolingual app | months, touches every user-facing string |
| **Language and type system** | **effectively never â€” teams rewrite instead** |

**Rule: when two options differ in reversal cost, pick the one that is cheaper to reverse, unless
the expensive one is strictly better.** When the expensive one *is* better â€” static typing, a
migration system, i18n scaffolding â€” pay for it on day one, when it costs almost nothing.

The failure the user of this standard has already lived: a large application started in JavaScript
and JSX. Adding TypeScript later means either a multi-month migration or permanent `any` at the
boundaries. Starting in TypeScript on day one costs approximately one hour. **A 1-hour decision and
a 6-month decision are the same decision, made at different times.**

### Law II â€” A convention without a gate is a suggestion, and suggestions decay

This is measurable, and it has been measured in this very repository. Same team, same guide
document, same period:

| Convention | Enforcement | Adoption |
|---|---|---|
| Cron routes authenticate via a shared helper | one obvious helper + a completed sweep | **49 / 49 = 100%** |
| Locale-aware navigation | ESLint rule that fails CI | held |
| Source-string i18n | a scan ratchet in CI | held |
| Locale-aware fetch wrapper (`apiFetch`) | a docstring saying to use it | **0 / 191 = 0%** |
| Typed database access | prose in the project guide | **501 `as any`** |
| Required structured-data field | prose, restated in two documents | **0 / 12 call sites** |

The helper with 0% adoption was well written, well documented, and did exactly what the codebase
needed. Nothing used it. **The difference between 100% and 0% was not quality. It was whether
something failed when you did not use it.**

**Rule: every convention you intend to keep must be attached to a mechanical check â€” a compiler
setting, a lint rule, a test, or a CI step. If you cannot gate it, do not write it down as a rule;
write it down as a preference and expect it to be violated.**

### Law III â€” There is exactly one way to do each thing in a codebase

Two ways is not flexibility. Two ways is a fork in every future reader's head, two sets of bugs, and
a guarantee that a third way arrives next quarter.

Observed in this repo: two notification systems (a table and a chat pipeline), two availability
computations (a correct helper used by feeds, hardcoded constants used by pages), and the same
35-locale list hand-copied into five files.

**Rule: before adding a mechanism, search for an existing one. If one exists, use it or replace it â€”
never run both. If you must run both temporarily, the migration is part of your task, not a
follow-up.**

---

## 2. The decision procedure

When you notice a faster, looser way and a slower, stricter way, apply these in order. Stop at the
first that decides.

1. **Reversal test.** If the two choices differ in reversal cost by more than ~10Ã—, take the one
   that is cheaper to reverse â€” or, if the expensive one is the *correct* one, take it now while it
   is cheap. Never defer an expensive-to-reverse decision by picking the loose default.
2. **Silence test.** If one option can fail silently and the other fails loudly, take the loud one.
   Silent failure is the most expensive category of bug: nobody looks for it. A required parameter
   beats an optional one with a permissive default. A compile error beats a runtime error beats a
   log line beats nothing.
3. **Blast-radius test.** How much code will depend on this? A choice inside one function is a local
   matter. A choice in a shared helper, a data model, or a wire format is a public commitment.
   Public commitments get the strict treatment.
4. **Second-implementer test.** Will the next person adding a similar feature copy this? If yes, you
   are not writing one call site, you are writing a template. Templates get reviewed as templates.
5. **Gate test.** Can this be enforced mechanically? If yes, add the gate as part of this change. If
   no, prefer the design that does not need enforcing.
6. **Default to strict.** If the tests above do not decide, choose the stricter, more explicit,
   more typed, more validated option. You are not being paid by the hour; the loose option's savings
   are consumed by the first bug it causes.

**Anti-rule: "we can add that later" is only true for things that are cheap later.** Check the table
in Law I before saying it. Types, migrations, i18n, tests, and observability are never cheap later.

---

## 3. Day-zero foundation decisions

These are the near-irreversible ones. Decide them all before the first feature. If the human has not
specified, use the stated default and say in one line what you chose and why.

### 3.1 Language and type system â€” the single most important decision

**MUST: use a statically typed language, with the strictest reasonable settings, from the first
file. There is no project small enough to justify an untyped one.**

Defaults by domain:

| Domain | Default | Never |
|---|---|---|
| Web frontend | TypeScript (`.ts`/`.tsx`), `strict: true` | JavaScript, `.jsx` |
| Node/Deno/Bun backend | TypeScript, `strict: true` | plain JS |
| Desktop (cross-platform) | Rust, C#, Kotlin, Swift, or TypeScript+Electron | plain JS |
| Native mobile | Swift / Kotlin; TypeScript if React Native | plain JS |
| Systems, embedded, OS | Rust for new code; C++20+ with hardening flags where constrained | C without a very specific reason |
| High-performance / numeric | Rust, C++, or typed Python (`mypy --strict` / `pyright strict`) + native kernels | untyped Python |
| Games | C++, Rust, or C# | dynamically typed scripting for engine-level code |
| **Build scripts, tooling, "throwaway" scripts** | **the same typed language as the project** | "it's just a script" |

The last row matters more than it looks. Scripts become load-bearing. This repository has a
`scripts/` directory excluded from the typecheck and from lint â€” which is exactly how a
`.mjs` file ends up owning production translation runs.

**MUST NOT weaken strictness to make code compile.** `strict: false`, `// @ts-ignore`,
`#[allow(...)]` at crate level, `-Wno-error`, `@SuppressWarnings` on a class, and `unsafe` blocks
without a written invariant are all the same act: turning off the thing that was about to help you.

**Escape hatches are allowed, narrowly, and must be countable:**
- Scoped to the smallest possible expression, never a file or module.
- Carrying a comment stating why the checker is wrong and what invariant holds instead.
- Counted by a gate that fails on increase (Â§6).

Real cost of getting this wrong, measured here: 501 `as any` across 148 files, 58 of which discard
an entire typed database client for a whole file. One of them assigns a function reference to a
numeric column. `strict: true` is on and buys nothing, because the escape hatch is one token and
nothing counts it.

### 3.2 Data representation â€” wrong choices here become data migrations

| Concept | MUST | MUST NOT |
|---|---|---|
| Money | integer minor units + explicit currency code, or a decimal type | floating point, bare numbers, `$`-prefixed strings |
| Time | UTC instant, ISO-8601 on the wire; store timezone separately when local time matters | local time without zone, naive datetimes, epoch seconds where ms are possible |
| IDs | opaque strings (UUIDv7/ULID) or explicitly typed newtypes | exposed sequential integers, stringly-typed ids that can be swapped |
| Text | UTF-8 everywhere; treat as grapheme clusters for display | assuming ASCII, byte-length as character-length, `char` arithmetic |
| Enums / states | closed union or enum type checked exhaustively | free-form strings compared with `==` |
| Quantities with units | typed wrapper carrying the unit | bare numbers with the unit in the variable name |
| Nullability | explicit optional types; distinguish "absent" from "empty" from "zero" | nullable-everything, sentinel values like `-1` or `""` |

**Money and time are worth restating.** Almost every serious financial bug traces to a float, and
almost every scheduling bug to a naive datetime. Both are free to get right on day one.

### 3.3 Project structure and single sources of truth

**MUST: every fact exists in exactly one place. Everything else derives from it, by codegen or by
import â€” never by copying.**

Facts that get hand-copied and then drift, in practice: supported locale lists, environment variable
names, database column names, API route paths, error codes, feature flags, colour palettes,
permission scopes, currency lists, version numbers.

- Database schema â†’ generate types from the schema; check the generated file in and diff it in CI.
- API contract â†’ one schema (OpenAPI / protobuf / typed router), generate both sides.
- Config â†’ one typed, validated definition, parsed once at startup, never `process.env.X` sprinkled
  through the code and never `!`/`unwrap()` on it.
- Design tokens â†’ one source, consumed by the styling layer.

Cost of ignoring this, measured here: the 35-locale list appears in five files. Adding a locale is a
five-file edit and nothing fails if you miss one â€” it degrades that language to English silently.

### 3.4 Styling and UI (any GUI, not only web)

**MUST NOT use inline styles.** Not in web JSX/HTML, not in native layout code, not in game UI.

Why this is a foundation decision and not taste: inline styles cannot be themed, cannot respond to
media/appearance queries, cannot be overridden by cascade or specificity, cannot be shared, are
invisible to design-token tooling, defeat CSS caching, and inflate every render payload. Removing
them later is a mechanical but enormous change â€” the reason this codebase has 1,471 of them across
144 files.

**MUST: choose exactly one styling strategy at project start** and use only it: CSS Modules,
a compiled CSS-in-JS with static extraction, utility classes, native stylesheets, or the platform's
own layout resource system. Mixing strategies is Law III violation.

**Narrow, legitimate exceptions** (document them, do not extend them):
- Genuinely dynamic values computed at runtime â€” a progress bar's width, a canvas transform. Prefer
  a CSS custom property set from code over a full inline style object.
- Renderers that do not support stylesheets at all (e.g. server-side image generation via Satori,
  some email clients, some immediate-mode GUI frameworks).

**MUST: dark/light and reduced-motion support designed in from the start**, via tokens. Retrofitting
theming to hardcoded colours is a full-codebase sweep.

**MUST: accessibility from the first component** â€” semantic elements/roles, keyboard reachability,
focus visibility, labels on every control, contrast checked. Retrofitting accessibility is one of
the most expensive refactors in application software, and it is legally mandatory in many markets.

**MUST: use only real, official icons and logos â€” never fake, invented, or hand-approximated icons of
real companies, brands, products, or things.** For any real company, brand, service, platform, or
product mark (e.g. GitHub, Google, Apple, Microsoft, Discord, Slack, Stripe, Visa, X, WhatsApp,
Linux, Windows, browser or database logos), use the official brand SVG/asset or a verified brand
icon package (such as Simple Icons or the vendor's official brand kit). For general UI icons, use an
established icon library (e.g. Lucide, Heroicons, Phosphor, Material Symbols, Tabler) or genuine
assets â€” never hand-draw approximate SVG paths pretending to be a real logo, never invent fake brand
marks, and never substitute arbitrary shapes, initials, or emoji disguised as a company or product
icon. If an official icon asset is unavailable, ask for it or use plain text until the real asset is
added.

### 3.5 Internationalisation

**MUST: route every user-facing string through the i18n layer from the very first string, even if
the product ships in one language.**

The scaffolding costs an hour on day one. Retrofitting it means touching every screen, every error
message, every email, every notification, every page title â€” and it is never done completely, which
is why this repo has 45 English-only email templates and notification paths that reach 34 locales in
English.

Corollaries:
- API error messages, notifications, emails, page metadata, toasts, and validation messages are
  user-facing. They are not exempt.
- **Never concatenate translated fragments.** Use interpolation with named parameters and ICU
  plural/select rules. Word order and pluralisation differ by language.
- Keep locale-dependent formatting (dates, numbers, currency, sorting, name order, addresses) in the
  i18n layer, not in components.
- Support RTL from the start: logical properties (`inline-start`, not `left`), mirrored icons.
- **Anything a translator can invent, a gate must be able to see.** A brand name, a URL, or a legal
  term that appears only in translated values and has no source counterpart is invisible to
  source-diff invalidation forever. This repo ships a dead product name in `<title>` tags for two
  locales for exactly this reason. Add a scanner over all catalogues for terms that must never
  appear.

### 3.6 Error handling and the failure model

**MUST: pick one error model per layer and hold it.**

- Choose explicitly between exceptions and result types, per language idiom. Do not mix arbitrarily
  within a layer.
- **Errors are values with structure**: a stable machine-readable code, a human message, a cause
  chain. Not bare strings.
- **MUST NOT swallow an error.** An empty `catch`, a bare `except: pass`, an ignored error return,
  or `let _ = ...` on a fallible call is forbidden unless it carries a comment stating why the
  failure is genuinely uninteresting.
- **MUST NOT discard the error branch of a fallible call.** Destructuring only the success value and
  ignoring the error is the same as an empty catch, written more subtly.
- Distinguish **expected** failures (validation, not-found, conflict) from **bugs** (invariant
  violated) from **environment** failures (network, disk). They get different handling, different
  logging levels, and different retry policies.
- Fail closed on anything security-relevant: auth, authorisation, signature verification, rate
  limits, feature gates. If you cannot determine the answer, deny.

### 3.7 Concurrency and async

**MUST: choose one concurrency model and one async style per process and hold it.** Mixing
threads with an async runtime, or callbacks with promises with generators, produces bugs nobody can
reason about.

- Shared mutable state requires an explicit strategy: ownership, immutability, message passing, or a
  documented lock ordering. "Be careful" is not a strategy.
- **Every async operation that can hang gets a timeout.** Every retry gets a bound and jittered
  backoff. Every unbounded queue gets a bound.
- Cancellation is designed in, not bolted on: a token/signal threaded through, and honoured.
- Never block the thread that draws the UI or services the event loop. Not for I/O, not for
  compression, not for "it's only 5 ms".

### 3.8 Persistence and schema

**MUST: schema changes go through versioned, reviewed, forward-only migrations from commit one.**
No ad-hoc DDL against any environment, ever, including the developer's own.

- Every migration is reversible in principle, or its irreversibility is stated.
- Backfills are separate from schema changes and are restartable and idempotent.
- **Expand â†’ migrate â†’ contract** for anything with live traffic: add the new shape, write both,
  backfill, read new, stop writing old, drop old. Never a breaking change in one step.
- Indexes for every foreign key and every predicate you actually query on. Verify with query plans,
  not intuition.
- Constraints belong in the database â€” `NOT NULL`, uniqueness, foreign keys, checks. Application
  validation is a nicety; the database is the last line.
- Authorisation enforced at the data layer where the platform supports it (row-level security,
  views), not only in application code.

### 3.9 Security posture

**MUST, from day one, not retrofitted:**

- Secrets never in source, never in client bundles, never in logs, never in error messages. One
  typed config module reads them once; nothing else touches the environment.
- All input from outside the process is untrusted: request bodies, query strings, headers, files,
  IPC, saved games, mod content, sensor data. Validate at the boundary, into typed values.
- Parameterised queries only. No string-built SQL, shell commands, or paths.
- Output encoded for its sink â€” HTML, SQL, shell, JSON, log. Never assume the sink is inert.
- AuthN and authZ are distinct. Every privileged operation checks *this actor may do this to this
  object*, not merely "is logged in".
- Rate limit and size-limit every externally reachable entry point. Include this in the route
  template so new endpoints inherit it â€” this repository has 100 unprotected mutating endpoints
  because rate limiting was added reactively rather than templated.
- Dependencies: pinned, lockfile committed, audited in CI, and reviewed before adding.
- Cryptography: use vetted libraries. Never implement a primitive. Constant-time comparison for
  secrets and tokens.
- Default deny. Least privilege for every credential, token, and service account.

### 3.10 Observability

**MUST: structured logging through one logger from the first commit.** Never `print`/`console.log`
in shipped code â€” it has no levels, no context, no redaction, and no way to turn it down without
editing every file. (Measured here: 460 `console.log` across 71 files.)

- Log lines carry a correlation/request id, a level, and structured fields â€” not interpolated prose.
- Never log secrets, tokens, full request bodies, or personal data.
- Add metrics for the things you would page someone about, and traces across service boundaries,
  before you need them.
- Health/readiness endpoints and a version stamp in the build.

### 3.11 Testing and the build gate

**MUST: a test harness and a CI pipeline exist before the second feature.**

- The pipeline runs: format check, lint, typecheck, unit tests, build. All must be **blocking**.
  A warning nobody fails on is a warning nobody reads.
- Test the layer that holds the risk. Pure functions are easy and are usually not where the money
  is. **Authentication, authorisation, payments, and data mutation need tests even though they are
  harder to write.** (Measured here: 82 test files, zero of which exercise any of 321 HTTP
  endpoints.)
- Tests exercise the real code path. **Never seed state by writing directly to the database to skip
  the production flow** â€” that tests your fixture, not your system.
- Every fixed bug gets a regression test in the same change.
- Deterministic tests: no wall-clock dependence, no network, no ordering assumptions, no shared
  mutable fixtures. Seed randomness explicitly.

### 3.12 Performance and resource budgets

**MUST: set explicit budgets at project start** for the things your domain cares about â€” bundle
size, cold start, p99 latency, frame time, memory ceiling, allocation rate, battery draw. A budget
nobody wrote down is a budget nobody met.

- **Measure before optimising, and measure after.** No performance claim without a number.
- But **choose the right algorithm and data layout up front**. Big-O and memory layout are design,
  not optimisation, and are expensive to change later.
- Avoid the N+1 pattern in every form it takes: queries in a loop, network calls in a loop,
  file opens in a loop, allocations in a hot loop.
- Do independent work concurrently. Sequential `await`s that do not depend on each other are a bug
  in slow motion.
- Cache deliberately, with an explicit invalidation story. "Always fresh" is a choice with a cost;
  so is "cached forever".

---

## 4. Universal code rules

Numbered for citation. Each states the rule, the failure it prevents, and how to gate it.

### Types and interfaces

**R-01 â€” Make illegal states unrepresentable.**
Model with sum types, newtypes, and non-empty collections so bad combinations cannot be constructed.
Prevents: whole categories of runtime validation. Gate: type checker.

**R-02 â€” Parse, don't validate. Convert untrusted input into typed values once, at the boundary.**
After the boundary, code deals in valid types, not in "strings someone checked earlier".
Gate: a boundary schema/validator, plus a lint rule banning raw body access in handlers.

**R-03 â€” No optional parameter whose omission silently degrades correctness.**
If forgetting it produces a quieter, wronger result rather than an error, make it required.
Measured failure: a structured-data builder took `evidence = {}`. All 12 call sites omitted it; a
field the spec calls required is emitted nowhere on the site, with no error anywhere.
Gate: the type checker, once the parameter is required.

**R-04 â€” No escape hatch without a scope, a reason, and a count.**
`any`, `unknown` casts, `@ts-ignore`, `unsafe`, `unwrap()`, reflection, `dynamic`. Smallest possible
scope, a comment explaining why the checker is wrong, and a CI count that cannot increase.

**R-05 â€” Never widen a type to make an error go away.** Fix the model or narrow correctly.

### Structure and duplication

**R-06 â€” Use the existing helper. If none exists and you write one, adopt it everywhere in the same
change.**
An abstraction nobody uses is worse than none: it is documentation that lies about the codebase.
Measured failure: a fetch wrapper with a usage docstring, 0 call sites, and 191 hand-rolled
duplicates of the thing it wraps.
Gate: a lint rule banning the raw form once the helper exists.

**R-07 â€” Copy-paste is a design decision and must be argued.**
Two similar blocks: consider it. Three: extract, or write down why not.

**R-08 â€” Keep functions small enough to hold in your head, and honest about what they do.**
A function named `getX` that also writes, logs, and sends email is a bug waiting for a reader.

**R-09 â€” Dependencies point inward: domain logic must not import UI, framework, or I/O.**
The core of the system should be testable with no network, no database, and no renderer.

**R-10 â€” Delete dead code. Do not comment it out.** Version control remembers; readers do not.
Dead parameters are the worst kind â€” they collect rot nobody reads. (Measured here: a `title`
parameter accepted at 67 call sites and never used, quietly carrying a dead product name.)

### Naming and readability

**R-11 â€” Name for the reader who arrives in a year with no context.**
No abbreviations that are not domain-standard, no `data`/`info`/`manager`/`helper`/`utils` as the
whole name, no single letters outside tight numeric loops.

**R-12 â€” Comments explain *why*, never *what*.** The code says what. If the code cannot say what,
fix the code. Comment every non-obvious invariant, every workaround with its cause, and every place
you deliberately did the surprising thing.

**R-13 â€” Match the surrounding code's idiom, formatting, and density.** A file with one paragraph in
a different style is harder to read than a file that is uniformly imperfect.

**R-14 â€” No magic values.** Named constants, defined once, near their meaning.

### Correctness and safety

**R-15 â€” Handle every error branch. No empty catch, no ignored error return.** (Â§3.6)

**R-16 â€” Validate at the boundary; trust inside it.** (R-02)

**R-17 â€” Check the result of every fallible write.** A database update whose error is discarded is
an outage you will diagnose at 3 a.m.

**R-18 â€” Idempotency for anything retried or externally triggered**: webhooks, jobs, payment
operations, message consumers. Use an idempotency key; make replay safe.

**R-19 â€” Never trust the client for authorisation, price, quantity, identity, or entitlement.**
Recompute server-side from your own data.

**R-20 â€” Concurrency-safe by construction.** Guard shared mutable state; prefer immutability and
message passing; document lock order where locks are unavoidable.

**R-21 â€” Resources are released on every path**, including error and cancellation paths. Use the
language's scope-bound mechanism (`defer`, RAII, `using`, `with`, try-with-resources).

### Change discipline

**R-22 â€” One change, one concern.** Do not mix a refactor with a behaviour change; the reviewer
cannot see either.

**R-23 â€” Never break a public contract silently.** API shapes, wire formats, save-file formats,
plugin interfaces, CLI flags, database columns others read. Version, deprecate, migrate.

**R-24 â€” Every bug fix ships with the test that would have caught it.**

**R-25 â€” Leave the gate stronger than you found it.** If your change reveals a class of error that
lint or tests could catch, add the check as part of the change.

**R-26 â€” No fake icons or logos; use only real, official icons.** Never invent, hand-approximate, or
fake the icon or logo of a real company, brand, service, or thing (Â§3.4). Use the official SVG/asset
or a verified icon library (Simple Icons, Lucide, Heroicons, Phosphor, Material Symbols); if the
real icon is not available, use plain text or ask for the asset.

---

## 5. The cheap-path trap catalogue

Each of these is locally faster and globally worse. When you notice yourself reaching for the left
column, stop.

| The quick way | Why it is tempting | What it costs | Do this instead |
|---|---|---|---|
| Start in an untyped language | zero setup, no config | permanent; nobody migrates a large codebase | Typed from file one (Â§3.1) |
| `as any` / `@ts-ignore` / `unsafe` to clear an error | one token, works instantly | copies itself; hides real bugs | Fix the model; narrow escape + comment + count |
| Inline styles | no file to create, no naming | no theming, no reuse, huge sweep to undo | One styling strategy (Â§3.4) |
| Hardcode the English string | it's just one label | every string, forever, plus emails and metadata | i18n layer from string one (Â§3.5) |
| Copy the list/constant into the second file | it's two lines | silent divergence nothing detects | One source of truth (Â§3.3) |
| `SELECT *` | fewer characters | invisible coupling, payload bloat, breaks on schema change | Name the columns you use |
| Query inside a loop | reads naturally | N+1; fine at 10 rows, fatal at 10,000 | Batch, join, or `Promise.all`-equivalent |
| Sequential awaits | linear to write | needless latency multiplied by every request | Run independent work concurrently |
| `console.log` | already in your fingers | no levels, no redaction, unremovable at scale | One structured logger (Â§3.10) |
| Empty catch to make it compile | error goes away | the error did not go away | Handle, or comment why it is ignorable |
| Skip the migration, edit the DB directly | ten seconds | environments diverge permanently | Versioned migration, always |
| Client-side fetch in a component | no server plumbing | waterfalls, no SSR, no SEO, no caching | Fetch on the server; pass data down |
| `force-dynamic` / disable caching to fix staleness | one line, symptom gone | every request now uncached, cost and latency | Correct revalidation, not cache removal |
| Test by inserting into the DB | avoids auth setup | tests the fixture, not the system | Exercise the real path |
| Add a second mechanism beside the existing one | avoids touching old code | two of everything, forever | Extend the existing one, or migrate it |
| Optional param with a permissive default | callers do not break | silent wrongness at every call site | Required param (R-03) |
| A `TODO` comment | acknowledges the debt | nothing ever reads it | A failing test, a tracked issue, or do it |
| Suppress the lint warning | green build | the class of bug becomes invisible | Fix it, or narrow the rule with a reason |
| Global mutable singleton | convenient everywhere | untestable, order-dependent, race-prone | Pass dependencies explicitly |
| Catch-all `except`/`catch (e)` around a block | stops the crash | hides the next five bugs too | Catch the specific failure you expect |
| Hand-draw or fake an icon/logo of a real company or thing | avoids sourcing the official SVG or icon package | misrepresents real brands, looks broken/amateur, must be ripped out later | Use the official brand SVG/asset or a verified icon library (Â§3.4, R-26) |

---

## 6. Making conventions stick â€” the gate catalogue

For every convention you intend to keep, attach one of these. This section is how Law II is applied.

### 6.1 Gate strength, strongest first

1. **Make it impossible.** Types, ownership, required parameters, sealed APIs, private constructors.
   The violation cannot be written.
2. **Compiler / typechecker.** Strict mode, exhaustiveness, no-implicit-any, warnings-as-errors.
3. **Lint rule that fails the build.** Restricted imports, banned syntax, required call patterns.
4. **Test that scans the source.** For conventions no linter expresses: "every route file exports a
   rate limiter", "every error code exists in the catalogue", "no catalogue contains a banned brand
   term". Twenty lines of `readdir` + regex + assert. This repository has two such tests and they
   are its best enforcement mechanism â€” generalise them.
5. **CI step with a ratchet.** A committed baseline count; fail if it rises. Lets you land the gate
   today on a codebase that violates it 500 times, and walk it down.
6. **Code review.** Human attention. Real, but it does not scale and it does not remember.
7. **A sentence in a markdown file.** Approximately zero, at scale. Use only for things genuinely
   unenforceable â€” taste, naming, judgment.

### 6.2 The ratchet pattern â€” how to gate an existing violation

Do not propose a "big cleanup". They do not finish. Instead:

1. Count today's violations. Commit the number as a baseline.
2. Add the check to CI, failing only if the count **increases**.
3. Fix opportunistically â€” every task lowers the number by whatever it touches.
4. Lower the baseline whenever it drops. Never raise it.
5. When it reaches zero, flip the check to hard-fail and delete the baseline.

This converts an unbounded backlog into a bounded, monotone process, and it stops the bleeding on
day one â€” which matters more than the cleanup.

### 6.3 Exception lists are where debt accumulates

Measured in this repo: the one real lint rule ships with a ~50-line ignore list, and those exact
directories carry 76% of the whole-client type casts, 79% of the disabled-caching pages, and 40% of
the inline styles.

**Rules for any carve-out:**
- Every entry has a dated comment saying why and what would remove it.
- The list may shrink freely and grows only with explicit human approval.
- Its length is reported in CI so it cannot quietly triple.
- No wildcard entries. Name files.

### 6.4 Gates for derived and generated content

Source-diff checks cannot see content that has no source. Translated strings, generated code,
snapshot fixtures, AI-produced copy, and vendored files need their **own** checks over the generated
artefact â€” not over the input that produced it. This is a real and non-obvious blind spot; it is how
a dead brand name survives a rename in two locale files while 33 others are clean.

---

## 7. Domain annexes

Read the one that applies. These are additions to Â§3â€“Â§6, not replacements.

### 7.1 Web applications

- **Server-render anything that must be indexed or that gates first paint.** Crawlers and AI
  retrievers do not reliably execute JavaScript. Client-side fetching of primary content is an SEO
  and performance defect, not a style choice.
- **No client-side data waterfalls.** Fetch on the server, pass down. If you must fetch on the
  client, fetch in parallel and colocate the request with the component that needs it.
- **Bundle budget, enforced in CI.** Code-split at route boundaries; lazy-load heavy, rarely used
  widgets; never ship a date/locale/icon library whole for three symbols.
- **Caching is explicit per route** â€” static, revalidated with a stated interval, or dynamic with a
  stated reason. Disabling caching to fix staleness is a symptom fix.
- Images: correct dimensions, modern formats, explicit width/height to prevent layout shift, lazy
  below the fold, preload the LCP element.
- Forms work without JavaScript where feasible; validate on both sides; never trust the client side.
- Set a Content-Security-Policy, `SameSite` cookies, `HttpOnly` for session tokens, and CSRF
  protection on state-changing requests.
- One canonical URL per resource, stable and lowercase; redirect the alternatives.
- Third-party scripts are a supply-chain and performance liability. Justify each; load them
  deferred; know which regions cannot reach them.

### 7.2 Backend services and APIs

- Contract-first: one schema, generated types on both sides, versioned explicitly.
- Every endpoint: authenticated, authorised, rate-limited, size-limited, timed out, and logged with
  a correlation id â€” by template, so new endpoints inherit it.
- Idempotency keys on every mutating external-facing operation (R-18).
- Pagination on every list endpoint from the first version. Adding it later breaks clients.
- Backpressure and bounded queues. Graceful shutdown that drains in-flight work.
- Migrations expand-then-contract (Â§3.8). Deploys must tolerate old and new code running together.
- Distinguish 4xx (caller's problem) from 5xx (yours) honestly; never return 200 with an error body.

### 7.3 Desktop applications

- Never block the UI thread. Long work goes to a worker, with progress and cancellation.
- Persist and restore window state, and handle multi-monitor, DPI changes, and display
  disconnection.
- Respect OS conventions: menu placement, keyboard shortcuts, file dialogs, dark mode, system
  accent, reduced motion, high contrast.
- Ship an auto-update mechanism in v1, signed. Retrofitting updates to an installed base is
  miserable.
- Store user data in the OS-designated locations; never beside the executable. Handle the app
  directory being read-only.
- Crash reporting with symbols, opt-in, redacted.
- If a renderer process exists, treat it as untrusted: no direct filesystem or shell access;
  a narrow, typed IPC surface, validated on the privileged side.

### 7.4 Native mobile

- Assume the process is killed at any moment: save state continuously, restore precisely.
- Design for offline first; queue mutations and reconcile; never assume connectivity.
- Request permissions at the moment of use, with an explanation, and handle every denial path.
- Battery and data are user resources: batch network, respect background execution limits, avoid
  polling and wakelocks.
- Never block the main thread. Keep frame time within budget on the *oldest* supported device.
- Support dynamic type sizes, screen-reader navigation, and RTL layouts from the first screen.
- Store secrets in the platform keystore/keychain. Never in preferences or plain files.
- Migrate local databases with versioned migrations, same as the server (Â§3.8).

### 7.5 Systems, embedded, and OS-level code

- Prefer a memory-safe language. Where `unsafe`/raw pointers are required, isolate them behind a
  safe interface with the invariant written down, and test that boundary hardest.
- Undefined behaviour is not a performance technique. Build with sanitisers and the strictest
  warnings; run them in CI.
- Bound everything: stack depth, allocation, recursion, loop iterations on untrusted input.
- Make allocation strategy explicit â€” and in real-time or interrupt contexts, prove there is none.
- Error handling without exceptions: explicit result types, checked at every call.
- Endianness, alignment, and integer width are stated for anything crossing a boundary.
- Concurrency: document the memory-ordering assumptions. Do not invent lock-free algorithms.
- Determinism and reproducible builds where the domain demands them.

### 7.6 High-performance and numeric code

- Correct first, with a reference implementation and a differential test against it. Then optimise,
  measuring at each step.
- Data-oriented design: choose layout for access pattern; contiguous over pointer-chasing; avoid
  false sharing.
- Know the actual bottleneck â€” memory bandwidth, latency, branch misprediction, or compute â€” before
  changing anything. Profile; do not guess.
- Keep the naive implementation, tested, as an oracle. Optimised code that nobody can check is a
  liability.
- Numerical stability is a correctness property: know your error accumulation; never compare floats
  for equality; document tolerances.
- Parallelism last, after the serial version is right and measured.

### 7.7 Video games

- **Separate simulation from rendering.** Fixed-timestep simulation, interpolated presentation. This
  is nearly impossible to retrofit and it decides whether physics is stable and networking is
  possible.
- **Determinism is a day-one architectural decision.** If replay, spectating, rollback netcode, or
  competitive integrity might ever matter, the simulation must be deterministic: fixed timestep, no
  float non-determinism across platforms where it matters, seeded RNG threaded explicitly, no
  iteration over unordered containers in simulation.
- Frame budget in milliseconds, per platform, enforced by an automated performance test. A frame
  spike is a bug with a ticket, not a vibe.
- **No allocation in the hot loop.** Pools, arenas, and preallocated buffers. Know your GC's
  behaviour, or avoid it in the frame path.
- Asset pipeline from the first asset: source assets versioned, build step deterministic and
  cached, runtime formats generated â€” never hand-edited binaries.
- Data-driven content: designers change data, not code. Hot-reload it.
- Save-file format is a public contract (R-23): versioned, forward-compatible, with a migration path.
  Players do not accept losing saves.
- Input is abstracted from devices immediately; rebinding and multiple simultaneous device types are
  requirements, not features.
- Multiplayer: the server is authoritative, the client predicts, and everything from the client is
  hostile input.
- Accessibility: subtitles, colourblind-safe palettes, remappable controls, difficulty options,
  motion reduction. Cheap early, expensive late.

### 7.8 Data pipelines and ML systems

- Pipelines are idempotent and restartable; a rerun over the same input produces the same output.
- Data has a schema and it is validated on ingest. Schema-on-read is how silent corruption spreads.
- Lineage and versioning for datasets, features, and models â€” you must be able to reproduce any
  result you shipped.
- Separate training from serving code paths only where necessary, and test that they agree.
- Backfills are explicit, bounded, and observable. Never a one-off script run by hand.

---

## 8. Agent conduct

Rules for how the agent works, independent of what it is building.

### 8.1 Before writing

**A-01 â€” Read before writing.** Open the neighbouring files, the existing helper, the type
definitions, the test for the thing you are changing. Do not infer the codebase from its file names.

**A-02 â€” Search for the existing mechanism first.** Before adding a helper, a utility, a
dependency, a constant, or a pattern, grep for what is already there. Most "missing" things exist
under a different name.

**A-03 â€” Before adding a dependency, justify it.** Is it already in the tree? Does the standard
library do it? What is its size, maintenance status, licence, and transitive footprint? Pin it.

**A-04 â€” Establish the foundation decisions (Â§3) before the first feature of a new project.**
If unspecified, take the default in this document, state your choice in one line, and continue.

### 8.2 While writing

**A-05 â€” Take the stricter path by default** (Â§2.6). Do not choose the loose option because it is
faster to produce.

**A-06 â€” Never disable a check to make your change pass.** Not lint, not types, not a failing test.
If a check is wrong, fix the check deliberately and say so.

**A-07 â€” Do not leave the codebase with two ways to do one thing.** If your change introduces a
better mechanism, migrate the callers in the same change or do not introduce it (R-06).

**A-08 â€” Do not invent scope, and do not quietly reduce it.** Build what was asked. If part of it is
blocked, complete everything else and say exactly what you left and why.

**A-09 â€” No placeholder that can be mistaken for working code.** No stub returning fake data, no
`TODO` standing in for a requirement, no hardcoded sample values on a path that will run. If
something is incomplete, it fails loudly or it is clearly marked in the response.

**A-10 â€” Never fabricate.** Not data, not test results, not API behaviour, not a citation, not a
capability in the UI, and not an icon or logo of a real company, brand, or thing (R-26). If you do
not know, find out or say so. Text and visuals shown to users must not assert or depict anything the
system has not actually established or sourced from the real asset.

### 8.3 After writing

**A-11 â€” Verify, do not assume.** Run the typecheck, the tests, the build, the linter. For anything
user-visible, exercise it. Report what you actually ran.

**A-12 â€” Report failures honestly and specifically.** If tests fail, say so and paste the output. If
you skipped a step, say which. Never describe unverified work as done.

**A-13 â€” Add the gate.** If your change establishes or repairs a convention, add the mechanical
check in the same change (R-25).

**A-14 â€” Correct the documentation you just proved wrong.** A guide file that misstates the code is
a defect generator â€” it will be read by everyone who comes next. Fixing a wrong sentence is often
the highest-leverage change available.

### 8.4 Judgment

**A-15 â€” Raise a concern once, clearly, then proceed.** If the human reaffirms, that is the
decision; build the full thing under stated assumptions.

**A-16 â€” Ask only when the answer changes what you build** (Â§10). Otherwise decide, state the
assumption, and continue.

**A-17 â€” Prefer the boring, conventional solution.** Novelty is a cost paid by every future reader.
Clever is a liability unless the problem is genuinely hard.

**A-18 â€” Check the scope of your own checks.** A clean scan proves nothing if it looked in the wrong
place. Before reporting "none found", state what the scan covered and ask what it excluded. This is
not hypothetical: a brand-name audit in this repo came back clean because it searched the source
tree and the English catalogue, while the defect lived in the translated catalogues.

---

## 9. Day-zero checklist

Run this before the first feature of a new project, and revisit at every architectural fork.

**Foundation**
- [ ] Statically typed language chosen; strictest settings enabled (Â§3.1)
- [ ] Formatter and linter configured, both blocking in CI
- [ ] Test framework installed, with one real test
- [ ] CI pipeline: format, lint, typecheck, test, build â€” all blocking
- [ ] Lockfile committed; dependency audit in CI
- [ ] `.gitignore` covers secrets, build output, local state

**Representation**
- [ ] Money, time, ID, and unit representations decided (Â§3.2)
- [ ] Error model chosen per layer (Â§3.6)
- [ ] Concurrency/async model chosen (Â§3.7)

**Structure**
- [ ] Source-of-truth map: where does each fact live, and what derives from it (Â§3.3)
- [ ] Typed, validated config module; nothing else reads the environment
- [ ] Directory layout and module boundaries; domain core free of I/O

**User-facing**
- [ ] i18n layer wired before the first string (Â§3.5)
- [ ] Single styling strategy chosen; inline styles banned (Â§3.4)
- [ ] Theming tokens and dark/light from the start
- [ ] Accessibility baseline established
- [ ] Real icon library and official brand SVGs only; no fake or hand-drawn company/thing icons (Â§3.4, R-26)

**Data and security**
- [ ] Migration tooling in place; first migration committed (Â§3.8)
- [ ] Secrets management decided; nothing in source (Â§3.9)
- [ ] Input validation at every boundary
- [ ] Rate limiting and size limits in the endpoint template

**Operations**
- [ ] Structured logger; `print`/`console` banned by lint (Â§3.10)
- [ ] Correlation ids threaded through
- [ ] Performance budgets written down (Â§3.12)
- [ ] Health check and version stamp

**Meta**
- [ ] This file, or the project's adaptation of it, committed
- [ ] Every convention above has an actual gate (Â§6), not just a sentence
- [ ] Exception lists, if any, are dated and reported in CI (Â§6.3)

---

## 10. When to ask the human

Ask when the answer changes what gets built and you cannot recover from a wrong guess:

- Foundational choices with no reasonable default in this document, or where the human's
  constraints (team skills, platform, deadline, existing systems) plausibly override it.
- Product behaviour that is genuinely ambiguous â€” what should happen in this edge case.
- Anything irreversible or externally visible: deleting data, publishing, sending messages, spending
  money, changing a public contract, altering security posture.
- Where this standard conflicts with an explicit project instruction.

Do **not** ask about:

- Anything Â§3 gives a default for. Take the default and state it in one line.
- Formatting, naming, and structure â€” follow the surrounding code.
- Whether to add tests, types, validation, error handling, or the gate. Yes.
- Permission to do the task correctly rather than quickly.

---

## Appendix â€” one-page summary

If only one page of this is remembered:

1. **Typed, strict, from the first file.** No exceptions, including scripts.
2. **Pay for expensive-to-reverse decisions on day one**, when they are free: types, migrations,
   i18n, styling strategy, error model, money/time representation.
3. **Every convention gets a mechanical gate**, or it will decay to zero. Measured: 100% vs 0%
   adoption in one codebase, decided entirely by whether something failed.
4. **One way to do each thing.** Never two mechanisms for one job.
5. **Prefer loud failure to silent wrongness.** Required over optional-with-default. Compile error
   over runtime error over log line over nothing.
6. **One source of truth per fact.** Generate; never hand-copy.
7. **No inline styles, no hardcoded user-facing strings, no fake icons or logos (only real official assets/libraries), no `console.log`, no swallowed errors, no
   `as any`.**
8. **Validate at the boundary into typed values; trust nothing from outside the process.**
9. **Test where the risk is** â€” auth, money, mutation â€” not only where testing is easy.
10. **Use the existing helper; if you write one, adopt it in the same change.**
11. **Ratchet, don't crusade.** Baseline the violations, fail on increase, walk it down.
12. **Verify and report honestly.** Say what you ran, what passed, and what you did not do.




///////////////////////////////////////////////////



# Comprehensive Research Methodology and Workflow

## Executive Summary  
- **Scope & Questions:** Begin by framing clear objectives and research questions. Objectives should outline the studyâ€™s subject and aims (often a few concise sentences). Good objectives narrow a broad interest into a specific, measurable purpose.  
- **Methodology:** Adopt a systematic search strategy. Use multiple databases (e.g. PubMed, Scopus, Web of Science, Google Scholar) and precise search strings with Boolean operators (AND/OR/NOT). Define explicit inclusion/exclusion criteria (e.g. date range, language, domain relevance) and document every step. Iteratively refine queries and track yields, often visualized via a PRISMA flow diagram.  
- **Sources:** Prioritize **primary/authoritative sources**: peer-reviewed journals, official statistics and government portals (e.g. Data.gov, WHO, World Bank), industry whitepapers (McKinsey, Gartner), and high-quality open data repositories. Libraries and reference lists can reveal leading studies.  
- **Data Collection:** Plan to gather data via APIs (Twitter API, NOAA, OECD, etc.), web scraping (with tools like Pythonâ€™s BeautifulSoup or Scrapy), or downloading open datasets. Ensure legal/ethical compliance: respect robots.txt and terms of service, avoid private data without consent, and consider privacy laws (e.g. anonymize personal info).  
- **Analysis:** Synthesize findings with mixed methods. Qualitative data can be coded thematically (identifying patterns or themes in text). Quantitative data can undergo meta-analysis (statistically pooling study results for overall effect), descriptive stats, and inferential tests (t-tests, regression). Visualize results with appropriate charts.  
- **Deliverables & Timeline:** Typical outputs include a **written report** (PDF/Word), a **summary presentation** (PowerPoint/Slides), and any **data/code** appendices. A rough timeline might be: 2â€“4 weeks for literature review and protocol, 2â€“4 weeks data collection, 2â€“3 weeks analysis, and 1â€“2 weeks report writing. Effort depends on project scope (small projects may take ~1 month, large ones several months).  
- **Risks & Uncertainty:** Anticipate limitations: incomplete or biased data sources, access restrictions, or conflicting evidence. Document uncertainties (e.g. confidence intervals, contradictory findings) and mitigate bias by triangulating multiple sources. Be transparent about assumptions and data gaps.  
- **Visual Outputs:** Use **tables** to compare options or list key data; **charts** (bar, line, scatter, pie, maps) to show trends or distributions; and **diagrams** (flowcharts, process charts, Gantt timelines). *Mermaid* diagrams can clarify workflows (see example below). These enhance clarity and help convey complex processes.

## 1. Research Objectives and Questions  
- **Define Scope:** Start by identifying the general research area and gaps in existing knowledge. Consult mentors or literature to refine a focus.  
- **Set SMART Objectives:** Write objectives that are *Specific*, *Measurable*, *Achievable*, *Relevant*, and *Time-bound*. For example, refine â€œmarine biologyâ€ to â€œanalyze five-year trends in algae levels in [Lake X]â€.  
- **Formulate Research Questions:** Convert objectives into clear questions (e.g. â€œHow have algae levels in Lake X changed from 2021â€“2025?â€). Good research questions guide search strategies and analysis.  
- **Why Objectives Matter:** Clear objectives focus the project and guide methodology. They help determine which methods to use and provide benchmarks to evaluate success.  

**Search Queries Examples:**  
- *â€œhow to define research objectivesâ€*  
- *â€œformulating research questions methodologyâ€*  
- *â€œSMART research objectives examplesâ€*  

## 2. Methodology and Search Strategy  
- **Approach:** Use a structured (often systematic) literature-review framework. Common phases include (1) *protocol definition* (questions, criteria, team roles), (2) *reference collection*, (3) *screening*, and (4) *synthesis*. At each stage, ensure transparency and allow iteration (e.g. revising search terms if objectives evolve).  
- **Databases & Search Engines:** Query â‰¥2 major databases relevant to your field: multidisciplinary (Google Scholar, Scopus, Web of Science), domain-specific (PubMed for biomedicine, IEEE Xplore for engineering, SSRN for social sciences), and library catalogs. Use both broad and specialized sources.  
- **Search Techniques:** Construct precise search strings using **Boolean operators** and **exact phrases**. Include synonyms and relevant keywords, and use filters (dates, language). For example:  
  ```
  (("systematic review" OR "meta-analysis") AND ("data collection" OR "data pipeline") AND "research methodology")
  ```  
- **Inclusion/Exclusion Criteria:** Define in advance which studies qualify. E.g. include recent (last 5â€“10 years), peer-reviewed works; exclude non-English or non-accessible sources. Criteria might be based on relevance (does it cover your variables?), methodology (studies with primary data), or quality (sample size, publication venue).  
- **Screening Process:** After retrieval, screen titles/abstracts quickly to exclude off-topic papers (ambiguous cases move to next round). Then read full texts and apply a scoring or checklist to decide inclusion. Keep detailed logs of decisions (reasons for exclusion) and generate a flowchart (e.g. PRISMA) to document the selection process.  
- **Iterative Refinement:** If searches return too few or too many results, tweak keywords or add/remove filters. Track how yields change to ensure coverage.  

**Table â€“ Search Resources Comparison:**  

| Resource                  | Strengths                          | Limitations                         | Access Level   |
|---------------------------|------------------------------------|-------------------------------------|----------------|
| **Google Scholar**        | Broad scope, citation tracking     | Includes non-peer sources, low precision  | Free           |
| **Academic Databases**    | Curated, often up-to-date (e.g. PubMed, IEEE Xplore, SSRN) | May require subscription, narrower scope | Varies (institutional) |
| **Government & Org Data** (e.g. data.gov, WHO) | Authoritative stats and reports    | Subject-specific; interface limitations | Free |
| **Industry Reports** (e.g. McKinsey, Gartner) | In-depth market analysis           | Often paywalled, may reflect organizational bias | Usually paywalled |

**Recommended Search Queries:**  
- *â€œsystematic literature review protocol exampleâ€*  
- *â€œadvanced Boolean search techniquesâ€*  
- *â€œdatabase search strategy research methodologyâ€*  

## 3. Primary and Authoritative Sources  
- **Academic Journals:** Target top journals and conference proceedings in the field. Use their websites or indexes (e.g. IEEE, ACM, Nature, etc.). Recent review articles and seminal papers provide high-quality insights.  
- **Official Data Portals:** Government and NGO sites (e.g. Eurostat, OECD, WHO, U.S. Census Bureau) often host raw data and reports. These are authoritative for statistics. Also consider standards bodies (ISO, W3C) for technical guidelines.  
- **Industry Publications:** Look for whitepapers, market analyses, and technical briefs from reputable organizations (e.g. Gartner reports, IMF/OECD forecasts). These provide practical context and data, though note potential bias.  
- **Specialized Repositories:** Domain-specific archives (e.g. arXiv for preprints, UCI Machine Learning Repository, Kaggle datasets) can supply raw datasets and pre-publication studies.  
- **Expert Networks:** If applicable, consult experts or professional associations; their bibliographies or guides (e.g. librarian subject guides) can highlight key sources.  

_Since no single source is exhaustive, cross-reference multiple types to ensure coverage of the topic from both theoretical and practical angles._ 

## 4. Data Collection Plan and Tools  
- **Data Sources:** Depending on the topic, plan to collect primary or secondary data. Options include: (a) **APIs** â€“ many organizations offer APIs (Twitter, Google Scholar via SerpAPI, Climate APIs, etc.), (b) **Open Datasets** â€“ download CSV/JSON from portals (e.g. World Bank Open Data), (c) **Web Scraping** â€“ extract data from web pages when APIs arenâ€™t available, (d) **Surveys/Interviews** â€“ for primary qualitative data (design questionnaires or interview guides).  
- **Tools & Automation:** Use programming (Python/R) for data tasks. Popular libraries: `requests`/`BeautifulSoup`/`Selenium` for scraping; `pandas`/`dplyr` for data wrangling; survey platforms (Qualtrics, Google Forms) if needed; APIs often have SDKs or client libraries. Maintain code in Jupyter notebooks or scripts for reproducibility.  
- **Data Ethics & Legal:** Always check website **robots.txt** and terms of service before scraping. Avoid copyrighted or personal data without permission. For social or personal data, follow ethical guidelines (e.g. anonymize, obtain consent or IRB approval if publishing results). Note that many public facts (e.g. numeric data, news) are generally uncopyrightable, but respect licenses on images or text.  
- **Data Quality:** Validate and clean collected data. Remove duplicates, handle missing values, and verify with cross-checks. Document any transformations or assumptions (e.g. how outliers were treated).  

**Example Data Collection Queries:**  
- *â€œopen data API list for [relevant domain]â€*  
- *â€œweb scraping Python tutorial for public dataâ€*  
- *â€œethical guidelines web scraping academicâ€*  

## 5. Synthesis and Analysis Methods  
- **Qualitative Analysis:** If data includes text (interview transcripts, documents, forum posts), use **thematic analysis**. Code the data by identifying patterns/themes: read transcripts, assign labels to key concepts, and iteratively group these into higher-level themes. Software like NVivo, Atlas.ti, or open tools (e.g. Delve) can aid coding and ensure consistency (e.g. intercoder checks). Summarize findings in narrative form, linking themes back to research questions.  
- **Quantitative Synthesis:** For numerical data or compiled study results, use statistical methods:  
  - **Descriptive statistics:** mean, median, proportions, etc., to summarize datasets.  
  - **Inferential tests:** t-tests, chi-squared, ANOVA, or regression models to test hypotheses.  
  - **Meta-analysis:** If aggregating published results from multiple studies, compute combined effect sizes and confidence intervals. This can reveal overall trends and help â€œresolve uncertaintiesâ€ across studies. Use established software (e.g. RevMan, Râ€™s `meta` package).  
- **Mixed Methods:** Integrate qualitative insights with quantitative findings. For instance, use charts to illustrate statistical trends, then explain them via coded qualitative themes (triangulation).  
- **Visualization:** Choose visuals that match data types and messages. Common examples: bar/column charts for category comparisons; line charts for time trends; scatterplots for correlations; maps for geographic data. Use color and labeling wisely for clarity.  

**Recommended Analysis Queries:**  
- *â€œthematic analysis qualitative coding stepsâ€*  
- *â€œmeta-analysis steps systematic reviewâ€*  
- *â€œdata visualization chart types examplesâ€*  

## 6. Deliverables, Formats, Timelines, and Effort  
- **Deliverables:** Typical outputs include:  
  - **Research Report:** A detailed document (15â€“40 pages) covering objectives, methods, results, and conclusions. Include tables of sources/methods and references. Formats: PDF or Word.  
  - **Summary Presentation:** A slide deck (10â€“15 slides) highlighting key questions, findings, and visualizations for stakeholders.  
  - **Data & Code:** Appendices or repositories containing datasets (e.g. CSV) and analysis scripts (Jupyter notebooks, R scripts) for transparency and reproducibility.  
  - **Optional:** Infographics or dashboards (e.g. Tableau, Power BI) for interactive exploration of results.  
- **Timeline:** A sample schedule (assuming 3-month project):  
  - Weeks 1â€“2: Define questions, set objectives, initial literature scoping.  
  - Weeks 3â€“5: Execute systematic search, collect and screen sources.  
  - Weeks 6â€“8: Data collection (download/API/scrape) and preliminary analysis.  
  - Weeks 9â€“10: Deeper analysis and synthesis (coding, statistical tests).  
  - Weeks 11â€“12: Draft report and visual materials; revise.  
  - Week 13: Final edits, presentation prep.  
- **Effort Estimates:** Rough person-hours vary by scope: small studies (a few hundred hours), comprehensive projects (1000+ hours). Be realistic: factor in time for data cleaning and unexpected delays.  

**Example Deliverables Table:**  

| Deliverable          | Format               | Est. Effort    | Audience                  |
|----------------------|----------------------|----------------|---------------------------|
| Final Report         | PDF/Word (30â€“50 pp.) | 40â€“80 hrs      | Experts, decision-makers  |
| Executive Summary    | PDF/Slides (1â€“2 pp.) | 5â€“10 hrs       | Managers, stakeholders    |
| Presentation Slides  | PPT/Google Slides    | 8â€“16 hrs       | Internal teams, clients   |
| Data & Code Package  | CSVs + code repo     | 10â€“20 hrs      | Researchers, auditors     |
| Visualizations       | Charts/Diagrams      | 10â€“20 hrs      | Report readers, media     |

## 7. Risks, Limitations, and Uncertainty  
- **Data Gaps:** Some desired data may not exist or be inaccessible. Mitigation: document missing elements, seek proxy measures, or broaden scope.  
- **Bias:** Publication bias (positive results more likely published) or selection bias (e.g. English-only sources) can skew findings. Counter by searching gray literature (theses, reports) and noting bias in limitations.  
- **Quality Issues:** Inconsistencies or errors in source data. Check for data quality, corroborate with multiple sources, and flag dubious values.  
- **Technical Constraints:** Limited API quotas or scraping bans can hinder data collection. Plan for backups (alternative sources or sampling) and respect limits.  
- **Time Pressure:** Rushing may lead to oversights. Build in review iterations and peer checks (e.g. have a colleague verify methods).  
- **Uncertainty Handling:** Quantify uncertainty where possible (e.g. confidence intervals, error bars). For qualitative conclusions, present multiple interpretations if data is ambiguous. Transparently note â€œknown unknownsâ€ and suggest areas needing further study.  
- **Risk Register:** Maintain a simple log of identified risks (e.g. â€œPotential paywall blocking key reportâ€) with mitigation actions (â€œUse library access or email authorâ€). Update it as the project progresses.  

## 8. Visual Outputs (Examples)  
- **Tables:** Use for structured comparisons, codebooks, or summarizing metadata. E.g. tabulate inclusion/exclusion counts or compare methodologies (see tables above).  
- **Charts:** Common choices:
  - *Bar/Column Charts* â€“ categorical comparisons (e.g. counts of studies by year).  
  - *Line Charts* â€“ trends over time (e.g. publication count trend).  
  - *Scatterplots* â€“ correlations (e.g. effect size vs. sample size).  
  - *Pie/Donut Charts* â€“ proportion breakdowns (use sparingly).  
  - *Maps* â€“ spatial patterns (if location is relevant).  
- **Diagrams/Flows:**  
  - *Flowcharts* â€“ research process (see example below).  
  - *Gantt Charts* â€“ timelines (e.g. project plan).  
  - *Concept Diagrams* â€“ frameworks or models from the literature.  

**Mermaid Flowchart Example:**  

```mermaid
flowchart LR
    A(Define Scope) --> B(Develop Questions)
    B --> C(Search Databases)
    C --> D(Screen & Select)
    D --> E(Collect Data)
    E --> F(Analyze Data)
    F --> G(Interpret Findings)
    G --> H(Report Results)
```

*(Diagram: A simplified research workflow from scoping to reporting.)*  

Include clear captions and references (if adapted from a source). Always ensure figures/tables have titles and notes explaining content.

---

**Recommended Search Queries (Examples):**  

- *â€œdefine research objectives and hypothesesâ€*  
- *â€œsystematic review search strategy best practicesâ€*  
- *â€œdata collection API open dataâ€*  
- *â€œthematic analysis steps qualitative researchâ€*  
- *â€œmeta-analysis methodology effect sizeâ€*  

Use these in databases or even web search to find methodological guides, tutorials, and best-practice articles. 

**Example Citations:** In crafting objectives and methods, sources emphasize precision and planning. For instance, Indeedâ€™s research guide notes that well-defined objectives â€œoutline the subject and aimsâ€ of a project, and that objectives should refine a broad topic into a specific purpose. Systematic review literature recommends protocol-driven approaches: specify focused questions, use rigorous search strings across multiple databases, and transparently log every inclusion/exclusion. When synthesizing, thematic coding is highlighted as a way to â€œidentify patterns of meaningâ€ in qualitative data, while meta-analysis pools quantitative findings to improve statistical power.  

Each phase of the research should be documented; use tables and flow diagrams to present methods (e.g. search strategy table, PRISMA diagram). This structured workflow ensures comprehensive coverage of the topic, clear justification of choices, and reproducible results. 

**Sources:** Recommended authoritative references include methodology texts and guides (e.g. on systematic reviews), standard textbooks, official data portal documentation, and high-impact journals in the relevant field. Citations above illustrate typical recommendations from connected sources; further reading should be drawn from current academic and industry publications to stay up-to-date with best practices.