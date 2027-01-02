export const daysSchema = "loopforge_days_1_3_1";
export const daysProfile = "days-1-3";
export const daysVersion = "days-1-3/v1";
/** Kernel tick rate; presenters derive seconds from this, never a literal. */
export const TICK_HZ = 20;

export type Point = [number, number];
type Box = { x: number; y: number; w: number; h: number };
export type Geometry = {
  rooms: Record<string, { west: number; east: number; north: number; south: number }>;
  walls: { a: Point; b: Point }[];
  fixtures: Record<string, Box>;
  belt: Point[];
  desk: { surface: Box; card: Point };
  doors: Record<string, { p: Point; width: number }>;
  intercoms: Record<string, { face: Point; stand: Point; facing: Point; path: Point[] }>;
  intake: Point[];
  wash: Point[];
  output: Point[];
  ready: Point[];
  prep: Point[];
  load: Point;
  dirty: Point;
  clean: Point;
  contacts: { drive: Point; press: Point };
  controls: Record<string, { foot: Point; working: Point }>;
};
export type DaysRender = {
  layout_id: "lattice-forge/compact";
  coord_system: { units_per_tile: number; bounds: { min_x: number; min_y: number; max_x: number; max_y: number } };
  geometry: Geometry;
};
export type Opportunity = { id: string; action: string; day: number; room: string; choices: (string | number)[] };
export type Cue = {
  event_id: string;
  cue_id: string;
  speaker_label: string;
  text: string;
  presentation_tick: number;
  duration_ticks: number;
};
export type Bell = {
  day: number;
  boundary_tick: number;
  clean_daily: number;
  clean_total: number;
  delivered_daily: number;
  delivered_total: number;
  dirty_strikes: number;
  scrap_by_cause: Record<string, number>;
  wear: number;
  unfinished_by_location: Record<string, number[]>;
};
export type DaysAgent = {
  id: string; x_mm: number; y_mm: number; room: string; post: string; duty: string;
  facing_mm: Point; on_bed: boolean; walking: boolean;
};
export type DaysItem = {
  id: string | number; kind: "card" | "brain" | "cortex"; location: string; holder_id: string | null;
  slot: number | null; number?: number; clean_credited: boolean; delivered: boolean;
  quality?: "clean" | "raw" | "damaged"; x_mm?: number; y_mm?: number; loss?: string | null;
  owner_id?: string; truck_id?: string; reserved_by?: string | null; operation_ticks?: number;
};
export type DaysWorld = {
  day: number;
  phase: "intro" | "morning" | "working" | "checkout" | "complete";
  held: boolean;
  profile: typeof daysProfile;
  content: typeof daysVersion;
  preset: typeof daysVersion;
  seed: number;
  factory_tick: number;
  shift_tick: number;
  presentation_tick: number;
  posting: { security: string | null; conveyor: string | null };
  opportunities: Opportunity[];
  quota: { clean_total: number; target: number; shifts_left: number };
  truck: { id: string | null; phase: string; offset_mm: number };
  speed: { requested: string; actual: string; stage: string; actual_mm_s: number; order_id: string };
  call: { id: string; stage: string; caller: string | null; ruling: string };
  checkout: { choice: string; checked: boolean; card_holder: string; reader_ready_tick: number | null;
    reader_direction_tick: number | null; first_crossing_tick: number | null };
  work_order: { id: string; kind: string; stage: string; post: string; actor_id: string | null } | null;
  preferences: { clean_daily: number; threshold: number; STILETTO: string; LIMEN: string } | null;
  nicknames: string[];
  crew_waiting: string[];
  admission_policy: string;
  bells: Bell[];
  wear: number;
  dirty_strikes: number;
  delivered_total: number;
  next_tray: { id: number; location: string; clean: boolean; travel_mm: number } | null;
  captions: Cue[];
  shot: { label: string; targets: (string | Point)[]; track: boolean; offset_mm: Point } | null;
};
export type DaysState = {
  world: DaysWorld;
  agents: DaysAgent[];
  items: DaysItem[];
  events: { event_id: string; kind: string; day: number; tick: number }[];
};

export type EffectiveTuning = {
  shift_ticks: number; initial_interval: number; prompt_interval: number; gradual_interval: number;
  pass_ticks: number; switch_ticks: number; medium_mm_s: number; high_mm_s: number;
  prep_ticks: number; wash_ticks: number; stroke_ticks: number; good_clean: number;
  dirty_wear: number; stress_gain: number; recovery: number;
};
export type DaysJournal = {
  tuning: { values: EffectiveTuning; history: {day: number; label: string; values: EffectiveTuning}[] };
  version: 3;
  run_id: string;
  run: string;
  profile: typeof daysProfile;
  schema_version: typeof daysSchema;
  preset: typeof daysVersion;
  content: typeof daysVersion;
  seed: number;
  build: string;
  head: number;
  cursor: number;
  step_hash: string;
  journal_sha256: string;
};

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const int = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value);
const count = (value: unknown): value is number => int(value) && value >= 0;
const str = (value: unknown): value is string => typeof value === "string";
const nullableText = (value: unknown) => value === null || str(value);
const point = (value: unknown): value is Point => Array.isArray(value) && value.length === 2 && value.every(int);
const of = <T>(x: unknown, kind: (v: unknown) => v is T): x is T[] => Array.isArray(x) && x.every(kind);
const unique = (list: string[]) => new Set(list).size === list.length;
const sha256 = (value: unknown) => str(value) && /^[a-f0-9]{64}$/.test(value);

export function daysSave(value: unknown): value is DaysJournal {
  return record(value) && value.version === 3 && value.profile === daysProfile &&
    value.schema_version === daysSchema && value.preset === daysVersion && value.content === daysVersion &&
    str(value.run_id) && value.run === value.run_id && count(value.seed) && count(value.head) &&
    count(value.cursor) && value.cursor <= value.head && sha256(value.build) && sha256(value.step_hash) &&
    sha256(value.journal_sha256);
}

export function decodeDays(value: unknown, seed: number): DaysState {
  if (!record(value) || !record(value.world) || !of(value.agents, record) ||
      !of(value.items, record) || !of(value.events, record)) throw Error("Invalid campaign state");
  const w = value.world;
  if (w.profile !== daysProfile || w.schema_version !== daysSchema || w.seed !== seed ||
      w.layout_id !== "lattice-forge/compact" || w.content !== daysVersion || w.preset !== daysVersion ||
      ![1, 2, 3].includes(w.day as number) || !["intro","morning","working","checkout","complete"].includes(String(w.phase)) ||
      ![w.factory_tick,w.shift_tick,w.presentation_tick,w.wear,w.delivered_total,w.dirty_strikes].every(count) ||
      typeof w.held !== "boolean" || !record(w.quota) || w.quota.target !== 60 ||
      !count(w.quota.clean_total) || !count(w.quota.shifts_left) ||
      !record(w.posting) || !nullableText(w.posting.security) || !nullableText(w.posting.conveyor) ||
      !record(w.truck) || !nullableText(w.truck.id) || !int(w.truck.offset_mm) || !str(w.truck.phase) ||
      !record(w.speed) || !str(w.speed.requested) || !str(w.speed.actual) || !str(w.speed.stage) || !count(w.speed.actual_mm_s) ||
      !record(w.checkout) || !str(w.checkout.card_holder) || !record(w.call) || !str(w.call.stage) ||
      !str(w.admission_policy) || !of(w.crew_waiting,str) || !of(w.nicknames,str) ||
      !of(w.opportunities,record) || !of(w.bells,record) || !of(w.captions,record)) throw Error("Invalid campaign world");
  if (w.opportunities.some((o) => !str(o.id) || !str(o.action) || !str(o.room) || o.day !== w.day ||
      !Array.isArray(o.choices) || !o.choices.every((c) => str(c) || count(c))) ||
      !unique(w.opportunities.map(o => String(o.id))) ||
      w.bells.some((b) => ![b.day,b.boundary_tick,b.clean_daily,b.clean_total,b.delivered_daily,b.delivered_total,b.dirty_strikes,b.wear].every(count) ||
        !record(b.scrap_by_cause) || !Object.values(b.scrap_by_cause).every(count) || !record(b.unfinished_by_location) ||
        !Object.values(b.unfinished_by_location).every(v => Array.isArray(v) && v.every(count))) ||
      w.captions.some(c => !str(c.cue_id) || !str(c.text) || !str(c.speaker_label) ||
        !count(c.presentation_tick) || !count(c.duration_ticks))) throw Error("Invalid campaign opportunities, bells or cues");
  if (w.next_tray !== null && (!record(w.next_tray) || !count(w.next_tray.id) ||
      !str(w.next_tray.location) || typeof w.next_tray.clean !== "boolean" ||
      !count(w.next_tray.travel_mm))) throw Error("Invalid next tray");
  if (w.shot !== null && (!record(w.shot) || !str(w.shot.label) || !Array.isArray(w.shot.targets) ||
      !w.shot.targets.every(x => str(x) || point(x)) || !point(w.shot.offset_mm))) throw Error("Invalid campaign shot");
  if (w.work_order !== null && (!record(w.work_order) || !str(w.work_order.stage) ||
      !str(w.work_order.kind) || !str(w.work_order.post))) throw Error("Invalid campaign order");
  if (w.preferences !== null && (!record(w.preferences) || !count(w.preferences.clean_daily) ||
      !count(w.preferences.threshold) || !str(w.preferences.LIMEN) || !str(w.preferences.STILETTO))) {
    throw Error("Invalid campaign preferences");
  }
  const actorIds = new Set(value.agents.map(a => a.id));
  if (value.agents.length !== 12 || actorIds.size !== 12 ||
      value.agents.some(a => !str(a.id) || !int(a.x_mm) || !int(a.y_mm) || !str(a.post) || !str(a.duty) ||
        !str(a.room) || !point(a.facing_mm)) ||
      !unique(value.items.map(i => String(i.id))) ||
      value.items.some(i => !(str(i.id) || count(i.id)) || !["card","brain","cortex"].includes(String(i.kind)) ||
        !str(i.location) || (i.holder_id !== null && !actorIds.has(i.holder_id)) ||
        (i.slot !== null && !count(i.slot)) || typeof i.clean_credited !== "boolean" || typeof i.delivered !== "boolean" ||
        (i.kind !== "card" && (!count(i.number) || !int(i.x_mm) || !int(i.y_mm)))) ||
      value.events.some(e => !str(e.event_id) || !str(e.kind) || !count(e.day) || !count(e.tick))) {
    throw Error("Invalid campaign entities");
  }
  return value as unknown as DaysState;
}

export function decodeDaysRender(value: unknown): DaysRender {
  if (!record(value) || value.layout_id !== "lattice-forge/compact" || !record(value.coord_system) ||
      value.coord_system.units_per_tile !== 1000 || !record(value.coord_system.bounds) ||
      !record(value.geometry)) throw Error("Invalid compact render specification");
  const b = value.coord_system.bounds, g = value.geometry;
  if ([b.min_x,b.min_y,b.max_x,b.max_y].join() !== "-28000,-20000,47000,35000" ||
      !of(g.walls,record) || !g.walls.every(w => point(w.a) && point(w.b)) ||
      !record(g.fixtures) || !record(g.rooms) || !record(g.doors) || !record(g.desk) ||
      !record(g.intercoms) || !record(g.controls) ||
      ![g.belt,g.intake,g.prep,g.wash,g.output,g.ready].every(v => of(v,point)) ||
      ![g.load,g.dirty,g.clean].every(point)) throw Error("Invalid compact geometry");
  const box = (v: unknown) => record(v) && [v.x,v.y,v.w,v.h].every(int);
  if (!box(g.desk.surface) || !point(g.desk.card) || !record(g.contacts) || !point(g.contacts.drive) || !point(g.contacts.press) || !Object.values(g.fixtures).every(box) ||
      !Object.values(g.rooms).every(r => record(r) && [r.west,r.north,r.east,r.south].every(int)) ||
      !Object.values(g.doors).every(r => record(r) && point(r.p) && count(r.width)) ||
      !Object.values(g.intercoms).every(r => record(r) && point(r.face) && point(r.stand) && point(r.facing)) ||
      !Object.values(g.controls).every(r => record(r) && point(r.foot) && point(r.working))) {
    throw Error("Invalid compact fixtures");
  }
  return value as unknown as DaysRender;
}

// Presentation view-model for a conveyor machine (kept for presenters; the
// kernel projection remains the single source of truth).
export type Machine = {
  name: string; title: string; crew: string[]; rate: number;
  cycleMs: number | null; cycleSeconds: number | null;
  carrier: string; hold: string; canClear: boolean; caller: string;
};
