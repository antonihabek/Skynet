# Publishing this repository

The existing private repository has historical Hub documents, private build logs and old TLS test
keys in reachable commits. Making that repository public would expose them (§72.1). Removing files
from the current checkout does not remove their history or old pull-request diffs.

## Preserve the repository and commit history

Keep the existing GitHub repository, branches and full development history. Do not replace it with
a new repository or collapse the history into one commit. Retain a verified private backup before
preparing any historical cleanup:

```bash
git bundle create /path/to/private-backup.bundle --all
git bundle verify /path/to/private-backup.bundle
```

Prepare any cleanup in a disposable mirror, leaving the working repository and GitHub unchanged
until the result has been reviewed. Limit removal to the historical private paths listed above:
`PROGRESS.md`, `BUILD-LOG.md`, the Hub's separate architecture and build-plan documents, and the old
Spot TLS fixtures. Keep authors, dates, commit messages, commit order and merge relationships;
retain commits that become empty after those paths are removed.

**Removing a file from old commits changes those commits' IDs and the IDs of their descendants.**
The timeline can be preserved, but the original hashes cannot remain identical when their contents
or parents change. If the hashes must stay identical, the historical files remain accessible too.
Do not rewrite or force-push existing history without explicit approval of that tradeoff.

Compare the original and proposed history before changing GitHub: commit counts, authors, dates,
messages, graph and the changed paths. Scan every candidate ref, not only the current checkout:

```bash
node tools/check-publication.mjs
node tools/check-mirrors.mjs
node tools/robot-support.mjs --check
gitleaks git --redact --no-banner --log-opts=--all .
```

Also run the checks in [CONTRIBUTING.md](../CONTRIBUTING.md). Gitleaks uses the checked-in configuration;
exceptions match specific public verification-vector fields and literal examples, not whole files.
`.gitleaksignore` also names the two historical commits of the old Spot TLS key, by fingerprint; the
key committed anywhere else is still reported, and the entries can go once a cleanup removes them.

## GitHub setup

1. Keep `antonihabek/Skynet` as the existing repository. Prepare and review any targeted history
   cleanup before changing its visibility.
2. After approval, update the necessary refs in that same repository. Old pull-request refs and
   cached commit views can retain removed contents even after a force push; verify their treatment
   through GitHub's sensitive-data-removal process before treating the repository as clean.
3. Enable Issues and Discussions. Enable private vulnerability reporting when the repository is
   public, then verify that the link in [SECURITY.md](../SECURITY.md) opens the reporting form.
4. Configure branch protection to require the `ci` checks, `package` bundle checks and `publication`
   secret scan. Verify the actual check names after the first run. The
   [protection configuration](../tools/publication/branch-protection.json) requires pull requests and
   green checks and prevents force pushes and deletion of `main`. It permits the sole maintainer to
   merge without another person's approval; raise the approval count when more reviewers join.
5. Run `ci.yml`, `package.yml` and the scheduled substrate, fleet, fault and seed workflows. A billing
   or spending-limit refusal means the job did not run. Resolve that account setting or provide an
   eligible runner; do not label an unexecuted check successful.

Some settings are unavailable to private repositories on the current GitHub plan. Apply and verify
them during the visibility transition. Local test results do not replace that verification.

## First binary release

The README leads with source installation until downloadable assets exist. Publish a version tag
only after the current checks pass. `package.yml` tests native x86-64 and aarch64 bundles and refuses
to publish if either is missing. It also checks the tag against `Cargo.toml`.

The bundle includes `LICENSE`, `NOTICE` and `LICENSES/`. After publishing, check both architecture
downloads, checksums, attestations and the installer from outside the source checkout. Add the actual
release date to the changelog. Documentation Pages setup is optional; the repository's Markdown
guides work without it.
