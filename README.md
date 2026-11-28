# Skynet OS

**One installer, command-line tool and safety interface for robots from different makers.**

Skynet OS runs robot software in a sandbox, checks motion commands with a Safety Kernel, and records
what happened in a black box. A driver connects it to each robot's hardware.

> **Pre-release, version 0.1.** Drivers are alpha or beta; none has been validated on physical hardware
> to earn the stable label. **Every installation starts at Guest tier: it observes and records, but
> does not block unsafe commands.** The virtual robot below stays at Guest tier. Use simulation first;
> physical commissioning is a separate bench procedure.

[![ci](https://github.com/antonihabek/Skynet/actions/workflows/ci.yml/badge.svg)](https://github.com/antonihabek/Skynet/actions/workflows/ci.yml)
[![package](https://github.com/antonihabek/Skynet/actions/workflows/package.yml/badge.svg)](https://github.com/antonihabek/Skynet/actions/workflows/package.yml)
[![licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue.svg)](LICENSE)

[Install](#install) · [Use it](#use-it) · [Supported robots](#supported-robots) · [Safety](#how-it-keeps-a-robot-safe) · [Contribute](CONTRIBUTING.md)

## What is Skynet OS?

Robot makers use different controllers, interfaces and software packages. Skynet OS supplies a common
way to install and update software, inspect a robot, record its commands and state, and apply motion
checks where the robot gives it control.

It is for robot builders, integrators and researchers who want those facilities across several robot
families. Supporting another robot means writing a **driver** that reads its sensors and sends commands
through the fixed driver interface, called the **RHAL**.

The shared interface does not make every program work on every robot. Drivers, body descriptions and
the robot's own controller still determine what can run. Adapting a motion to a different body does
not establish that the original task succeeds.

**Skynet Hub**, a separate project, shares and signs robot software. You do not need it to build this
repository or try a virtual robot.

## Install

### Build and run a virtual robot

This runs the real Skynet OS services and Safety Kernel against a simulated arm. Nothing physical
moves. You need:

- Linux with **systemd running as PID 1**. Windows users can use
  [WSL2 with systemd enabled](https://learn.microsoft.com/windows/wsl/systemd); macOS users need a Linux
  virtual machine for the services.
- [Rust](https://rustup.rs) **1.82 or newer**, a C compiler, `make` and Git.

```bash
git clone https://github.com/antonihabek/Skynet.git
cd Skynet
sudo ./packaging/virtual-robot.sh up
```

The script builds as your normal user, installs and starts the services as root, then checks the
running installation. Its final output includes:

```text
  The tier this evidence supports
  ✓ guest — §35.3's cap, because the body declares simulator: true

  This machine is now a robot
```

If a check fails, follow its diagnostic or use the [troubleshooting guide](docs/troubleshooting.md).
To test the Rust code without installing services, run `cargo test --workspace`. The Rust workspace
has no third-party crates.

### Prebuilt downloads

The first binary release is being prepared. **Use the source instructions above until an archive is
listed on the [Releases page](https://github.com/antonihabek/Skynet/releases).** The release workflow
builds and tests bundles on both x86-64 and aarch64 Linux before publishing them.
[Packaging documentation](packaging/README.md) explains downloading, verification and installation.

### Remove the virtual robot

```bash
sudo ./packaging/virtual-robot.sh down
```

This removes the services and keeps `/data`, including black box recordings.

## Use it

The installer prints an admin token once; store it securely. `status` and `estop` need no API token.
Most other commands require `--token` or the `SKYNET_TOKEN` environment variable.

```bash
sudo skynet status
sudo skynet estop
sudo skynet state --token '<admin-token>'
```

| Command | Purpose |
|---|---|
| `skynet status` | Identify the robot and inspect its running services |
| `skynet state` | Read the operating state and its reason |
| `skynet estop` | Request an emergency stop |
| `skynet skills` | List the tasks the robot can be asked to do |
| `skynet skill run <name>` | Start a task |
| `skynet rollback` | Restore the previous software version |
| `skynet blackbox` | Inspect the flight recorder |
| `skynet doctor --out bundle.json` | Collect diagnostics; inspect the bundle before sharing |
| `skynet --help` | See all commands and arguments |

### Put it on a physical robot

Read the driver's README and [bench runbook](docs/bench-runbook.md) before connecting hardware.
From your own PC, the setup wizard installs over SSH:

```bash
skynet setup robot.local --robot unitree --driver-address 192.168.123.0/24,multicast
```

Choose the driver and controller address for your own robot. The wizard displays the driver's stage
and installation steps. Network access is configured by the operator; a service has no network until
its transport is explicitly allowed. Step 8 of the [developer guide](docs/developer-guide.md) explains
the procedure. Installing a driver does not award a robot a higher safety tier.

## Supported robots

Drivers cover arms and cobots, humanoids and legged robots, hands and grippers, drones, mobile bases
and motor drives. Examples include Universal Robots, Franka, xArm, Unitree, LeRobot, ROS 2 controllers,
CANopen and EtherCAT. Coverage and test evidence differ by driver and model.

**[Find your robot in the supported-robot table](docs/supported-robots.md)**, then read
[the detailed evidence](docs/robot-support.md) and the driver's README under [Drivers](drivers/README.md).

| Stage | Evidence |
|---|---|
| **alpha** | A simulator written here or ROS 2 mock hardware |
| **beta** | Vendor software or an independent protocol implementation; nightly workflows rerun the checks |
| **stable** | Physical hardware validation; no driver has this label yet |

The [manifest](drivers/models.json) supplies these stages. A stage describes driver testing; it is
separate from a robot's Guest, Host or Certified tier.

If your robot is missing, open a [robot support issue](https://github.com/antonihabek/Skynet/issues/new/choose)
or follow the [driver tutorial](docs/developer-guide.md). `skynet descriptor from-urdf` imports body
descriptions; simulating a description does not validate a hardware driver.

## How it keeps a robot safe

Robot software proposes commands. The Safety Kernel evaluates them through eight guards, including
freshness, joint limits, workspace and self-collision checks, and speed limits near a person. Guards
that lack required evidence report that limitation.

At Host and Certified tiers, only the Safety Kernel may send commands through the driver. Guest tier
computes and records verdicts while the robot's existing controller retains control (§7, §33.1).

```text
Robot software → proposed command → Safety Kernel → driver → robot
                                    │
                                    └─ verdict and state → black box
```

### Three levels: Guest, Host and Certified

| | Guest | Host | Certified |
|---|---|---|---|
| Motion checks | Observes and records | Enforces | Enforces with independent hardware backup |
| Controls the motors | No | Yes | Yes |
| Independent stop if the main computer fails | No | No | Requires a separate safety chip |
| Current evidence here | Simulation and software tests | Requires physical commissioning | Required safety hardware is not built yet |

Host integration is a porting and commissioning project. Some controllers expose only task-level
commands and remain Guest. At Host tier Skynet OS takes over the motor command path; an existing
`ros2_control` integration must be planned around that ownership (§59.2).

```text
SAFETY_CLAIM_RULE:
  Skynet OS supplies evidence for a safety case. It does not certify a machine. Conformity
  assessment against ISO 10218, ISO 13482 or any other standard is performed by a notified
  body against a specific robot in a specific application.
```

## What is built

The repository includes the Safety Kernel, control loop, supervisor and CLI; signed package
installation and rollback; a sandbox; black box recording and replay; driver scaffolding; and ONNX
policy execution tested from a simulated camera through to a joint command.

Other language implementations have complete and partial contract coverage reported in
[Editions](editions/README.md). Outstanding hardware work includes real camera capture, stop-circuit
power-on tests, physical update tests, per-robot bench commissioning, and the separate safety chip.
See [current status](docs/status.md) and the specification's Part VII for the limits of the evidence.

## Find your way around

| Path | Contents |
|---|---|
| [Developer guide](docs/developer-guide.md) | Build, write a driver, describe a body and run the services |
| [Specification](docs/skynet-os-architecture.md) | Authoritative design; `§` references point here |
| [Crates](crates/README.md) | Rust implementation |
| [Drivers](drivers/README.md) and [bindings](bindings/README.md) | Robot integrations and the driver interface |
| [Packaging](packaging/README.md) | Installation, services and release bundles |
| [Corpus](corpus/README.md) and [editions](editions/README.md) | Conformance cases and language implementations |
| [Fleet](fleet/README.md) | Simulation across public robot descriptions |
| [Tools](tools/README.md) | Generation and validation commands |

## Get help or get involved

- [Report a bug or request robot support](https://github.com/antonihabek/Skynet/issues/new/choose).
- [Ask a question or propose an idea](https://github.com/antonihabek/Skynet/discussions).
- Read [CONTRIBUTING.md](CONTRIBUTING.md) before making a change. Drivers are particularly useful
  contributions.
- Report security and safety problems privately using [SECURITY.md](SECURITY.md).

Participants follow the [code of conduct](CODE_OF_CONDUCT.md).

## Licence

Skynet OS is [Apache-2.0](LICENSE). Third-party material retains its own licences and copyright
notices, listed in [NOTICE](NOTICE) and [LICENSES](LICENSES/README.md). The Skynet name and certification
programme are not covered by the licence.

Robot and company names are trademarks of their owners. This independent project is not affiliated
with or endorsed by those companies.
