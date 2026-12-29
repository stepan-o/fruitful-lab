/** Historical TS intro/shifts study schema (day_one_1 / loopforge_intro_ts), frozen with its
 * recorded goldens. The live kernel↔viewer contract lives in engine/kvp.ts; this module is
 * retired together with the TS study simulations it describes. */
import { order, validEnvelope, type Actor, type Envelope, type Item, type Utterance } from "../engine/kvp";
export const schema = 'day_one_1';
export const engine = 'loopforge_intro_ts';
export const renderSpec = {
  coord_system: { units: 'WORLD_UNITS', units_per_tile: 1000, axis: { x_positive: 'EAST', y_positive: 'SOUTH' }, origin: { x: 0, y: 0 }, bounds: { min_x: 0, min_y: 0, max_x: 280000, max_y: 200000 } },
  projection: { kind: 'TOP_DOWN_2D' }, z_layer: { meaning: 'DRAW_STACK_HINT', stable_across_run: true },
  draw_order: { rooms: ['ROOM_ID'], agents: ['ROOM_ID', 'LOCAL_SORT_KEY', 'AGENT_ID'], items: ['ROOM_ID', 'LOCAL_SORT_KEY', 'ITEM_ID'] },
  local_sort_key: { source: 'WORLD_Y', quantization: 'Q1E3', direction: 'ASC' }, asset_resolution: { policy: 'MANIFEST_OR_PRIMITIVE_FALLBACK', missing_ref_behavior: 'DRAW_PRIMITIVE' }
};
export type PublicWorld = { layout: string; gate_mm: number; jammed: boolean; outputs: number };
export type State = { world: PublicWorld; agents: Actor[]; items: Item[]; events: Utterance[] };
export type Op = { op: 'UPSERT_WORLD'; world: PublicWorld } | { op: 'UPSERT_AGENT'; agent: Actor } | { op: 'UPSERT_ITEM'; item: Item } | { op: 'REMOVE_ITEM'; item_id: string } | { op: 'APPEND_EVENT'; event: Utterance } | { op: 'REMOVE_EVENT'; event_id: string };
export type Baseline = { schema_version: string; tick: number; step_hash: string; state: State };
export type Diff = { schema_version: string; from_tick: number; to_tick: number; prev_step_hash: string; step_hash: string; ops: Op[] };
export type Frame = { tick: number; hash: string; state: State };
function changed(a: object | undefined, b: object) { return !a || Object.entries(b).some(([k, v]) => a[k as keyof typeof a] !== v); }
export function operations(before: State, after: State): Op[] {
  const ops: Op[] = [];
  if (changed(before.world, after.world)) ops.push({ op: 'UPSERT_WORLD', world: after.world });
  for (const [i, a] of after.agents.entries()) if (changed(before.agents[i], a)) ops.push({ op: 'UPSERT_AGENT', agent: a });
  for (const i of before.items) if (!after.items.some(x => x.item_id === i.item_id)) ops.push({ op: 'REMOVE_ITEM', item_id: i.item_id });
  for (const i of after.items) if (changed(before.items.find(x => x.item_id === i.item_id), i)) ops.push({ op: 'UPSERT_ITEM', item: i });
  for (const e of before.events) if (!after.events.some(x => x.event_id === e.event_id)) ops.push({ op: 'REMOVE_EVENT', event_id: e.event_id });
  for (const e of after.events) if (!before.events.some(x => x.event_id === e.event_id)) ops.push({ op: 'APPEND_EVENT', event: e });
  return ops;
}
function fields(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('INVALID_PAYLOAD');
  const record = input as Record<string, unknown>;
  return {
    text(k: string) { if (typeof record[k] !== 'string') throw Error('INVALID_PAYLOAD'); return record[k] as string; },
    int(k: string) { if (!Number.isSafeInteger(record[k])) throw Error('INVALID_PAYLOAD'); return record[k] as number; },
    flag(k: string) { if (typeof record[k] !== 'boolean') throw Error('INVALID_PAYLOAD'); return record[k] as boolean; }
  };
}
// Decode only registered fields. Future extensions cannot silently change the hash domain.
function readWorld(input: unknown): PublicWorld {
  const v = fields(input), layout = v.text('layout'), gate_mm = v.int('gate_mm'), outputs = v.int('outputs');
  if (layout !== 'approved-factory/day-one-3' || gate_mm < 0 || gate_mm > 6200 || outputs < 0 || outputs > 3) throw Error('INVALID_PAYLOAD');
  return { layout, gate_mm, outputs, jammed: v.flag('jammed') };
}
function readActor(input: unknown): Actor {
  const v = fields(input), facing = v.text('facing');
  if (!['N', 'S', 'E', 'W'].includes(facing)) throw Error('INVALID_PAYLOAD');
  return { agent_id: v.text('agent_id'), x: v.int('x'), y: v.int('y'), room: v.text('room'), facing, moving: v.flag('moving'), walked: v.int('walked'), injured: v.flag('injured'), action: v.text('action') };
}
function readItem(input: unknown): Item {
  const v = fields(input), stage = v.int('stage');
  if (stage < 0 || stage > 4) throw Error('INVALID_PAYLOAD');
  return { item_id: v.text('item_id'), x: v.int('x'), y: v.int('y'), stage, holder: v.text('holder') };
}
function readEvent(input: unknown): Utterance {
  const v = fields(input), tick = v.int('tick'), until = v.int('until');
  if (tick < 0 || until <= tick) throw Error('INVALID_PAYLOAD');
  return { event_id: v.text('event_id'), tick, until, speaker: v.text('speaker'), text: v.text('text') };
}
export function reconstruct(previous: Frame | null, record: Envelope): Frame {
  if (!validEnvelope(record) || record.payload.schema_version !== schema || typeof record.payload.step_hash !== 'string' || !/^([0-9a-f]{64})$/.test(record.payload.step_hash)) throw Error('INVALID_PAYLOAD');
  if (record.msg_type === 'FULL_SNAPSHOT') {
    const p = record.payload as unknown as Baseline;
    if (!Number.isSafeInteger(p.tick) || p.tick < 0 || !p.state?.world || ![p.state.agents, p.state.items, p.state.events].every(Array.isArray)) throw Error('INVALID_PAYLOAD');
    const state = { world: readWorld(p.state.world), agents: p.state.agents.map(readActor), items: p.state.items.map(readItem), events: p.state.events.map(readEvent) };
    if (state.agents.some((a, i) => i > 0 && a.agent_id <= state.agents[i - 1].agent_id) || state.items.some((a, i) => i > 0 && a.item_id <= state.items[i - 1].item_id)) throw Error('INVALID_PAYLOAD');
    return { tick: p.tick, hash: p.step_hash, state };
  }
  if (record.msg_type !== 'FRAME_DIFF' || !previous) throw Error('Missing baseline');
  const p = record.payload as unknown as Diff;
  if (p.from_tick !== previous.tick || p.to_tick !== p.from_tick + 1 || p.prev_step_hash !== previous.hash || !Array.isArray(p.ops)) throw Error('TICK_GAP');
  const state: State = { ...previous.state, agents: [...previous.state.agents], items: [...previous.state.items], events: [...previous.state.events] };
  for (const op of p.ops) {
    switch (op.op) {
      case 'UPSERT_WORLD': state.world = readWorld(op.world); break;
      case 'UPSERT_AGENT': { const i = state.agents.findIndex(a => a.agent_id === op.agent.agent_id); if (i < 0) throw Error('Unknown cast'); state.agents[i] = readActor(op.agent); break; }
      case 'UPSERT_ITEM': state.items = state.items.filter(i => i.item_id !== op.item.item_id).concat(readItem(op.item)).sort((a, b) => order(a.item_id, b.item_id)); break;
      case 'REMOVE_ITEM': state.items = state.items.filter(i => i.item_id !== op.item_id); break;
      case 'APPEND_EVENT': state.events.push(readEvent(op.event)); break;
      case 'REMOVE_EVENT': state.events = state.events.filter(e => e.event_id !== op.event_id); break;
      default: throw Error('Unsupported op');
    }
  }
  return { tick: p.to_tick, hash: p.step_hash, state };
}