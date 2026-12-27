// Drive the native executable and the checked-in WebAssembly through the same
// protocol. A third implementation (the actual viewer) rebuilds each state.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { createInterface } = require("node:readline");
require("../scripts/shifts/typescript.cjs");
const {
  read,
  fetchReplay,
  schema,
  subscription,
  sha,
} = require("../lib/loopforge/engine/wire.ts");
const { canonical, envelope } = require("../lib/loopforge/intro/protocol.ts");
const { campaignScene, floorView } = require("../lib/loopforge/engine/floor-view.ts");
const { campaignMusic, visibleFloorSpeech } = require("../lib/loopforge/engine/music-score.ts");
const { WelcomeVoice } = require("../lib/loopforge/engine/welcome-voice.ts");
const journals = require("./tests/fixtures/missing-id-journals-v1.json");
const run = "3e6acbfd-b4e1-4cef-acf3-6a04680d9e44";
async function main() {
  const root = __dirname,
    target = process.env.CARGO_TARGET_DIR || path.join(root, "target");
  const native = spawn(path.join(target, "release", "loopforge"), [], {
    stdio: ["pipe", "pipe", "inherit"],
  });
  const lines = createInterface({ input: native.stdout })[
    Symbol.asyncIterator
  ]();
  const bytes = fs.readFileSync(
    path.join(root, "../public/loopforge-engine/kernel.wasm"),
  );
  const { instance } = await WebAssembly.instantiate(bytes, {}),
    wasm = instance.exports;
  function browser(op, value) {
    const src = Buffer.from(JSON.stringify(value));
    const ptr = wasm.input(src.length);
    new Uint8Array(wasm.memory.buffer, ptr, src.length).set(src);
    const len = wasm.exchange(op);
    return JSON.parse(
      Buffer.from(wasm.memory.buffer, wasm.output(), len).toString("utf8"),
    );
  }
  let seq = 0,
    frame = null,
    frames = 0;
  const trace = {};
  async function exchange(op, value) {
    native.stdin.write(JSON.stringify({ op, value }) + "\n");
    const a = browser(op, value);
    const { value: line, done } = await lines.next();
    assert.ok(!done, "Native host exited");
    assert.deepEqual(JSON.parse(line), a);
    return a;
  }
  async function both(op, value) {
    const result = await exchange(op, value);
    assert.equal(result.error, undefined);
    return result.value;
  }
  async function apply(result) {
    for (const e of result) {
      if (e.msg_type === "FRAME_DIFF" || e.msg_type === "FULL_SNAPSHOT") {
        frame = await read(frame, e);
        frames++;
        if (e.msg_type === "FULL_SNAPSHOT")
          await both(3, { tick: frame.tick, hash: frame.hash });
      }
    }
    return result;
  }
  const wire = async (k, p) => apply(await both(1, envelope(k, ++seq, p)));
  async function input(type, p) {
    const r = await wire("INPUT_COMMAND", {
      client_cmd_id: "case-" + seq,
      tick_target: frame.tick + 1,
      cmd: { type, payload: p },
    });
    assert.equal(r[0].msg_type, "COMMAND_ACCEPTED", JSON.stringify(r[0]));
  }
  const command = (p) => input("WORLD_NUDGE", p);
  const mark = (name) => {
    trace[name] = { tick: frame.tick, hash: frame.hash };
  };
  async function boot(save) {
    await both(0, { run: save.run_id, save });
    await wire("VIEWER_HELLO", {
      viewer_name: "parity",
      viewer_version: "1",
      supported_schema_versions: [schema],
      supports: { diff_stream: true, full_snapshot: true, replay_seek: true },
    });
    const records = await wire("SUBSCRIBE", subscription);
    assert.ok(records.some(e => e.msg_type === "FULL_SNAPSHOT"));
    assert.equal(frame.tick, save.cursor);
  }

  async function missingId() {
    const active = {
      ...journals.open,
      cursor: 1923,
      head: 1923,
      step_hash: "698c3c1ee4d8a8be6fd3585a1bf573f95e1edd64663f9837ab1857a4bd1e4646",
    };
    await boot(active);
    const before = frame;
    assert.equal(before.hash, active.step_hash);
    assert.equal(before.state.world.floor.status, "none");
    assert.equal(visibleFloorSpeech(before.state, "security").length, 1);
    assert.equal(campaignMusic(before, "security").speech, true);
    await input("VIEW_CONTROL", { hint: "PLAY" });
    const [diff] = await apply(await both(2, 50));
    assert.equal(diff.msg_type, "FRAME_DIFF");
    assert.equal(frame.tick, journals.open.cursor);
    const opened = frame;
    const archive = opened.state.events;
    assert.deepEqual(archive.map(e => [e.event_id, e.speaker, e.text]), [
      ["speech-74", "LIMEN", "I recognize the leg. Have you got the card?"],
      ["speech-75", "bob", "No, sir."],
      ["speech-76", "LIMEN", "No ID. Hold both desks."],
    ]);
    assert.deepEqual(archive[2], before.state.events[0]);
    const ids = new Set(archive.map(e => e.event_id));
    const baseSnapshots = process.env.LOOPFORGE_BASE_SNAPSHOTS &&
      JSON.parse(fs.readFileSync(process.env.LOOPFORGE_BASE_SNAPSHOTS));
    let voicePlays = 0;
    const voice = new WelcomeVoice({
      pause() {},
      play() { voicePlays++; return Promise.resolve(); },
    });
    voice.update(before, "security", true);
    voice.update(opened, "security", true);
    for (const [name, old] of Object.entries(journals)) {
      await boot(old);
      const restored = frame;
      const { state } = restored;
      const { clock_tick: tick, floor } = state.world;
      const status = name === "rewoundOpen" ? "open" : name;
      assert.equal(floor.status, status);
      assert.equal(state.agents.find(a => a.agent_id === "bob").action === "detained", status === "detention");
      assert.deepEqual(state.events.filter(e => e.until <= tick), archive);
      const oldProjection = { ...state, events: state.events.filter(e => !ids.has(e.event_id)) };
      assert.equal(await sha(canonical(oldProjection)), old.step_hash);
      if (baseSnapshots) assert.deepEqual(oldProjection, baseSnapshots[name].state);
      for (const events of [campaignScene(state).events, floorView(state).dialogue, visibleFloorSpeech(state, "security")]) {
        assert.ok(events.every(e => !ids.has(e.event_id)));
      }
      assert.equal(campaignMusic(restored, "security").speech,
        campaignMusic({ ...restored, state: oldProjection }, "security").speech);

      const current = await both(5, null);
      assert.deepEqual(current, { ...old, version: 2, step_hash: restored.hash });
      assert.notEqual(current.step_hash, old.step_hash);
      for (const [record, error] of [
        [{ ...old, step_hash: "a".repeat(64) }, "Saved run hash differs"],
        [{ ...current, step_hash: "a".repeat(64) }, "Saved run hash differs"],
        [{ ...old, step_hash: current.step_hash }, "Saved run hash differs"],
        [{ ...current, step_hash: old.step_hash }, "Saved run hash differs"],
        [{ ...current, version: 3 }, "The ordinary profile requires an ordinary save"],
        [{ ...old, run_id: run }, "Run ID differs"],
      ]) {
        assert.deepEqual(await exchange(0, { run: old.run_id, save: record }), { error });
      }
      await boot(current);
      assert.deepEqual(frame, restored);
      voice.reset(true);
      voice.update(frame, "security", true);
      voice.update(frame, "conveyor", true);
      voice.update(frame, "security", true);
      assert.deepEqual(await both(5, null), current);
      console.log("Missing ID", name, old.cursor, old.head, old.step_hash, current.step_hash, floor.status,
        state.agents.find(a => a.agent_id === "bob").action, archive.map(e => e.event_id).join(","));
    }

    await wire("REPLAY_BEGIN", {
      run_id: journals.open.run_id,
      start_tick: 0,
      end_tick: journals.rewoundOpen.head + 1,
      delivery: "ARTIFACTS",
    });
    for (const expected of [before, opened]) {
      const [seek] = await wire("REPLAY_SEEK", {
        tick: expected.tick,
        policy: "SNAPSHOT_THEN_DIFFS",
      });
      const replay = await fetchReplay(seek.payload, url => browser(4, url).value);
      assert.deepEqual(replay, expected);
      voice.reset();
      voice.update(replay, "security", true);
      const saved = await both(5, null);
      assert.equal(saved.cursor, expected.tick);
      assert.equal(saved.head, journals.rewoundOpen.head);
      assert.equal(saved.step_hash, expected.hash);
    }
    assert.equal(voicePlays, 0);
  }

  try {
    await both(0, { run });
    await wire("VIEWER_HELLO", {
      viewer_name: "parity",
      viewer_version: "1",
      supported_schema_versions: [schema],
      supports: { diff_stream: true, full_snapshot: true, replay_seek: true },
    });
    await wire("SUBSCRIBE", subscription);
    mark("join");
    await input("VIEW_CONTROL", { hint: "PLAY" });
    await apply(await both(2, 250));
    mark("first_steps");
    await command({ action: "skip" });
    mark("console");
    assert.equal(frame.state.world.day_one_count, 3);
    await command({ action: "answer" });
    await command({ action: "topic", target: "1" });
    await command({ action: "acknowledge" });
    mark("appointment");
    await command({
      action: "appoint",
      target: "LIMEN",
      room: "security",
      incident: "morning",
    });
    for (let i = 0; i < 30; i++) await apply(await both(2, 250));
    mark("walking");
    const last = frame.hash,
      tick = frame.tick;
    const pointer = (
      await wire("REPLAY_BEGIN", {
        run_id: run,
        start_tick: 0,
        end_tick: tick + 1,
        delivery: "ARTIFACTS",
      })
    )[0].payload;
    const replay = await fetchReplay(pointer, (url) => browser(4, url).value);
    assert.equal(replay.hash, last);
    const checkpoint = (
      await wire("REPLAY_SEEK", {
        tick: trace.console.tick,
        policy: "SNAPSHOT_THEN_DIFFS",
      })
    )[0].payload;
    assert.equal(
      (await fetchReplay(checkpoint, (url) => browser(4, url).value)).hash,
      trace.console.hash,
    );
    await assert.rejects(
      fetchReplay(checkpoint, (url) => browser(4, url).value + "!"),
    );
    const journal = await both(5, null);
    await both(0, { run, save: journal });
    await wire("VIEWER_HELLO", {
      viewer_name: "parity",
      viewer_version: "1",
      supported_schema_versions: [schema],
      supports: { diff_stream: true, full_snapshot: true },
    });
    await wire("SUBSCRIBE", subscription);
    assert.equal(frame.hash, trace.console.hash);
    mark("restored");
    const golden = path.join(root, "content/campaign-golden.json");
    if (process.argv.includes("--write-golden"))
      fs.writeFileSync(golden, JSON.stringify(trace, null, 2) + "\n");
    else assert.deepEqual(trace, JSON.parse(fs.readFileSync(golden)));
    await missingId();
    console.log(
      frames +
        " verified frames; native/Wasm agreement, independent viewer hashes, artifact seek, corrupt artifact rejection and journal restore.",
    );
  } finally {
    native.stdin.end();
    native.kill();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
