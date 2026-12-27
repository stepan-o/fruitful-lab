import type { DaysState } from "./days-profile";
import manifest from "../../../public/loopforge-design/music-audition/day-two/cues.json";
import { storyRoom } from "../intro/story-camera";
import { approachZone, type Room } from "../shifts/contract";
import type { Frame, State } from "./wire";

export type Tier = keyof typeof manifest.tracks.conveyor.layers;
export type Surface = "menu" | "options" | "day-one" | "day-one-security" | "first-line" | "day-one-line" | "departure" |
  "console" | "briefing" | Room | "results";
export type Cue = keyof typeof manifest.cues;
export type MusicView = {
  surface: Surface;
  tier: Tier;
  speech: boolean;
  production: "waiting" | "running" | "unknown";
  editedMs: number;
  bell: number;
  marker?: string;
};
const beats = manifest.arrangement.dayOneEditedSeconds;
const neutral = { tier: "two", speech: false, production: "unknown", editedMs: -1, bell: 0 } as const;
export function isCampaignTransition(surface: Surface) {
  return surface === "departure" || surface === "console" || surface === "briefing" || surface === "results";
}

export function menuMusic(settings: boolean): MusicView {
  return { ...neutral, surface: settings ? "options" : "menu" };
}

export function visibleFloorSpeech(state: State, room: Room) {
  const { clock_tick: tick, floor } = state.world;
  return state.events.filter(e => e.kind === "speech.delivered" && e.tick <= tick && tick < e.until &&
    (e.room === room || (room === "security" && floor?.stage === "walk" && approachZone(e.room))));
}

export function campaignMusic(frame: Frame, room: Room): MusicView {
  const { world, agents, events } = frame.state;
  const f = world.floor;
  if (world.phase === "intro") {
    const ms = world.edited_ms;
    const at = (beat: keyof typeof beats) => ms >= beats[beat] * 1000;
    const crew = agents.filter(a => a.room === "conveyor" && a.agent_id === a.agent_id.toLowerCase()).length;
    const departed = at("End of shift");
    const onLine = storyRoom(ms / 1000) === "Conveyor";
    const reveal = onLine && at("The first brain") && !at("Two volunteers") && crew > 0;
    const line = onLine && at("The second brain") && crew >= 2 && !departed;
    // The gate volunteers stay in Security. The final setup and staffed run
    // share operators, so use the public edited beat as well as their staging.
    const tier = crew >= 4 && at("The crew fills in") ? (at("Run it") ? "full" : "four") : "two";
    return {
      ...neutral, surface: departed ? "departure" : !onLine ? "day-one-security" :
        line ? "day-one-line" : reveal ? "first-line" : "day-one",
      editedMs: ms, tier,
      production: world.order || world.jammed ? "waiting" : line ? "running" : "unknown",
      speech: events.some(e => e.speaker !== "BELL" &&
        !(departed && !at("Outside") && e.speaker === "ed")),
    };
  }
  if (!f) return { ...neutral, surface: "console", speech: world.phase === "call" };
  if (f.closed) return { ...neutral, surface: "results", bell: f.bell > 0 && world.clock_tick >= f.bell ? f.bell : 0 };
  if (f.stage === "briefing") return { ...neutral, surface: "briefing", speech: true };

  const view = { ...neutral, surface: room, speech: visibleFloorSpeech(frame.state, room).length > 0 };
  if (room !== "conveyor") return view;
  const working = f.machines.filter(m => m.hold === "Working").length;
  const waiting = f.held || (working === 0 && f.machines.some(m => m.carrier &&
    (m.hold === "Waiting for clearance" || m.hold === "LIMEN inspecting" ||
     m.hold.startsWith("LIMEN calling ") || m.hold === "Needs worker")));
  return { ...view, tier: working >= 3 ? "full" : working === 2 ? "four" : "two",
    production: waiting ? "waiting" : working ? "running" : "unknown" };
}

const workPosts = ["intake", "wash", "drive", "press"];

// Day One authored staging milestones (presentation ticks). The intro is a
// one-off narrated sequence, so its music follows the picture's staged crew
// states monotonically. The conveyor theme starts the moment bob is cleared from
// Security into the line (tick 1536) — conveyor sounds like conveyor from the
// start; the same two-worker theme carries sam and jo's entry, then intensifies
// to four on the staged four-worker setup and full on the staffed run. Kept
// separate from the Day Two+ production adapter so the future drive/incident/
// event logic can replace that adapter without touching this intro.
const dayOneCrewStart = 1536;
const dayOneFourCrew = 4180;
const dayOneFullCrew = 6216;

// Captions carry no room, so place each speaker by their public agent room.
// Compound labels ("lou · to ben") still name the speaking actor first.
function compactSpeech(state: DaysState, room?: Room) {
  return state.world.captions.some(cue => {
    if (cue.speaker_label === "BELL") return false;
    if (!room) return true;
    const speaker = state.agents.find(agent => agent.id === cue.speaker_label.split(" · ")[0]);
    return speaker?.room === room;
  });
}

// The intro camera follows the shot's primary subject, so the score follows the
// picture's room rather than the shot label: a clearance framed on LIMEN stays
// on Security even though its label names a worker. The entry walk and
// coordinate-led shots (the west gate) keep the authored Security framing.
function introCameraRoom(state: DaysState): Room {
  const shot = state.world.shot?.label ?? "";
  // The crew's entry walk is authored Security framing: the walking bodies cross
  // the conveyor y band on the way through the yard, but the picture is still the
  // approach to Security, so its theme carries the whole walk.
  if (shot === "Front yard · the morning walk") return "security";
  const target = state.world.shot?.targets?.[0];
  if (typeof target === "string" && !target.startsWith("tray:")) {
    const actor = state.agents.find(agent => agent.id === target);
    // Follow the picture's body position, not mind.room (which lags at door
    // crossings): the forge/logistics band is the conveyor side, the yard and
    // desks are the Security side.
    if (actor) return actor.y_mm >= 0 && actor.y_mm < 18000 ? "conveyor" : "security";
  }
  return /^(Front yard|Security|West gate)/.test(shot) || shot === "sam’s ID" ? "security" : "conveyor";
}

export function compactMusic(state: DaysState, room: Room): MusicView {
  const {world, agents} = state;
  if (world.phase === "intro") {
    const shot = world.shot?.label ?? "";
    const running = world.speed.actual !== "stopped";
    // The authored outro leaves the line for the register and yard.
    const departure = /^(Bell lead-in|The shout|Checkout|Outside)/.test(shot) || shot === "Security · the ledger offered";
    // Day One is a one-off authored intro: its staging advances monotonically
    // with the picture, so the theme follows the staged crew milestones rather
    // than a per-tick headcount that flaps as agents walk. The pre-crew
    // walkthrough keeps the sparse day bed; the conveyor theme starts once bob
    // is cleared into the line and grows through the staged four and full crew.
    // Dialogue no longer interrupts the bed.
    const t = world.presentation_tick;
    const line = t >= dayOneCrewStart ? "day-one-line" : "day-one";
    const tier = t >= dayOneFullCrew ? "full" : t >= dayOneFourCrew ? "four" : "two";
    return {...neutral,
      surface: departure ? "departure" : introCameraRoom(state) === "security" ? "day-one-security" : line,
      speech: compactSpeech(state), tier,
      production: running ? "running" : "unknown", marker: shot};
  }
  if (world.phase === "morning") return {...neutral, surface: "briefing", speech: compactSpeech(state)};
  if (world.phase === "complete" || world.phase === "checkout")
    return {...neutral, surface: "results", speech: compactSpeech(state), bell: world.bells.at(-1)?.boundary_tick ?? 0};
  const running = world.speed.actual !== "stopped";
  const view = {...neutral, surface: room, speech: compactSpeech(state, room)};
  if (room !== "conveyor") return view;
  // Security keeps its full take; only the line reports production. A decision
  // hold pauses for input but keeps the room theme; the waiting bed is for a
  // stopped line with a visible clearance, inspection, stranded tray or drive order.
  const staffed = new Set(agents.filter(actor => actor.room === "conveyor" && !actor.walking &&
    workPosts.includes(actor.post)).map(actor => actor.post));
  const waiting = !running && (world.call.stage !== "idle" ||
    world.work_order?.kind === "inspect" || world.next_tray !== null || world.speed.stage !== "applied");
  return {...view, tier: staffed.size >= 3 ? "full" : staffed.size === 2 ? "four" : "two",
    production: waiting ? "waiting" : running ? "running" : "unknown"};
}

export function transitionCue(before: MusicView | null, next: MusicView): Cue | undefined {
  if (!before) return undefined;
  const from = before.surface, to = next.surface;
  if (from !== to) {
    if (from === "menu" && (to === "options" || isCampaignTransition(to))) return "menu-options";
    if ((from === "options" || isCampaignTransition(from)) && to === "menu") return "options-menu";
    if (from === "security" && to === "conveyor") return "security-conveyor";
    if (from === "conveyor" && to === "security") return "conveyor-security";
    if (to === "results" && next.bell && (from === "security" || from === "conveyor")) return "bell-release";
    if (from === "briefing" && (to === "security" || to === "conveyor")) return "appointment";
    if (to === "departure" && (before.editedMs >= 0 || before.marker !== undefined)) return "depart";
    if (to === "security" || to === "conveyor") return to === "security" ? "security-in" : "conveyor-in";
    if (to === "menu") return "menu-in";
  }
  // The compact opening publishes its authored shots instead of edited beats;
  // scene markers fire on the forward crossing into the named shot.
  if (next.marker !== undefined && next.marker !== before.marker) {
    if (next.marker.startsWith("West gate")) return "gate";
    if (next.marker.startsWith("Prep · the first raw brain")) return "floor";
  }
  if (next.editedMs >= 0 && before.editedMs >= 0) {
    for (const [name, cue] of [["At the gate", "gate"], ["The first brain", "floor"]] as const) {
      const threshold = beats[name] * 1000;
      if (before.editedMs < threshold && next.editedMs >= threshold) return cue;
    }
  }
  if (from === to && before.production === "waiting" && next.production === "running" && !next.speech)
    return "restart";
}

export { manifest };
