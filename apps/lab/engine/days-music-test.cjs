// Compact Days 1-3 music contract against the commissioned kernel. Public
// frames only; the player sees the same views the browser derives from them.
const assert = require("node:assert/strict");
const { test } = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
require("../scripts/shifts/typescript.cjs");
const { compactMusic, menuMusic, transitionCue, manifest } = require("../lib/loopforge/engine/music-score.ts");
const { CampaignMusicPlayer } = require("../lib/loopforge/engine/music-player.ts");

const schema = "loopforge_days_1_3_1";
const run = "9c54a160-f7a0-4213-90ae-3cb2e11b3101";
const pins = {run, profile:"days-1-3", schema_version:schema, preset:"days-1-3/v1", content:"days-1-3/v1", seed:1};
const subscription = {stream:"LIVE", channels:["WORLD","AGENTS","ITEMS","EVENTS"], diff_policy:"DIFF_ONLY",
  snapshot_policy:"ON_JOIN", compression:"NONE"};

async function kernel() {
  const file = path.join(__dirname, "../public/loopforge-engine/kernel.wasm");
  const {instance:{exports:e}} = await WebAssembly.instantiate(fs.readFileSync(file), {});
  return (op, value) => {
    const input = Buffer.from(JSON.stringify(value));
    const ptr = e.input(input.length);
    new Uint8Array(e.memory.buffer, ptr, input.length).set(input);
    const len = e.exchange(op);
    return JSON.parse(Buffer.from(e.memory.buffer, e.output(), len).toString());
  };
}

class Session {
  constructor(host) { this.host = host; this.seq = 0; this.tick = 0; this.state = null; this.stepHash = null; }
  request(op, value) {
    const reply = this.host(op, value);
    assert.equal(reply.error, undefined, reply.error);
    return reply.value;
  }
  wire(msg_type, payload) {
    return this.request(1, {kvp_version:"0.1", msg_type, msg_id:"music-" + (++this.seq), sent_at_ms:0, payload});
  }
  frame(event) {
    const p = event.payload;
    if (event.msg_type === "FULL_SNAPSHOT") { this.state = p.state; this.tick = p.tick; }
    else {
      assert.equal(event.msg_type, "FRAME_DIFF");
      assert.equal(p.from_tick, this.tick);
      for (const change of p.ops) {
        const owner = change.path.slice(0, -1).reduce((obj, k) => obj[k], this.state);
        const key = change.path.at(-1);
        if (change.op === "SET") owner[key] = change.value;
        else if (Array.isArray(owner)) owner.splice(key, 1);
        else delete owner[key];
      }
      this.tick = p.to_tick;
    }
    this.stepHash = p.step_hash;
  }
  async boot() {
    assert.deepEqual(this.request(6, {...pins, save:null}), pins);
    this.wire("VIEWER_HELLO", {viewer_name:"days-music", viewer_version:"1", supported_schema_versions:[schema],
      supports:{diff_stream:true, full_snapshot:true, replay_seek:true}});
    const output = this.wire("SUBSCRIBE", subscription);
    this.frame(output[1]);
    this.request(3, {tick:this.tick, hash:this.stepHash});
    this.wire("VIEW_CONTROL", {hint:"PLAY"});
  }
  opportunity(action) { return this.state.world.opportunities.find(o => o.action === action); }
  command(action, extras = {}) {
    const o = this.opportunity(action);
    assert(o, `${action} unavailable at tick ${this.tick}`);
    const reply = this.wire("INPUT_COMMAND", {client_cmd_id:`music-${this.seq}-${action}`, tick_target:this.tick + 1,
      cmd:{type:"WORLD_NUDGE", payload:{action, day:o.day, room:o.room, opportunity_id:o.id, ...extras}}});
    assert.equal(reply[0].msg_type, "COMMAND_ACCEPTED", JSON.stringify(reply[0]));
    this.frame(reply[1]);
  }
  advance(ticks = 5) {
    const replies = this.request(2, ticks * 50);
    replies.forEach(e => this.frame(e));
    return replies.length;
  }
  until(condition, limit = 13000) {
    const start = this.tick;
    while (!condition(this.state.world)) {
      assert(this.advance() && this.tick - start < limit, `Stall at ${this.tick}`);
    }
  }
}

function installAudio() {
  const starts = [], requests = [], gains = [], cutoffs = [];
  let ctx;
  const param = () => ({ value:1, ramps:[], setValueAtTime(){},
    linearRampToValueAtTime(value, time){ this.ramps.push({value, time}); }, cancelScheduledValues(){} });
  class Audio {
    constructor() { ctx = this; this.sampleRate = 32000; this.currentTime = 0; this.state = "suspended"; }
    async resume() { this.state = "running"; }
    async close() { this.state = "closed"; }
    async decodeAudioData() { return { duration:300 }; }
    createBufferSource() {
      let started;
      return { connect(dest){ return dest; }, disconnect(){},
        start(when, offset, duration){ started = {when, offset, duration, end:this.loopEnd}; starts.push(started); },
        stop(time){ if (started) started.stop = time; } };
    }
    createGain() { const gain = param(); gains.push(gain); return {gain, connect(){}, disconnect(){}}; }
    createBiquadFilter() { const frequency = param(); cutoffs.push(frequency); return {frequency, connect(){ return this; }, disconnect(){}}; }
  }
  const oldAudio = global.AudioContext, oldFetch = global.fetch;
  global.AudioContext = Audio;
  global.fetch = async url => { requests.push(url); return {ok:true, async arrayBuffer(){ return new ArrayBuffer(0); }}; };
  return { starts, requests, gains, cutoffs, get ctx(){ return ctx; },
    restore(){ global.AudioContext = oldAudio; global.fetch = oldFetch; } };
}
const flush = () => new Promise(resolve => setImmediate(resolve));
const sec = frames => frames / manifest.sampleRate;

test("compact Days 1-3 keep room themes, staged layers and the approved cues", async () => {
  const audio = installAudio();
  const player = new CampaignMusicPlayer(() => {});
  const s = new Session(await kernel());
  const securityEnd = sec(manifest.tracks.security.loopFrames[1]);
  const optionsEnd = sec(manifest.tracks.options.loopFrames[1]);
  const waitingEnd = sec(manifest.cues.waiting.frames[1]);
  const markers = name => audio.starts.filter(source => source.offset === sec(manifest.cues[name].frames[0]));
  const tiers = new Set();
  let waitChecked = false;
  async function consume() {
    audio.ctx.currentTime += 0.05;
    const w = s.state.world;
    const room = w.phase === "working" ? "conveyor" : "security";
    const view = compactMusic(s.state, room);
    if (w.phase === "working") {
      tiers.add(view.tier);
      assert.equal(compactMusic(s.state, "security").production, "unknown", "Security never reports the line wait");
      // At an audible (non-held) line wait the two cameras must differ: the
      // Security room keeps its full take, the Conveyor hears the waiting bed.
      if (!waitChecked && !w.held && view.production === "waiting") {
        waitChecked = true;
        player.update(compactMusic(s.state, "security"), false);
        await flush();
        const bed = audio.starts.filter(source => source.end === securityEnd).at(-1);
        assert.ok(bed && bed.stop === undefined, "Security keeps its full take through the line wait");
        assert.ok(!audio.starts.slice(-2).some(source => source.end === waitingEnd),
          "the waiting reel stays off the Security camera");
        player.update(compactMusic(s.state, "conveyor"), false);
        await flush();
        assert.ok(audio.starts.slice(-2).some(source => source.end === waitingEnd),
          "the Conveyor camera hears the waiting bed");
      }
    }
    // The worker keeps playing through interactive holds and checkout; it only
    // auto-pauses once the campaign completes.
    player.update(view, w.phase === "complete");
    await flush();
  }
  const step = async (ticks = 5) => { const n = s.advance(ticks); for (let i = 0; i < n; i++) await consume(); return n; };
  const order = async (action, extras) => { s.command(action, extras); await consume(); };
  const untilM = async (condition, limit = 13000) => {
    const start = s.tick;
    while (!condition(s.state.world)) assert(await step(1) && s.tick - start < limit, `Stall at ${s.tick}`);
  };
  try {
    await player.enable();
    player.reset(true);
    await s.boot();
    await consume();
    assert.equal(markers("factory-open").length, 1, "fresh entry opens the factory once");

    while (s.state.world.phase === "intro") {
      const o = s.state.world.opportunities.find(x => !x.id.endsWith("optional"));
      if (o) await order(o.action, {pickup:{}, dispatch:{load:4}, request_speed:{speed:"medium"}}[o.action]);
      else await step(Math.min(5, 7240 - s.state.world.presentation_tick || 1));
    }
    assert.equal(s.state.world.presentation_tick, 7240);

    const securityBeds = audio.starts.filter(source => source.end === securityEnd);
    assert.ok(securityBeds.length >= 3, "each Security camera cut selects the full room recording");
    assert.equal(securityBeds[0].offset, 0);
    assert.ok(securityBeds[1].offset > 0, "a later Security shot resumes the heard phrase");
    const gate = markers("gate");
    assert.equal(gate.length, 1, "one gate strike");
    const gateBed = securityBeds.find(bed => Math.abs(bed.when - gate[0].when) < .05);
    assert.ok(gateBed, "the gate strike layers over the resuming Security bass");
    assert.equal(markers("floor").length, 1, "one first-brain marker");
    assert.equal(markers("depart").length, 1, "one departure cadence");
    const options = audio.starts.filter(source => source.end === optionsEnd);
    assert.ok(options.length >= 1, "the departure leads into the Options recording");
    assert.ok(options[0].when > gate[0].when, "Options follows the working line");
    const dayBed = audio.starts.filter(source => source.end === sec(manifest.cues["day-one"].frames[1]));
    assert.ok(dayBed.length >= 1, "the stopped line walkthrough keeps the day bed");
    const { speechGain } = manifest.arrangement.interrupt;
    assert.ok(!audio.gains.some(gain => gain.ramps.some(r => r.value === speechGain)),
      "dialogue is presented text, so it never ducks the music");
    const conveyorEnds = Object.values(manifest.tracks.conveyor.layers).map(l => sec(l.frames[1]));
    assert.ok(audio.starts.some(source => conveyorEnds.includes(source.end) &&
      (source.stop === undefined || source.stop - source.when > 20)),
      "the conveyor work loop sustains through the narrated intro instead of chopping on every caption");

    await order("next_morning", {to_day:2});
    assert.equal(s.state.world.phase, "morning");
    assert.equal(compactMusic(s.state, "security").surface, "briefing");
    await order("ack_quota");
    await order("appoint", {security:"LIMEN"});
    assert.equal(markers("appointment").length, 1, "confirmed posting plays the appointment taps");
    await untilM(() => !!s.opportunity("request_speed"), 2000);
    await order("request_speed", {speed:"medium"});
    await untilM(w => w.speed.actual === "medium", 1000);
    await untilM(() => !!s.opportunity("pickup"), 6000);
    await order("pickup");
    await untilM(() => !!s.opportunity("rule"), 500);
    await order("rule", {choice:"protocol_important"});
    await untilM(w => w.speed.actual === "medium", 1000);
    await order("request_speed", {speed:"high"});
    await untilM(w => w.speed.actual === "high", 1200);
    await step(20);
    assert.ok(tiers.has("four") && tiers.has("full"),
      `the line arrangement follows staged staffing: ${[...tiers]}`);

    await untilM(w => w.phase === "checkout", 6100);
    assert.equal(compactMusic(s.state, "security").surface, "results");
    assert.equal(markers("bell-release").length, 1, "the Day Two bell releases once");
    if (s.opportunity("checkout_rule")) await order("checkout_rule", {choice:"check_id"});
    await untilM(() => !!s.opportunity("next_morning"), 1000);
    await order("next_morning", {to_day:3});
    await order("ack_quota");
    await order("appoint", {security:"LIMEN"});
    await untilM(w => w.phase === "complete", 6300);
    assert.deepEqual(s.state.world.bells.map(b => b.day), [1, 2, 3]);
    assert.ok(waitChecked, "the journey exercised an audible line wait across both cameras");
    assert.equal(transitionCue(null, compactMusic(s.state, "security")), undefined);
    assert.equal(menuMusic(false).surface, "menu");
  } finally { player.dispose(); audio.restore(); }
});
