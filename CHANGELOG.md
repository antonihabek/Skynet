# Changelog

Changes are grouped by release. Dates are added when a release is published; version 0.1.0 has not
yet been released. Detailed development history is in the [engineering archive](docs/history/development-log.md).

## [Unreleased]

### Changed

- Shortened the main README and added a separate generated supported-robot table.
- Added practical introductions, build commands and commissioning limits to driver guides.
- Made source installation the starting path while binary releases are being prepared.
- Included upstream licence notices and attribution metadata in the repository and release bundle.
- Fixed the Windows-to-WSL contributor check runner and preserved locked tool dependencies in CI.

## [0.1.0] — unreleased

### Added

- A Safety Kernel with eight guards and a control loop that evaluates proposed robot commands.
- A supervisor and CLI for inspection, signed package installation, updates and rollback.
- Sandboxed robot software, black box recording, sealing and replay.
- A stable driver interface, driver scaffolding and integrations for several robot families.
- A virtual-robot installer and Linux system services.
- Shared conformance cases and complete or partial contract implementations in other languages.
- Simulation sweeps across public robot descriptions and fault-injection test tooling.

### Known limitations

- No driver has earned the stable stage through physical hardware validation.
- Guest installations observe and record; they do not block unsafe commands.
- Physical stop-circuit validation, camera capture, hardware update testing and commissioning remain.
- The independent safety chip required for the highest tier is not implemented.

See [current status](docs/status.md), [supported robots](docs/supported-robots.md) and the
[bench runbook](docs/bench-runbook.md) for the evidence and remaining hardware work.
