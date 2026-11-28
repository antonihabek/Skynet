# Third-party licences and attribution

These are unmodified upstream licence, notice and package-metadata files for the robot descriptions
and patch identified in [NOTICE](../NOTICE). They retain the upstream copyright statements and terms.

[sources.json](sources.json) records the repository, exact source commit, original path, SHA-256 and
local files covered by each notice. Follow the source URL as
`https://github.com/<repository>/blob/<commit>/<upstreamPath>` to inspect the original.

The root [Apache-2.0 licence](../LICENSE) covers Skynet's own work. It does not replace these terms.
Robot descriptions retain their upstream provenance comments; additions to their `ros2_control`
blocks are identified separately in those comments.

## Upstream declarations that need care

- AUBO's pinned `aubo_description` package declares **BSD** without shipping a standalone licence
  text or identifying a variant. Its original package metadata is retained here, along with the BSD
  texts shipped in the parent driver's `aubo_msgs` package and AUBO's official `aubo_robot` repository.
  Each is identified by its actual source; neither is represented as a new licence grant for another
  package.
- The older Doosan commit used for `doosan_m1013_mock.urdf` ships BSD-3-Clause. The newer descriptions
  use a commit shipping Apache-2.0. Both upstream licence files are retained.
- The KUKA experimental package declares BSD while its repository ships an Apache-2.0 licence.
  Preserve the package declaration and source notices as well as the repository licence; do not
  assume the licence of another KUKA repository applies.
- Kawasaki's root licence includes terms for components not copied here. Only the description
  package is used; the proprietary KRNX hardware implementation is not distributed.

The original package declarations remain authoritative for those packages. This directory preserves
their exact wording rather than inventing missing upstream terms.

The release bundle includes this directory and `NOTICE`. Vendor SDKs and controller software fetched
by tests are not redistributed in the bundle.
