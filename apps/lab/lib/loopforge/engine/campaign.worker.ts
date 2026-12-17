import { envelope, validEnvelope, type Envelope } from "../intro/protocol";
import { subscription, fetchReplayAs, readAs, type Frame, type Codec } from "./wire";
import { daysSchema, daysProfile, daysVersion, daysSave, decodeDays, decodeDaysRender,
  type DaysRender, type DaysState } from "./days-profile";

let render: DaysRender, seed: number;
let codec: Codec<DaysState>;
let seekBaseline: { tick: number; hash: string } | null = null;
type PlannedTruck = { day: number; shiftTick: number };
let truckPlan: PlannedTruck[] = [];
function isPlannedTruck(value: unknown): value is PlannedTruck {
  if (!value || typeof value !== "object") return false;
  const {day,shiftTick} = value as Partial<PlannedTruck>;
  return (day === 2 || day === 3) && typeof shiftTick === "number" &&
    Number.isSafeInteger(shiftTick) && shiftTick >= 0;
}
let planActive = false;

type Exports = {
  input: (n: number) => number;
  output: () => number;
  exchange: (op: number) => number;
  memory: WebAssembly.Memory;
};
let wasm: Exports,
  frame: Frame<DaysState> | null = null,
  seq = 0,
  head = 0,
  run = "",
  queue = Promise.resolve(),
  timer: ReturnType<typeof setTimeout> | undefined;
let replay = false,
  joined = false,
  paused = true,
  rate = 1,
  suspended = false,
  last = 0,
  saved = 0;
const encoder = new TextEncoder(),
  decoder = new TextDecoder("utf-8", { fatal: true });
function host(op: number, v: unknown) {
  const b = encoder.encode(JSON.stringify(v)),
    ptr = wasm.input(b.length);
  new Uint8Array(wasm.memory.buffer, ptr, b.length).set(b);
  const size = wasm.exchange(op);
  const result = JSON.parse(
    decoder.decode(new Uint8Array(wasm.memory.buffer, wasm.output(), size)),
  );
  if (result.error) throw Error(result.error);
  return result.value;
}
class Rejected extends Error {}
function schedule(task: () => Promise<void>) {
  queue = queue.then(task).catch((e) => {
    if (e instanceof Rejected) {
      postMessage({ type: "notice", message: e.message });
      return;
    }
    paused = true;
    clearTimeout(timer);
    postMessage({ type: "error", message: String(e.message || e) });
  });
}
function save() {
  postMessage({ type: "save", journal: host(5, null) });
  saved = performance.now();
}
let recovered = false;
function show(seeked = false) {
  if (frame) postMessage({ type: "view", frame, paused, rate, seeked, recovered, render });
  recovered = false;
}
async function wire(type: string, p: object) {
  await consume(host(1, envelope(type, ++seq, p)));
}
async function consume(records: Envelope[]) {
  for (const e of records) {
    if (!validEnvelope(e)) throw Error("Invalid kernel envelope");
    const p = e.payload;
    switch (e.msg_type) {
      case "KERNEL_HELLO":
        if (
          p.engine_name !== "loopforge_rust" ||
          p.schema_version !== codec.schema ||
          p.run_id !== run
        )
          throw Error("Incompatible kernel");
        {
          if (p.profile !== daysProfile || p.content !== daysVersion || p.preset !== daysVersion ||
              p.seed !== seed || p.tick_rate_hz !== 20 || p.time_origin_ms !== 0 ||
              p.world_id !== "33fa7da4-a7d6-4bf2-b140-f9bad22ca7f6" ||
              !/^[0-9a-f]{64}$/.test(String(p.build))) throw Error("Campaign anchors differ");
          render = decodeDaysRender(p.render_spec);
          const { render_spec: _render, ...anchors } = p;
          codec = { ...codec, anchors, render };
        }
        await wire("SUBSCRIBE", subscription);
        break;
      case "SUBSCRIBED":
        joined = true;
        replay = false;
        break;
      case "FULL_SNAPSHOT":
      case "FRAME_DIFF":
        if (!joined || replay) throw Error("Unexpected live state");
        try {
          const next = await readAs(frame, e, codec);
          if (e.msg_type === "FULL_SNAPSHOT" && seekBaseline) {
            if (next.tick !== seekBaseline.tick || next.hash !== seekBaseline.hash)
              throw Error("Live baseline differs from verified seek");
            seekBaseline = null;
          }
          frame = next;
        } catch (error) {
          if (e.msg_type === "FULL_SNAPSHOT") throw error;
          recovered = true;
          await wire("DESYNC_REPORT", {
            tick: frame?.tick ?? 0,
            issue: "EXTERNAL_HASH_MISMATCH",
          });
          return;
        }
        head = Math.max(head, frame.tick);
        if (e.msg_type === "FULL_SNAPSHOT")
          host(3, { tick: frame.tick, hash: frame.hash });
        break;
      case "REPLAY_READY":
      case "DESYNC_CONFIRMED":
        if (p.artifacts_manifest_url) {
          frame = await fetchReplayAs(p, (url) => host(4, url), codec);
          replay = true;
          joined = false;
        } else frame = null;
        break;
      case "COMMAND_ACCEPTED":
        break;
      case "COMMAND_REJECTED":
        throw new Rejected(String(p.reason));
      default:
        throw Error(String(p.message || e.msg_type));
    }
  }
}
async function input(kind: string, payload: object, id = crypto.randomUUID()) {
  await wire("INPUT_COMMAND", {
    client_cmd_id: id,
    tick_target: (frame?.tick ?? 0) + 1,
    cmd: { type: kind, payload },
  });
}
async function live() {
  if (replay) {
    if (frame) seekBaseline = {tick: frame.tick, hash: frame.hash};
    await wire("SUBSCRIBE", subscription);
  }
}
async function control(hint: string, extra = {}) {
  await live();
  await input("VIEW_CONTROL", { hint, ...extra });
}
async function runPlannedTrucks() {
  if (!planActive || !frame) return;
  const world = frame.state.world;
  while (truckPlan.length && (truckPlan[0].day < world.day ||
    (truckPlan[0].day === world.day && world.phase !== "morning" && truckPlan[0].shiftTick <= world.shift_tick))) {
    const planned = truckPlan.shift()!;
    const opportunity = world.phase === "working" && planned.day === world.day && planned.shiftTick === world.shift_tick
      ? world.opportunities.find(o => o.action === "dispatch") : undefined;
    if (!opportunity) {
      postMessage({type:"plan-notice",message:`Planned truck blocked on Day ${planned.day} at shift tick ${planned.shiftTick}.`});
      continue;
    }
    const id = crypto.randomUUID();
    const before = frame;
    const payload = {action:"dispatch",day:opportunity.day,room:opportunity.room,opportunity_id:opportunity.id,load:4};
    try {
      await input("WORLD_NUDGE",payload,id);
      postMessage({type:"planned-truck",before:{tick:before.tick,day:world.day,shiftTick:world.shift_tick}});
    } catch (error) {
      if (!(error instanceof Rejected)) throw error;
      postMessage({type:"plan-notice",message:`Planned truck blocked on Day ${planned.day} at shift tick ${planned.shiftTick}. ${error.message}`});
    }
  }
}
function clock() {
  clearTimeout(timer);
  if (paused || suspended || replay) return;
  timer = setTimeout(
    () =>
      schedule(async () => {
        const now = performance.now(),
          elapsed = Math.max(0, Math.floor(now - last));
        last = now;
        const before = frame?.tick;
        if (planActive && truckPlan.length) {
          let remaining = Math.min(elapsed, 250);
          await runPlannedTrucks();
          while (remaining > 0) {
            const budget = Math.min(remaining, 50/rate);
            await consume(host(2,budget));
            remaining -= budget;
            await runPlannedTrucks();
          }
        } else {
          await consume(host(2, elapsed));
        }
        if (frame?.state.world.phase === "complete") {
          await pause();
          save();
          show();
          return;
        }
        if (before !== frame?.tick) show();
        if (now - saved > 1500) save();
        clock();
      }),
    25,
  );
}
async function play() {
  await control("PLAY");
  paused = false;
  last = performance.now();
  clock();
}
async function pause() {
  await control("PAUSE");
  paused = true;
  clearTimeout(timer);
}
async function seek(seconds: number, bookmark?: {tick: number; hash: string}) {
  await pause();
  let target = bookmark?.tick ?? Math.max(0, frame!.tick + Math.round(seconds * 20));
  if (bookmark && (!Number.isSafeInteger(target) || target<0 || target>head)) throw Error("Bookmark outside this save");
  if (target > head) {
    await control("RATE", { rate_milli: 1000 });
    await control("PLAY");
    while (frame!.tick < target) {
      const prior = frame!.tick;
      await consume(host(2, Math.min(250, (target - prior) * 50)));
      if (frame!.tick === prior) break;
    }
    await control("PAUSE");
    await control("RATE", { rate_milli: rate * 1000 });
    target = frame!.tick;
  }
  await wire("REPLAY_BEGIN", {
    run_id: run,
    start_tick: 0,
    end_tick: head + 1,
    delivery: "ARTIFACTS",
  });
  await wire("REPLAY_SEEK", { tick: target, policy: "SNAPSHOT_THEN_DIFFS" });
  if (bookmark && frame?.hash !== bookmark.hash) throw Error("Bookmark hash differs");
  save();
  show(true);
}
self.onmessage = ({ data: m }) =>
  schedule(async () => {
    switch (m.type) {
      case "boot": {
        if (m.save && !daysSave(m.save)) throw Error("This save belongs to an earlier campaign.");
        const res = await fetch("/loopforge-engine/kernel.wasm");
        if (!res.ok) throw Error("Rust kernel unavailable");
        wasm = (await WebAssembly.instantiate(await res.arrayBuffer(), {}))
          .instance.exports as unknown as Exports;
        run = m.run;
        seed = m.save?.seed ?? 1;
        const pins = {run,profile:daysProfile,schema_version:daysSchema,preset:daysVersion,content:daysVersion,seed};
        const result = host(6, {...pins,save:m.save ?? null});
        if (Object.entries(pins).some(([key, value]) => result?.[key] !== value))
          throw Error("Campaign boot pins differ");
        codec = {schema:daysSchema,decode:(state) => decodeDays(state,seed)};
        head = m.save?.head ?? 0;
        await wire("VIEWER_HELLO", {
          viewer_name: "loopforge-game",
          viewer_version: "1.0.0",
          supported_schema_versions: [codec.schema],
          supports: {
            diff_stream: true,
            full_snapshot: true,
            replay_seek: true,
          },
        });
        show();
        save();
        break;
      }
      case "intent": {
        if (replay) await live();
        const before = frame;
        const branching = !!before && before.tick < head;
        try {
          await input("WORLD_NUDGE", m.intent, m.id);
        } catch (e) {
          if (!(e instanceof Rejected)) throw e;
          postMessage({ type: "receipt", id: m.id, rejection: e.message });
          break;
        }
        head = frame!.tick;
        planActive ||= branching;
        show();
        postMessage({ type: "receipt", id: m.id, before: before ? {
          tick:before.tick, hash:before.hash, shiftTick:before.state.world.shift_tick,
        } : undefined });
        save();
        break;
      }
      case "play":
        await play();
        show();
        break;
      case "pause":
        await pause();
        show();
        save();
        break;
      case "rate":
        await control("RATE", { rate_milli: m.rate * 1000 });
        rate = m.rate;
        show();
        break;
      case "seek":
        planActive = false;
        truckPlan = Array.isArray(m.truckPlan)
          ? (m.truckPlan as unknown[]).filter(isPlannedTruck).sort((a,b) => a.day-b.day || a.shiftTick-b.shiftTick)
          : [];
        await seek(m.seconds, m.bookmark);
        break;
      case "visibility":
        suspended = m.hidden;
        last = performance.now();
        clock();
        if (suspended) save();
        break;
    }
  });
