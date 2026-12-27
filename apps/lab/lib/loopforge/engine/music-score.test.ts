import {compactMusic, menuMusic, transitionCue, type MusicView} from './music-score';
import type {DaysState} from './days-profile';

function state(world: Record<string, unknown> = {}, agents: Record<string, unknown>[] = []): DaysState {
  return {world: {
    day: 2, phase: 'working', held: false, captions: [], bells: [], shot: null,
    speed: {actual: 'medium', stage: 'applied'}, call: {stage: 'idle'}, work_order: null, next_tray: null,
    ...world,
  }, agents, items: [], events: []} as unknown as DaysState;
}
const agent = (id: string, room: string, post = '', walking = false) =>
  ({id, room, post, walking, y_mm: room === 'conveyor' || room === 'logistics' ? 10000 : -8000});
const cue = (speaker: string) => ({event_id: 'e', cue_id: 'c', speaker_label: speaker, text: 't', presentation_tick: 0, duration_ticks: 100});
const view = (over: Partial<MusicView> = {}): MusicView =>
  ({surface: 'conveyor', tier: 'two', speech: false, production: 'unknown', editedMs: -1, bell: 0, ...over});
const opening = (shot: string, world: Record<string, unknown> = {}, agents: Record<string, unknown>[] = []) =>
  compactMusic(state({phase: 'intro', shot: {label: shot, targets: agents.length ? [agents[0].id] : []}, ...world}, agents), 'conveyor');

it('keeps the Security recording while the line waits, and reports the wait only on the line', () => {
  const s = state({speed: {actual: 'stopped'}, next_tray: {id: 1}});
  expect(compactMusic(s, 'security')).toMatchObject({surface: 'security', production: 'unknown', speech: false});
  expect(compactMusic(s, 'conveyor')).toMatchObject({surface: 'conveyor', production: 'waiting'});
});

it('does not treat a stopped empty line as a wait', () => {
  const s = state({speed: {actual: 'stopped', stage: 'applied'}});
  expect(compactMusic(s, 'conveyor')).toMatchObject({production: 'unknown'});
});

it('reads a pending drive order on a stopped line as a wait', () => {
  const s = state({speed: {actual: 'stopped', stage: 'pending'}});
  expect(compactMusic(s, 'conveyor')).toMatchObject({production: 'waiting'});
  expect(compactMusic(s, 'security')).toMatchObject({production: 'unknown'});
});

it('reads visible clearance and inspection waits, but a decision hold keeps the room theme', () => {
  const stopped = {speed: {actual: 'stopped', stage: 'applied'}};
  expect(compactMusic(state({...stopped, call: {stage: 'ringing'}}), 'conveyor').production).toBe('waiting');
  expect(compactMusic(state({...stopped, work_order: {kind: 'inspect'}}), 'conveyor').production).toBe('waiting');
  expect(compactMusic(state({...stopped, next_tray: {id: 1}}), 'conveyor').production).toBe('waiting');
  // A decision hold pauses for input while the line is still at speed: the
  // conveyor theme continues rather than dropping to the waiting reel.
  expect(compactMusic(state({held: true}), 'conveyor').production).toBe('running');
  expect(compactMusic(state({call: {stage: 'connected'}}), 'conveyor').production).toBe('running');
});

it('follows staffed work posts for the line arrangement', () => {
  const line = [agent('sam', 'conveyor', 'intake'), agent('bob', 'conveyor', 'wash'), agent('kit', 'conveyor', 'drive')];
  expect(compactMusic(state({}, line.slice(0, 1)), 'conveyor').tier).toBe('two');
  expect(compactMusic(state({}, line.slice(0, 2)), 'conveyor').tier).toBe('four');
  expect(compactMusic(state({}, line), 'conveyor').tier).toBe('full');
  expect(compactMusic(state({}, [line[0], line[1], {...line[2], walking: true}]), 'conveyor').tier).toBe('four');
  expect(compactMusic(state({}, [agent('LIMEN', 'conveyor', 'drive')]), 'conveyor').tier).toBe('two');
});

it('scopes speech to the room of the speaking actor', () => {
  const crew = [agent('LIMEN', 'security'), agent('sam', 'conveyor', 'intake'), agent('lou', 'conveyor', 'press')];
  const heard = (speaker: string, room: 'security' | 'conveyor') =>
    compactMusic(state({captions: [cue(speaker)]}, crew), room).speech;
  expect(heard('LIMEN', 'security')).toBe(true);
  expect(heard('LIMEN', 'conveyor')).toBe(false);
  expect(heard('sam', 'conveyor')).toBe(true);
  expect(heard('sam', 'security')).toBe(false);
  expect(heard('lou · to ben', 'conveyor')).toBe(true);
  expect(heard('BELL', 'security')).toBe(false);
  expect(heard('BELL', 'conveyor')).toBe(false);
});

it('keeps the authored Day One Security shots on the Security bass', () => {
  for (const shot of ['Front yard · the morning walk', 'Security register', 'Security · the stopped line',
    'West gate · watch the four trays dock', 'sam’s ID', 'Security · two volunteers', 'Security · raise the bar'])
    expect(opening(shot).surface).toBe('day-one-security');
  // The entry walk keeps Security even while the walking subject's body crosses
  // the conveyor y band on the way through the yard toward the desk.
  expect(opening('Front yard · the morning walk', {presentation_tick: 120},
    [{...agent('sam', 'security'), y_mm: 12000}]).surface).toBe('day-one-security');
});

it('follows the picture room from the shot subject, not the label', () => {
  // Clearance shots framed on LIMEN stay on Security even when the label names a worker.
  const limen = [agent('LIMEN', 'security')];
  expect(opening('The queue answers', {presentation_tick: 3695}, limen).surface).toBe('day-one-security');
  expect(opening('kit · fourth clearance', {presentation_tick: 3924}, limen).surface).toBe('day-one-security');
  expect(opening('max · fifth clearance', {presentation_tick: 4900}, limen).surface).toBe('day-one-security');
  // A shot framed on the conveyor supervisor or a line worker plays the conveyor theme.
  expect(opening('Intake order at the fixture', {presentation_tick: 2277}, [agent('STILETTO', 'conveyor')]).surface).toBe('day-one-line');
  expect(opening('sam lifts the first tray', {presentation_tick: 2361}, [agent('sam', 'conveyor', 'intake')]).surface).toBe('day-one-line');
});

it('follows the authored Day One staging milestones monotonically', () => {
  // Pre-crew walkthrough keeps the sparse day bed until bob is cleared.
  expect(opening('The empty line · Wash and the west shutter', {presentation_tick: 1535}).surface).toBe('day-one');
  // The conveyor theme starts the moment bob clears Security into the line, and
  // the same two-worker theme carries sam and jo's entry before intensifying.
  expect(opening('The empty line · Wash and the west shutter', {presentation_tick: 1536, speed: {actual: 'stopped'}}).surface).toBe('day-one-line');
  expect(opening('The empty line · Wash and the west shutter', {presentation_tick: 1536}).tier).toBe('two');
  expect(opening('Prep · the first raw brain', {presentation_tick: 2632}).tier).toBe('two');
  expect(opening('Local drive order · across the bridge', {presentation_tick: 4180}).tier).toBe('four');
  expect(opening('Logistics · the first receipt', {presentation_tick: 6216}).tier).toBe('full');
  // Monotonic: a later picture tick never regresses the staging.
  expect(opening('The handoffs · #2 returns as #3 feeds', {presentation_tick: 6256}).tier).toBe('full');
});

it('closes the working line with the departure cadence', () => {
  for (const shot of ['Bell lead-in · the whole crew', 'The shout catches moving backs',
    'Checkout · four voices on the move', 'Security · the ledger offered', 'Outside · the crew disperses'])
    expect(opening(shot).surface).toBe('departure');
  const before = opening('Third cortex · treadle and Output', {presentation_tick: 6666, speed: {actual: 'medium'}});
  expect(transitionCue(before, opening('Bell lead-in · the whole crew', {presentation_tick: 6736}))).toBe('depart');
});

it('fires the gate and first-brain markers on the forward shot crossing', () => {
  const gate = opening('West gate · watch the four trays dock');
  expect(transitionCue(opening('Conveyor · STILETTO at the highlighted receiver'), gate)).toBe('gate');
  expect(transitionCue(gate, gate)).toBeUndefined();
  expect(transitionCue(opening('Intake · set the tray on the shelf'),
    opening('Prep · the first raw brain', {speed: {actual: 'medium'}}))).toBe('floor');
});

it('keeps the campaign bridges, bell release and restart pickup', () => {
  expect(transitionCue(view({surface: 'security'}), view({surface: 'conveyor'}))).toBe('security-conveyor');
  expect(transitionCue(view({surface: 'briefing'}), view({surface: 'security'}))).toBe('appointment');
  expect(transitionCue(view(), view({surface: 'results', bell: 123}))).toBe('bell-release');
  expect(transitionCue(view({production: 'waiting'}), view({production: 'running'}))).toBe('restart');
  expect(transitionCue(view({surface: 'results', bell: 123}), view({surface: 'menu'}))).toBe('options-menu');
  expect(transitionCue(null, view())).toBeUndefined();
});

it('keeps the menu and settings surfaces', () => {
  expect(menuMusic(false).surface).toBe('menu');
  expect(menuMusic(true).surface).toBe('options');
});
