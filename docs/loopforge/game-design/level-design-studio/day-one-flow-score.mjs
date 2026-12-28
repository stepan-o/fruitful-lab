// Adapter: project the engine's compiled Day One flow (the new conveyor choreography) into the
// overhead rehearsal player's score format, positioned on the canonical factory layout.
// Engine content is millimetres / ticks (HZ=20) in the compact conveyor frame; ORIGIN anchors that
// frame's Forge northwest corner into the canonical factory metres.
const HZ = 20;
const cleanSpeaker = s => s.split(' · ')[0].trim();

export function makeFlowScore(floor, engine) {
  const cz = floor.zones.find(z => z.id === 'conveyor').polygon;
  const OX = Math.min(...cz.map(p => p[0])), OY = Math.min(...cz.map(p => p[1]));
  const m = (x, y) => [x/1000 + OX, y/1000 + OY];
  const actors = engine.actors;
  const tracks = {};
  for (const id of actors) {
    tracks[id] = engine.bodies[id].map(([t, x, y, hx, hy]) => ({t: t/HZ, p: m(x, y), h: [hx, hy]}));
  }
  const cast = Object.fromEntries(actors.map(id => [id, tracks[id][0].p]));
  const speech = engine.cues.map(c => ({speaker: cleanSpeaker(c.speaker), text: c.text,
    start: c.at/HZ, end: (c.at + c.duration)/HZ, aside: c.speaker.includes(' · ') ? c.speaker.split(' · ')[1] : ''}));
  const cues = engine.scene.filter(s => s.actor).map(s => ({actor: s.actor, label: s.kind.replace(/-/g, ' '),
    start: s.at/HZ, end: s.at/HZ + 2}));
  const viewFor = name => /yard|morning|walk/i.test(name) ? 'entrance'
    : /register|security|check|boom|gate/i.test(name) ? 'gate'
    : /conveyor|forge|press|wash|intake|line|belt|drive/i.test(name) ? 'line'
    : /theatre|logistics|output|rack/i.test(name) ? 'release' : 'hall';
  const beats = engine.shots.map(([t, name]) => ({name, at: t/HZ, view: viewFor(name)}));
  const products = engine.stock.map((brain, i) => ({id: i+1,
    keys: brain.map(s => ({t: s[0]/HZ, p: m(s[s.length-2], s[s.length-1])}))}));
  const marks = engine.marks;
  const bell = marks.bell/HZ, yard = marks['yard-cut']/HZ, call = marks['first-call']/HZ;
  const dismissal = marks.dismissal/HZ, exit = marks.exit/HZ;
  // clocks map world tick -> edited viewing tick; invert for scrubbing.
  const clocks = engine.clocks.map(([wt, et]) => [et/HZ, wt/HZ]);
  const duration = clocks[clocks.length-1][0];
  const worldTime = e => {
    if (e <= clocks[0][0]) return clocks[0][1];
    for (let i=1;i<clocks.length;i++) {
      if (e <= clocks[i][0]) {
        const [e0,w0]=clocks[i-1],[e1,w1]=clocks[i];
        return w0 + (w1-w0)*(e-e0)/Math.max(1e-6,(e1-e0));
      }
    }
    return clocks[clocks.length-1][1];
  };
  const gate = {hinge: floor.gate.hinge, length: floor.gate.length,
    hold: {start: marks['id-check']/HZ, end: marks['stiletto-pass']/HZ},
    openings: [[marks['id-check']/HZ, marks['id-check']/HZ+1, marks['stiletto-pass']/HZ, marks['stiletto-pass']/HZ+1]]};
  const departures = actors.filter(a => a===a.toLowerCase()).map(id => ({id, turn: bell, brake: bell+0.3, at: dismissal}));
  const shutdown = {mae: marks['bell-lead-in']/HZ, kit: marks['bell-lead-in']/HZ};
  return {start: 0, cast, tracks, beats, speech, cues, gate, products, departures,
    supervisorDepartures: [], supervisorWalkSpeed: 1.55, streetTime: {}, yard, bell, call,
    shutdown, resume: call+0.5, dismissal, exitPace: 1.55, tallies: [], cuts: [{at: yard, to: yard}],
    end: exit, editTime: t => t, duration, worldTime};
}