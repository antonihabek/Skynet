# Overnight task: get GitHub's `ci` and `package` workflows green on antonihabek/Skynet

You are on a Linux machine with this repository. Work until both workflows pass on a pull request,
or until you are blocked on something only the owner can do. Read `CLAUDE.md` and
`CONTRIBUTING.md` before you change anything, and follow them: cite the spec by section (`§33.1`),
fail loudly, and never weaken a check to make it pass. `docs/skynet-os-architecture.md` is
mirrored with another repository: do not edit it.

## Where to start

Branch `claude/ci-fix` holds one commit (`Make ci and package pass on GitHub's runners again`) on
top of `main` at `119f626`. Check it out and read that commit first; its message explains each
fix. If the branch is not on the remote, stop and say so: the fixes exist nowhere else.

What was wrong, and what the commit does about it:

- **Billing.** From 2026-10-11 to 2026-11-05 GitHub refused every job before it started. That has
  been lifted. A job that fails in under 15 seconds with "recent account payments have failed" is
  this again: stop and report it, don't try to fix it in code.
- **package:** `packaging/bundle.sh` had no execute bit (exit 126). Fixed.
- **ci / rust:** a new clippy 1.100 lint `needless_range_loop` in `crates/skynet-ring`. GitHub's
  Ubuntu images set `kernel.apparmor_restrict_unprivileged_userns=1`, which broke the user-manager
  sandbox in `crates/skynetd-io/e2e.sh`; a workflow step now sets it to 0. `crates/skynetd-io/sandbox.sh`
  ran binaries from a home directory the sealed unit's user can't enter on ubuntu-26.04; it now
  installs them under its own root.
- **ci / windows:** the same lint. Tests that use the POSIX symlink activation or write unit-named
  paths (`skynet:…`, and `:` is illegal on Windows) are now `cfg(unix)`.
- **ci / abi:** the same AppArmor step (the `vcan.sh` suites use `unshare -rn`). Pinned to
  `ubuntu-24.04` because ROS 2 Jazzy doesn't exist for 26.04, which `ubuntu-latest` has been
  since 2026-10-19. Eleven entries in `drivers/fault-vocabulary.json` (and
  `drivers/rainbow/sim/gen_vocab.py`) now say "measured", as `tools/fault-vocab/selftest.py`
  requires. `skynet driver check` (`crates/skynet-cli/src/check.rs`) now stops the first session
  again before closing it, so the F76 second-session check really follows a stopped session. It
  had been blind since commit `d794198`, and its control test
  `a_stop_that_outlives_its_session_is_refused` had been failing unseen.

## What was verified before the handoff, and what was not

Verified, on Windows (Rust 1.100) and on WSL Ubuntu 24.04: fmt, clippy `-D warnings` and the whole
workspace test on both. Every step of the `rust` job, including the daemon end to end with systemd
required and the system-manager sandbox, which failed without the fix and passes with it. The whole
`package` path: bundle, `get.sh`, `test-install-needs.sh`, `virtual-robot.sh up`, `install.sh --check`.
`node tools/check-ci-steps.mjs`, `tools/fault-vocab/selftest.py`, `node tools/check-fault-vocab.mjs`.

**Not** verified:

1. **The `abi` job as a whole.** A local run only got through 5 of its 78 steps. The `check.rs` fix
   makes `skynet driver check` stricter for all 36 drivers whose Makefiles call it. Any driver
   added after 2026-09-26 whose e-stop latch survives `open` will now fail
   `safety.estop.latency: the first session's stop does not outlive it`. That is a real F76
   defect: **fix the driver, not the check.**
2. The ROS steps on ubuntu-24.04 (they have never run on GitHub).
3. The AppArmor step and the `sandbox.sh` fix on GitHub's actual runners.
4. `package`'s `ubuntu-22.04-arm` leg. The matrix only adds it for a public repository, the repo
   was private when the last runs were queued, and it has never run.

## The work

1. Check out `claude/ci-fix`. Run `abi` locally first, because it is the slow, unverified one:
   `node tools/run-ci-job.mjs abi` (it reads the steps out of `ci.yml`, runs every one, and
   reports one line each). Use `--only=<substring>` to re-run a step. Then run `rust` the same way.
   Fix what fails, one concern per commit, each with the test that would have caught it where
   that's possible.
2. Run the checks in `CONTRIBUTING.md` *Before you open a pull request* before every push.
3. Push `claude/ci-fix` and open a pull request to `main`. Both workflows run on `pull_request`.
   Read every failing job's log (`gh run view <id> --log-failed`, or
   `gh api repos/antonihabek/Skynet/actions/jobs/<job-id>/logs` for one job while the run is still
   going). Fix, push, repeat. `abi` takes about 45 minutes, so use the wait to reproduce the next
   failure locally.
4. **Never push to `main` and never merge the pull request.** The owner reviews it.

Out of scope: the scheduled workflows `faults`, `substrates` and `seeds` (they fail for their own
reasons), and anything not needed for `ci` and `package`. The owner has uncommitted work on their
own machine in `README.md`, the driver READMEs, `CHANGELOG.md`, `docs/`, `tools/`, `ci.yml` and
`NOTICE`. Don't recreate it. If a fix collides with one of those files, keep the change minimal and
say so in the PR.

End commit messages with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, and the pull
request body with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

## When you stop

Leave a comment on the pull request saying: which jobs are green, every fix you made and why (by
spec section or F-number), anything you could not fix and what it needs from the owner, and any
step that "passed" only by being reported as not run.
