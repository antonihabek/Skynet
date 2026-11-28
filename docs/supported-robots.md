# Supported robots

This is the model-by-model index for Skynet OS drivers. Stages describe test evidence, not a safety
tier awarded to an installed robot (§15, §35.3). No driver has earned the stable label on hardware.

| Stage | What was tested |
|---|---|
| **alpha** | A simulator written in this repository, or ROS 2 mock hardware |
| **beta** | Vendor software or an independent implementation of the protocol |
| **stable** | Physical hardware; no driver is at this stage yet |

<!-- generated:robots -->

**Arms and cobots**

| Robot | Stage | Driver | Tested against |
|---|---|---|---|
| Universal Robots UR3e, UR5e, UR10e, UR16e, UR20, UR30 | **beta** | `ur_rtde`, `ur_rtde-rs`, `ros2_control` | URSim, Universal Robots' own controller software |
| Franka Robotics arms (FCI) | **beta** | `franka`, `franka-rs` | an independent Franka server with MuJoCo physics |
| UFACTORY xArm 5, xArm 6, xArm 7, Lite 6, 850 | **beta** | `xarm` | UFACTORY's own controller firmware |
| Doosan M0609, M0617, M1013, M1509, A0509, A0912, E0509, H2017, H2515 | **beta** | `ros2_control` | Doosan's own plugin and controller emulator (DRCF) |
| KUKA KR 6 R900 sixx | **beta** | `ros2_control` | KUKA's own plugin and RSI simulator |
| AUBO i5 | **beta** | `ros2_control` | AUBO's own plugin and controller software (ARCS) |
| Dobot CR, CRA, CRV, Nova and Magician E6 | **beta** | `dobot` | Dobot's own client, with a controller written from its interface document |
| Rainbow Robotics RB series | **beta** | `rainbow` | Rainbow Robotics' own client, with a control box written from its documents |
| ABB, FANUC, Yaskawa Motoman, Stäubli and other robots with a ROS-Industrial server | **beta** | `ros_industrial` | a controller server built from ROS-Industrial's own message library |
| FAIRINO FR3 | **alpha** | `fairino` | a simulator written in this repository, driven by the maker's own client |
| ABB IRB 1200 and IRB 120, AUBO i5S, DENSO VS-060, Elite CS520H, FANUC LR Mate 200iD, Kawasaki RS007L, Kinova Gen3, Mitsubishi MELFA RV-4FR, Stäubli TX2-60L, Techman TM7S | **alpha** | `ros2_control` | ROS 2's mock hardware with the maker's robot description (ABB IRB 1200: a simulator written in this repository) |
| LeRobot arms: SO-100, SO-101, Koch, OpenMANIPULATOR-X | **alpha** | `lerobot` | LeRobot's own classes on simulated servo buses written in this repository |
| AgileX Piper | **alpha** | `piper` | a simulated arm written in this repository |

**Humanoids, legged robots and service robots**

| Robot | Stage | Driver | Tested against |
|---|---|---|---|
| Unitree Go2, B2, H1, G1, H1-2, H2, R1 | **beta** | `unitree` | Unitree's own MuJoCo simulator |
| Booster K1 | **beta** | `booster-k1` | a MuJoCo simulator of the K1 by a third party (NUbots) |
| AgiBot X1 | **beta** | `x1` | AgiBot's own deployment software and simulator |
| Pollen Robotics Reachy 2 | **beta** | `lerobot-reachy2` | Pollen's own software in its mock-hardware mode |
| Pollen Robotics Reachy Mini | **beta** | `reachy_mini` | Pollen's own daemon in its simulator |
| Booster T1 | **alpha** | `booster` | a simulated robot written in this repository, with the maker's own SDK |
| Fourier GR-1 | **alpha** | `fourier` | a simulated server written in this repository, with the maker's own client |
| Deep Robotics Jueying Lite3 | **alpha** | `lite3` | a simulated robot written in this repository, with the maker's own sender and receiver |
| Boston Dynamics Spot | **alpha** | `spot` | simulated services written in this repository, with the maker's own client |
| Pudu service robots (through the maker's cloud API) | **alpha** | `pudu` | a simulated cloud written in this repository |

**Hands and grippers**

| Robot | Stage | Driver | Tested against |
|---|---|---|---|
| SCHUNK EGU 60 and EGK 25 | **beta** | `schunk` | SCHUNK's own simulator and client |
| Robotiq 2F-85 and Hand-E | **beta** | `robotiq` | Robotiq's own SDK and simulated gripper |
| OnRobot RG2, RG6, 2FG7 and 2FG14 | **beta** | `onrobot` | OnRobot's own client library, with a simulated gripper written in this repository |
| LEAP Hand (Lite and Full) | **beta** | `leap` | ROBOTIS's own servo client, with a simulated hand written in this repository |
| Inspire Robots RH56 hands | **alpha** | `inspire` | a simulated hand written in this repository |

**Drones, rovers and mobile bases**

| Robot | Stage | Driver | Tested against |
|---|---|---|---|
| ArduPilot and PX4 multirotors, fixed wings, rovers, boats and submarines | **beta** | `mavlink` | ArduPilot's own flight software, built to run on a computer |
| ROS 2 mobile bases: TurtleBot 3 and iRobot Create 3 (in their makers' own simulations) and any base on ROS 2's diff-drive controller | **beta** | `ros2_base` | ROS 2's own diff-drive controller and the makers' simulations |
| DJI Ryze Tello and Tello EDU | **alpha** | `tello` | a simulated drone written in this repository |

**Motor drives and fieldbuses**

| Robot | Stage | Driver | Tested against |
|---|---|---|---|
| Any CiA 402 servo drive on CANopen (Python and Rust) | **beta** | `canopen`, `canopen-rs` | an independent CANopen implementation on a virtual CAN bus |
| Any CiA 402 servo drive on EtherCAT (Python and Rust) | **alpha** | `ethercat`, `ethercat-rs` | simulated slaves written in this repository |
| ODrive axes (CANSimple) and mjbots moteus controllers (CAN-FD) | **alpha** | `odrive`, `moteus` | simulated devices written in this repository on a virtual CAN bus |

<!-- /generated:robots -->

See [Drivers](../drivers/README.md) for the directory index and [detailed support evidence](robot-support.md)
for limitations. Every installation starts at Guest tier, where checks observe and record rather
than block commands. Use the [bench runbook](bench-runbook.md) before physical commissioning.

The tables are generated from [the driver manifest](../drivers/models.json) and
[robot records](../drivers/robots.json) by `node tools/robot-support.mjs`.
