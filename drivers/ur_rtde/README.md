# skynet-ur — a Universal Robots arm over RTDE

Connect Universal Robots arms through RTDE, dashboard and secondary interfaces. Integration checks use URSim, the vendor controller software.

**Test stage:** `ur_rtde`: **beta**. These stages describe software tests; physical hardware validation is still required.

## Build and test

Prerequisites: Python 3, a C compiler and make for the Python host. Run these examples from `drivers/ur_rtde` unless a command states another directory.

```bash
make selftest                          # the wire format. Needs nothing
make check-ursim-docker                # URSim at the pin in ursim.mk, as a UR5, everything against it, URSim removed
make check-ursim-models                # the same for every model the driver names — what the nightly runs

# or against a URSim you started yourself:
SKYNET_UR_HOST=127.0.0.1 make check
```

For a full Skynet installation, begin with the [developer guide](../../docs/developer-guide.md).
Read the configuration and stop behavior below before connecting equipment.

## Limits and commissioning

Software and simulator results do not establish physical stopping performance, wiring, calibration or
real-time behavior. Guest tier observes and records; it does not block unsafe commands. Follow the
[bench runbook](../../docs/bench-runbook.md) before commissioning hardware (§15, §35.3).
For setup problems, use the [troubleshooting guide](../../docs/troubleshooting.md).

## Protocol, configuration and test evidence

The notes below describe implementation details, test coverage and known limitations. Historical
finding numbers refer to the [development record](../../DRY-COVERAGE-PLAN.md).

### Three interfaces, because one is not enough

| Port | What only it can do |
|---|---|
| 30004 RTDE | the body at 125 Hz, and the setpoint registers |
| 29999 dashboard | power on, release the brakes, read the safety status |
| 30002 secondary | upload the URScript program that reads the registers |

A UR owns its servo loop. The only way in at rate is `servoj`, which is a URScript statement, so
something has to be *running on the controller*. [`control.py`](skynet_ur/control.py) is that loop:
it reads six float registers and an integer gate every pass and calls `servoj`, and the driver
writes the registers over RTDE. The alternative — one `servoj` statement per cycle over the
secondary interface — works and **replaces the running program fifty times a second**, which is not
what a production integration does.

The gate is what makes §24's **hold** expressible. A loop that simply stopped writing would leave
`servoj` tracking its last setpoint; `cmd == 0` makes the program call `sync()` instead, which
yields a control cycle and commands nothing.

### Two things the measurement taught

**`TEXT_MESSAGE` arrives unsolicited, interleaved with replies.** The first thing a fresh URSim says
is *"Safety Setup has not been confirmed yet"*, and it says it in the middle of the handshake. A
client that takes the next packet as its reply is then off by one for the rest of the session — it
reads the version reply as the outputs reply, and every one of them parses. The first probe against
URSim did exactly that, and the symptom was a recipe id of zero and a types list of spaces.

**The output stream is a firehose, and a client that does not drain it reads the past.** Packets
arrive at 125 Hz whether or not anybody reads them, and a socket buffer holds seconds of them. The
second probe commanded a motion, sampled every fortieth cycle, and concluded the robot had not
moved. It had; the packets being read were a second old. `Rtde.newest()` drains to the last complete
packet, which is §47.6's latest-wins rule arriving from a different direction: for a control loop,
an old sample is not data.

There is a third, found by the suite rather than the probes: **`IN_USE` does not only mean "no such
variable"**. RTDE's general-purpose registers are allocated to one session at a time, so a second
client — or the same one reconnecting before the controller has released them — is told `IN_USE`
about a recipe that worked moments earlier. The refusal used to name the wrong cause; it names both
now, commonest first.

### What it refuses

* **A configuration with no `host`.** There is no default: a driver that guessed `192.168.1.100`
  would eventually connect to somebody else's robot.
* **A robot that is not in `NORMAL` safety.** `unlock protective stop` exists on the dashboard and
  this driver does not send it. A protective stop is the machine saying a person or a collision
  happened, and a driver that cleared it on the way up would erase the one signal that says so.
* **A recipe the controller answered `IN_USE` for**, per above.
* **Any mode but position.** Velocity is `speedj` and torque is not reachable from URScript at all;
  wiring either against a controller nobody has run them on is the shape F15 refused.

### What it does not claim

**Joint torque.** RTDE publishes `actual_current` in amps, and turning that into newton-metres needs
a torque constant and a gear ratio the controller does not publish. §5.2 forbids inventing one, so
`effort_nm` is `NaN` on every cycle — §24's value for a quantity the driver does not measure.

**A safety envelope.** Per-model, from the tech sheets: with a declared model the envelope
carries that model's axis velocity and torque ratings with the citation (§5.3 `basis: declared`)
and an 80 ms watchdog; with no model declared the envelope is null and the guards that need one
report unavailable — a rating without a model is still a rumour.

**A rated stop.** `emergency_stop()` clears the gate, tells the dashboard to stop the program, and
latches a flag that refuses every later command. A rated stop is the emergency circuit, and no frame
on any of these three sockets reaches it — the descriptor declares no `estop` rather than `true`, and
§15's `safety.estop.independent` is a bench test this body cannot pass.

**Servo timing.** The plan's table puts that in the *not dry-verifiable* column and it stays there.
URSim is the controller's software on a developer's machine, not a controller: what it proves is the
protocol and the program, not that a setpoint reaches a joint inside 8 ms.

### No fake

There is no simulated UR in this package, deliberately. A UR driver with a built-in simulator is a
driver that comes up when the arm is unplugged, and the first thing anybody would learn from it is
that the robot is fine.

### What it makes of the maker's codes

RTDE's `safety_status` is read every cycle and is one of four things for the arm. **Normal** is no flag. **Reduced** is DEGRADED alone: the program
runs on, and commands are taken. **A protective stop, a recovery, a safeguard stop, a violation or a fault** is FAULT and DEGRADED, and `write_command` answers
`SKR_EPERM`: a servo target is a register write, which succeeds whatever the arm is doing, and `SKR_OK` for one the stopped arm ignores would be success the robot
did not have. **The two emergency stops** are ESTOP and DEGRADED, and refused too. **A value this driver has never heard of** — the maker's controller names
twenty-three safety modes and the table numbers nine — is read as the stop chain not known to be closed. The fault word is the controller's own code, verbatim.
The integers are the RTDE guide's, read, and not measured against URSim, which cannot be put in any state but normal without its GUI.

The table is `drivers/fault-vocabulary.json` and `make faultvocab` holds this driver to it (`tools/fault-vocab/`,
`DRY-COVERAGE-PLAN.md` item 12.C.6). It says what the driver *does* with a code — never what the code means on the robot in front of you.

### When the link is worse than a cable

```bash
make chaos        # the three sockets through relays that delay, stall, blackhole and reset them, in a network namespace
```

`sim/controller.py` is a controller written here — the dashboard, the secondary interface and RTDE at 125 Hz, with an arm that moves toward the registers it is written — and **it agrees with whoever wrote it** (F15):
it is not evidence about URControl, which `make check-ursim-docker` is the half of. What it makes possible is a relay between the driver and the controller, which needs the driver to be told where the relay is:
`{"ports": {"dashboard": 29999, "script": 30002, "rtde": 30004}}`, each key optional and each default the vendor's own (for a controller behind a port forward or a container's published ports, too).

`DRY-COVERAGE-PLAN.md` item 12.C.4's first run against this driver found three defects, each fixed test first. `emergency_stop` asked the dashboard for `stop` in the caller and returned after **5,005 ms** against a
blackholed link (50 ms wanted): the stop's dashboard request now runs from a thread of its own (three tries of half a second), with the latch set and the hold on the wire before the call returns, and `release_stop`
and `close` wait for it, so a `play` never overtakes a `stop`. `read_state` raised `RtdeError` out of the driver when the controller closed the stream: it is `EIO`, named, and the session cannot be read again until the driver
is opened again (nothing here reconnects, because a new session would start the control program afresh). And the same refusal was printed on every period, 98 identical lines in one run: a failure that goes on is said
once per run of the same cause. Two bounds the contract could not reach came with them, because they are the same defect: a setpoint's send gives up after 20 ms once a controller that has stopped reading has filled the
socket's buffer, and a send that did not finish makes the session refuse the next one by name (a packet only partly sent leaves the stream out of step), and `close` does not wait the session's five seconds for the
controller to answer the pause of the exchange it is leaving.

A stalled RTDE stream is reported the way §24 says a stalled producer is: the sequence of the last sample is held. The contract's runner accepts that as the report (a subject whose `read()` gives its sequence as a
fourth value), and counts a read that holds its sequence as not claiming to be fresh.

## Development background

`DRY-COVERAGE-PLAN.md`'s Phase 2 table gives this driver its substrate as *"URSim (UR's own
controller, containerised) … Almost everything, against real vendor software"*, and that is what it
was built against. **Every byte this driver sends was measured against URSim**, not transcribed from
memory of a document — which is the difference between this and the thing F15 was right to refuse: a
hand-written protocol tested against a fake written from the same memory proves that two copies of
one misunderstanding agree.
