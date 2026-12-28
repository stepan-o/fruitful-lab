import legacySeed, {previousConveyorFloor, squareStock} from './legacy-plan.mjs';

export const ORIGIN = [18.6875, 44.4375];
export const WALK = 1.55;
export const CARRY = 1.25;
export const BELT = 0.92;
export const HUMAN_RADIUS = 0.36;
export const LOAD_RADIUS = 0.66;
export const SAFETY_PACE = 0.85;
const WALL_HALF_WIDTH = 0.10;
const MIN_SERVICE_AISLE = 1.20;
const OUTBOUND_LANE_WIDTH = 2.40;
const GEOMETRY_TOLERANCE = 1e-8;
export const BELT_WIDTH = 1.40;
export const TRUCK_TIRE = {along:[-.36,.31], across:.52, length:.67, width:.24};
const BELT_HALF_WIDTH = BELT_WIDTH / 2;
const TURN_RADIUS = 2;
export const CARRIER_LENGTH = .96;
const TRAY_HALF_LENGTH = CARRIER_LENGTH / 2;
const GUARD_WIDTH = .32;
const MAX_SHAFT_GAP = .35;
const MIN_SHAFT_GAP = .10;
const TRAY_LIP_INSET = .23;
const HAND_REACH = 1.05;
const LIFT_SECONDS = 1.15;
const PLACE_SECONDS = 1.25;
export const SHARED_EDGES = [
  ['forge.west', 'lobby.east', 'dispatch.west'],
  ['forge.north', 'lobby.south', 'dispatch.south', 'security.south'],
  ['forge.east', 'theatre.west', 'logistics.west', 'security.east'],
  ['forge.south', 'logistics.south'],
  ['dispatch.east', 'security.west'],
  ['lobby.north', 'dispatch.north', 'security.north'],
  ['theatre.south', 'logistics.north'], ['theatre.east', 'logistics.east'],
];

export const rooms = {
  forge: 'Lattice Forge', lobby: 'Lobby', dispatch: 'Dispatch', security: 'Security',
  theatre: 'Burn-in Theatre', logistics: 'Logistics',
  weaving: 'Weaving Gallery', brewery: 'Substrate Brewery', cortex: 'Cortex Assembly',
};
export const doors = {
  staffEntrance: ['Yard staff entrance', 'lobby', 'south'],
  lobbyDispatch: ['Lobby → Dispatch', 'dispatch', 'west'],
  dispatchSecurity: ['Dispatch → Security', 'security', 'west'],
  inspection: ['Inspection boom', 'security', 'south', -4.25],
  forgeGate: ['Controlled Forge gate', 'forge', 'north'],
  unload: ['West unloading shutter', 'forge', 'west'],
  theatreDoor: ['Upper Theatre door', 'theatre', 'west'],
  logisticsDoor: ['Lower Logistics door', 'logistics', 'west'],
  southDoor: ['Theatre → Logistics', 'theatre', 'south'],
  quotaDoor: ['Quota dock shutter', 'logistics', 'east'],
};
export const objects = {
  truck: 'Backing truck', intake: 'Open-rail Intake', wash: 'Brain Wash', drive: 'Exposed Belt drive',
  press: 'Twin-column Press', rack: 'Three-slot rack', bridge: 'Raised footbridge',
  theatreReceive: 'Theatre receiving', cradle: 'Conditioning cradle', waiting: 'Occupied-cradle wait',
  logisticsReceive: 'Logistics receiving', muster: 'Retained muster', fit: 'Body fitting study mark',
  supervisor: 'STILETTO order mark',
  prepA: 'Prep west bench', prepB: 'Prep east bench', ready: 'Two-place ready rack', discard: 'Discard pile',
};
export const controls = {
  intakeControl: ['Intake control', 'intake', 'sam'],
  washControl: ['Wash valve', 'wash', 'bob'],
  driveControl: ['Belt control', 'drive', 'kit'],
  pressControl: ['Press control', 'press', 'max'],
};
export const scenarios = {
  handload: 'Hand-load Intake',
  staff: 'Staff arrival', bridge: 'Bridge out and back', intro: 'Day 1 · lou’s count',
  direct: 'Direct · Theatre closed', theatre: 'Scheduled · via Theatre', occupied: 'Theatre · cradle occupied',
  challenge: 'Take A · goodwill high', work: 'Take B · goodwill low',
};

export const plus = (p, dx, dy) => [p[0] + dx, p[1] + dy];
export const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const length = path => path.slice(1).reduce((sum, point, i) => sum + distance(path[i], point), 0);
export const rect = (p, w, h) => ({x: p[0] - w / 2, y: p[1] - h / 2, w, h});
export const size = room => [room.east - room.west, room.south - room.north];
// Sprite story-camera scale from apps/lab/lib/loopforge/factory-scene.ts.
// The proposal substitutes its own subject span and retains a north-up projection.
export function playScale(width, height, spanX, spanY) {
  const narrow = width < 560;
  return (narrow ? .81 : .8) * Math.min(narrow ? 62 : 77,
    (width - 65) / Math.max(2, spanX + 1.6), height * .54 / Math.max(2, spanY * .70 + 2));
}
const coordinates = key => key.split('.');
const horizontal = edge => edge === 'north' || edge === 'south';

export function setRoomEdge(plan, id, edge, value) {
  const key = id + '.' + edge;
  for (const member of SHARED_EDGES.find(group => group.includes(key)) ?? [key]) {
    const [room, boundary] = coordinates(member);
    plan.rooms[room][boundary] = value;
  }
}

export function fieldBounds(field) {
  if (field === 'facing') return {min: 0, max: 3};
  if (['x','y','at','west','north','east','south','rollerX','rollerY','dirtyX','returnX'].includes(field)) return {min: -300, max: 300};
  if (field === 'pickupOffsetX') return {min: -15, max: 15};
  const mayBeZero = ['height','minimumGap','beltTop','loadFromWest'].includes(field);
  return {min: mayBeZero ? 0 : .10, max: 30};
}

export function validate(plan, baseline) {
  const {intercomSlides, ...floor} = plan;
  if (intercomSlides !== undefined) {
    const ids = ['lobby','dispatch','security','conveyor','theatre','shipping','pipes','weaving','brewery','cortex'];
    const keys = new Set(['factory','compact'].flatMap(layout =>
      ids.slice(0, layout === 'compact' ? 6 : ids.length).map(id => layout + '.intercom.' + id)));
    if (!intercomSlides || typeof intercomSlides !== 'object' || Array.isArray(intercomSlides) ||
        Object.entries(intercomSlides).some(([key,value]) => !keys.has(key) || !Number.isFinite(value) || Math.abs(value) > 300))
      throw Error('Invalid intercom wall positions');
  }
  function check(value, template, path = '') {
    if (typeof template === 'object') {
      if (!value || typeof value !== 'object' || Array.isArray(value) ||
          Object.keys(value).length !== Object.keys(template).length) throw Error('Invalid fields at ' + (path || 'plan'));
      for (const key of Object.keys(template)) check(value[key], template[key], path ? path + '.' + key : key);
    } else if (typeof template === 'number') {
      const field = path.split('.').at(-1);
      if (field === 'facing') {
        if (![0,1,2,3].includes(value)) throw Error('Invalid working face at ' + path);
        return;
      }
      const {min,max} = fieldBounds(field);
      if (!Number.isFinite(value) || value < min || value > max) {
        throw Error('Out of range at ' + path);
      }
    } else if (value !== template) throw Error('Unsupported plan schema');
  }
  check(floor, baseline);
  for (const [id, room] of Object.entries(plan.rooms)) {
    if (size(room).some(dimension => dimension < 4)) throw Error(rooms[id] + ' needs at least 4 m per side');
  }
  for (const group of SHARED_EDGES) {
    const values = group.map(member => {
      const [room, edge] = coordinates(member);
      return plan.rooms[room][edge];
    });
    if (!values.every(value => value === values[0])) throw Error('Shared wall edges must coincide: ' + group.join(', '));
  }
  return plan;
}

function samePlan(a, b) {
  if (b === null || typeof b !== 'object') return a === b;
  return a !== null && typeof a === 'object' && !Array.isArray(a) &&
    Object.keys(a).length === Object.keys(b).length && Object.keys(b).every(key => samePlan(a[key], b[key]));
}

// Recognize shipped presets independently of JSON key order.
export function isStockProposal(plan, baseline) {
  if (baseline && samePlan(plan,previousConveyorFloor(baseline))) return true;
  if (samePlan(plan, squareStock) || samePlan(plan, legacySeed)) return true;
  const firstCentres = {wash:[1.5,29],drive:[25.5,29],press:[25.5,13],rack:[29,10.25],
    bridge:[11.5,29],supervisor:[18.6,14.1],fit:[32.6,16.5]};
  const first = structuredClone(legacySeed);
  for (const [id,[x,y]] of Object.entries(firstCentres)) Object.assign(first.objects[id],{x,y});
  return samePlan(plan, first);
}

export function readPlan(plan, baseline) {
  if (plan?.schema === baseline.schema) return validate(plan, baseline);
  const fromV1 = plan?.schema === legacySeed.schema;
  if (!fromV1 && plan?.schema !== 'loopforge.level-design-studio/2') throw Error('Unsupported plan schema');
  const template = structuredClone(fromV1 ? legacySeed : baseline);
  const added = ['prepA','prepB','ready','discard'];
  for (const id of added) delete template.objects[id];
  for (const field of ['rollerX','rollerY','dirtyX','returnX']) if (template.infeed) delete template.infeed[field];
  if (!fromV1) template.schema = plan.schema;
  const previous = validate(plan,template);
  const revised = structuredClone(previous);
  revised.schema = baseline.schema;
  revised.infeed = {...baseline.infeed,...previous.infeed};
  for (const id of added) revised.objects[id] = structuredClone(baseline.objects[id]);
  // Translate only untouched first-demo defaults. The saved JSON is left in storage.
  if (!fromV1) {
    const stock = {
      intake:{x:1.3,y:4.7,w:2.6,h:2.4,height:1.5},
      wash:{x:4.5,y:10.25,w:3,h:1.8,height:2.25},
      fit:{x:5.2,y:14.6,w:1.8,h:1.4,height:.8},
      intakeControl:{x:1.85,y:0,w:.8,h:.42,depth:1.35,facing:1},
      washControl:{x:1.25,y:-1.17,w:.85,h:.46,depth:1.45,facing:0},
    };
    for (const [category,ids] of [['objects',['intake','wash','fit']],['controls',['intakeControl','washControl']]]) {
      for (const id of ids) if (samePlan(previous[category][id],stock[id])) revised[category][id] = structuredClone(baseline[category][id]);
    }
  }
  return validate(revised,baseline);
}

function getDoor(plan, id) {
  const [, room, edge, offset = 0] = doors[id];
  const bounds = plan.rooms[room];
  const {at, width} = plan.doors[id];
  const fixed = bounds[edge] + offset;
  const across = horizontal(edge);
  return {id, across, fixed, at, width, p: across ? [at, fixed] : [fixed, at],
    min: across ? bounds.west : bounds.north, max: across ? bounds.east : bounds.south};
}

export function getObject(plan, id) {
  const object = plan.objects[id];
  if (id !== 'truck') return object;
  const door = getDoor(plan, 'unload');
  return {...object, x: door.fixed + object.x, y: door.at + object.y};
}

export function getControl(plan, id) {
  const [, host] = controls[id];
  const {x, y} = getObject(plan, host);
  const c = plan.controls[id];
  const face = [[0,-1],[1,0],[0,1],[-1,0]][c.facing];
  const p = [x + c.x, y + c.y];
  const half = (face[0] ? c.w : c.h) / 2;
  const working = plus(p, face[0] * half, face[1] * half);
  const foot = plus(working, face[0] * c.depth * 0.66, face[1] * c.depth * 0.66);
  const approach = rect(plus(working, face[0] * c.depth / 2, face[1] * c.depth / 2),
    face[0] ? c.depth : Math.max(c.w, 0.9), face[1] ? c.depth : Math.max(c.h, 0.9));
  return {...c, p, foot, working, approach, face};
}

function wallPieces(plan, apertures) {
  const segments = [];
  for (const [id, room] of Object.entries(plan.rooms)) {
    for (const edge of ['north', 'south', 'west', 'east']) {
      const across = horizontal(edge);
      let [min, max] = across ? [room.west, room.east] : [room.north, room.south];
      if (id === 'security' && edge === 'north') max = plan.rooms.theatre.east;
      if (id === 'security' && edge === 'east') min = plan.rooms.theatre.north;
      const fixed = room[edge];
      const cuts = Object.values(apertures).filter(door => door.across === across && door.fixed === fixed)
        .map(door => [door.at - door.width / 2, door.at + door.width / 2]).sort((a, b) => a[0] - b[0]);
      const point = at => across ? [at, fixed] : [fixed, at];
      let start = min;
      const add = end => { if (end > start) segments.push({id, edge, a: point(start), b: point(end)}); };
      for (const [from, to] of cuts) {
        if (to <= start || from >= max) continue;
        add(Math.max(start, from));
        start = Math.max(start, to);
      }
      add(max);
    }
  }
  const {north, east} = plan.rooms.theatre;
  const securityNorth = plan.rooms.security.north;
  segments.push({id:'theatre',edge:'east',a:[east,securityNorth],b:[east,north]});
  const boom = apertures.inspection;
  const security = plan.rooms.security;
  for (const [lo, hi] of [[security.west, boom.at - boom.width / 2], [boom.at + boom.width / 2, security.east]]) {
    if (hi > lo) segments.push({id: 'security', edge: 'boom', a: [lo, boom.fixed], b: [hi, boom.fixed]});
  }
  return segments;
}

export function sample(path, metres) {
  let remaining = Math.max(0, metres);
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1];
    const q = path[i];
    const d = distance(p, q);
    if (d === 0) continue;
    const heading = [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
    if (remaining <= d || i === path.length - 1) return {
      p: plus(p, heading[0] * Math.min(d, remaining), heading[1] * Math.min(d, remaining)), heading,
    };
    remaining -= d;
  }
  return {p: path.at(-1), heading: [0, 1]};
}

function handInfeed(plan, intake, wash) {
  const {pickupOffsetX, deckLength, deckWidth, loadFromWest, stanceClearance} = plan.infeed;
  const intakeFace = intake.y + intake.h / 2;
  const y = plan.infeed.rollerY ?? wash.y;
  const x = plan.infeed.rollerX ?? wash.x - wash.w / 2 - deckLength;
  const deck = {x, y: y - deckWidth / 2, w: deckLength, h: deckWidth};
  const edge = deck.x + deckLength;
  const pickupX = intake.x + pickupOffsetX;
  const loadX = deck.x + loadFromWest;
  const pickup = [pickupX, intakeFace + stanceClearance];
  const load = [loadX, deck.y - stanceClearance];
  const trayPickup = [pickupX, intakeFace - Math.min(TRAY_LIP_INSET, intake.h / 2)];
  const trayDeposit = [loadX, deck.y + Math.min(TRAY_LIP_INSET, deckWidth / 2)];
  const advance = [trayDeposit, [loadX,y], [edge,y]];
  return {deck, intakeFace, pickup, load, trayPickup, trayDeposit, advance, carry: [pickup, load],
    firstRoller: [deck.x,y], deckEnd: [edge,y], faceGap: deck.y - intakeFace,
    stanceClearance, dirty: plan.infeed.dirtyX ?? wash.x, clean: plan.infeed.returnX ?? wash.x};
}

function straight(from, to) {
  const metres = distance(from, to);
  if (metres <= GEOMETRY_TOLERANCE) return [];
  const heading = to.map((n,i) => (n - from[i]) / metres);
  return [{from, to, metres, pose: m => ({p: plus(from, heading[0]*m, heading[1]*m), heading})}];
}

export function beltPose(belt, metres) {
  let remaining = Math.max(0, metres);
  for (const part of belt.parts) {
    if (remaining <= part.metres) return part.pose(remaining);
    remaining -= part.metres;
  }
  const last = belt.parts.at(-1);
  return last ? last.pose(last.metres) : {p: belt.start, heading: [1,0]};
}

function conveyor(infeed, press, rack, drive) {
  const radius = TURN_RADIUS;
  const y = infeed.firstRoller[1];
  const entry = [press.x - radius,y];
  const exit = [press.x,y - radius];
  const center = [entry[0], exit[1]];
  const straightStart = infeed.deckEnd;
  const pressFace = [press.x, press.y + press.h / 2];
  const pressCenter = [press.x, press.y];
  const pressLead = exit[1] - pressFace[1];
  const straightLength = entry[0] - straightStart[0];
  const fits = straightLength >= -GEOMETRY_TOLERANCE && pressLead >= -GEOMETRY_TOLERANCE;
  const bend = {from: entry, to: exit, center, radius, metres: Math.PI * radius / 2, pose(m) {
    const a = m / radius;
    return {p: plus(center, radius * Math.sin(a), radius * Math.cos(a)), heading: [Math.cos(a), -Math.sin(a)]};
  }};
  const approach = [...straight(straightStart,entry), bend, ...straight(exit,pressFace)];
  const groups = [
    {parts: fits ? approach : [], hosts: ['press']},
    {parts: [...straight(pressFace,pressCenter), ...straight(pressCenter,[press.x,rack.y]),
      ...straight([press.x,rack.y],[rack.x,rack.y])], hosts: ['press','rack']},
  ];
  const parts = [...straight(infeed.firstRoller,infeed.deckEnd), ...groups.flatMap(group => group.parts)];
  const couplingX = drive.x;
  const beltEdge = y + BELT_HALF_WIDTH;
  const driveFace = drive.y - drive.h / 2;
  const gap = driveFace - beltEdge;
  const beforeTurn = entry[0] - couplingX;
  const onStraight = couplingX - GUARD_WIDTH / 2 >= straightStart[0] - GEOMETRY_TOLERANCE &&
    beforeTurn >= GUARD_WIDTH / 2 - GEOMETRY_TOLERANCE;
  const attached = fits && onStraight && gap >= MIN_SHAFT_GAP - GEOMETRY_TOLERANCE &&
    gap <= MAX_SHAFT_GAP + GEOMETRY_TOLERANCE && drive.w >= GUARD_WIDTH;
  const coupling = {x: couplingX, beltEdge, driveFace, gap, beforeTurn, onStraight, attached,
    guard: attached ? rect([couplingX,(beltEdge + driveFace) / 2], GUARD_WIDTH, gap) : null};
  const turnStart = entry[0] - infeed.firstRoller[0];
  return {start: infeed.firstRoller, width: BELT_WIDTH, entry, exit, bend, fits, pressLead, coupling,
    straightStart, pressFace, groups, parts, turnStart, turnEnd: turnStart + bend.metres,
    total: parts.reduce((sum, part) => sum + part.metres, 0),
    press: turnStart + bend.metres + pressLead + (pressFace[1] - press.y)};
}

export function derive(plan, {truckRun = false} = {}) {
  const aperture = Object.fromEntries(Object.keys(doors).map(id => [id, getDoor(plan, id)]));
  const cp = Object.fromEntries(Object.keys(controls).filter(id => !truckRun || id !== 'intakeControl').map(id => [id, getControl(plan, id)]));
  const obj = Object.fromEntries(Object.keys(plan.objects).map(id => [id, getObject(plan,id)]));
  const at = id => [obj[id].x, obj[id].y];
  const {intake, wash, drive, press, rack, truck, bridge} = obj;
  const forge = plan.rooms.forge;
  const eastInside = forge.east - WALL_HALF_WIDTH;
  const southInside = forge.south - WALL_HALF_WIDTH;
  const rackEast = rack.x + rack.w / 2;
  const eastClearance = eastInside - rackEast;
  const landingNorth = bridge.y - bridge.h / 2 - bridge.northRun;
  const landingSouth = bridge.y + bridge.h / 2 + bridge.southRun;
  const bridgeWalk = [[bridge.x, landingNorth - bridge.northLanding / 2], [bridge.x, landingNorth],
    [bridge.x, bridge.y - bridge.h / 2], [bridge.x, bridge.y + bridge.h / 2],
    [bridge.x, landingSouth], [bridge.x, landingSouth + bridge.southLanding / 2]];
  const rackSlots = [-1, 0, 1].map(i => [rack.x, rack.y + i * rack.h / 3]);
  const truckEnd = [truck.x + truck.w / 2, truck.y];
  const intakeEnd = [intake.x - intake.w / 2, intake.y];
  const pickup = [rackEast + 0.85, rack.y - rack.h / 3];
  const infeed = handInfeed(plan, intake, wash);
  const belt = conveyor(infeed, press, rack, drive);
  belt.bridge = bridge.x - belt.start[0];
  const staffEntry = aperture.staffEntrance.p;
  const ld = aperture.lobbyDispatch.p;
  const ds = aperture.dispatchSecurity.p;
  const inspect = aperture.inspection.p;
  const gate = aperture.forgeGate.p;
  const staff = [plus(staffEntry, 0, 6), staffEntry, [staffEntry[0], ld[1]], ld,
    [ld[0] + (ds[0] - ld[0]) / 3, ld[1]], [ds[0] - (ds[0] - ld[0]) / 3, ds[1]], ds, [inspect[0], ds[1]], inspect,
    [gate[0], (inspect[1] + gate[1]) / 2], gate, plus(gate, 0, 3)];
  const pressFoot = cp.pressControl.foot;
  const driveFoot = plus(cp.driveControl.foot, -1.1, 0);
  const southLandingEdge = landingSouth + bridge.southLanding;
  const southClearance = southInside - southLandingEdge;
  const aisleY = southLandingEdge + southClearance / 2;
  const bridgeOut = [pressFoot, [pressFoot[0], bridgeWalk[0][1]], ...bridgeWalk,
    [bridge.x, aisleY], [driveFoot[0], aisleY], driveFoot];
  const sup = at('supervisor');
  const challenge = [pressFoot, [pressFoot[0], sup[1]], plus(sup, 1.05, 0)];
  const receive = id => {
    const o = obj[id];
    return [o.x - o.w / 2 - 0.87, o.y];
  };
  const contact = id => {
    const o = obj[id];
    return [o.x - o.w / 2 + 0.12, o.y];
  };
  const theatreReceive = receive('theatreReceive');
  const logisticsReceive = receive('logisticsReceive');
  const cradle = receive('cradle');
  const waiting = at('waiting');
  const theatreDoor = aperture.theatreDoor.p;
  const logisticsDoor = aperture.logisticsDoor.p;
  const south = aperture.southDoor.p;
  // Centre the outbound lane next to the inside wall, using the whole gap if it is narrower.
  const outboundX = eastInside - Math.max(0, Math.min(eastClearance, OUTBOUND_LANE_WIDTH)) / 2;
  const toDoor = door => [pickup, [outboundX, pickup[1]], [outboundX, door[1]], door];
  const toTheatre = [...toDoor(theatreDoor), [theatreReceive[0], theatreDoor[1]], theatreReceive];
  const toLogistics = [...toDoor(logisticsDoor), [logisticsReceive[0], logisticsDoor[1]], logisticsReceive];
  const clearTheatre = obj.theatreReceive.y + obj.theatreReceive.h / 2 + 1.35;
  const toCradle = [theatreReceive, [theatreReceive[0], clearTheatre], [cradle[0], clearTheatre], cradle];
  const toWait = [theatreReceive, [theatreReceive[0], waiting[1]], waiting];
  const conditioned = [cradle, [cradle[0], clearTheatre], [south[0], clearTheatre], south,
    [south[0], logisticsReceive[1] + 2.5], [logisticsReceive[0], logisticsReceive[1] + 2.5], logisticsReceive];
  const quota = aperture.quotaDoor.p;
  const allocation = [logisticsReceive, [logisticsReceive[0], logisticsReceive[1] + 3.75]];
  const toQuota = [...allocation, [quota[0] - 4, logisticsReceive[1] + 3.75],
    [quota[0] - 4, quota[1]], quota, plus(quota, 3, 0)];
  const toMuster = [...allocation, [at('muster')[0], allocation[1][1]], at('muster')];
  const headroom = bridge.underside - plan.vertical.beltTop - plan.vertical.loadedCarrier;
  return {
    truckRun, aperture, cp, obj, walls: wallPieces(plan, aperture), infeed, belt,
    rackSlots, bridgeWalk, pickup,
    headroom, truckEnd, intakeEnd, staff, bridgeOut, challenge, southLandingEdge, eastClearance, southClearance,
    toTheatre, toLogistics, toCradle, toWait, conditioned, toQuota, toMuster,
    theatreReceive, logisticsReceive, cradle, waiting,
    theatreSeat: contact('theatreReceive'), logisticsSeat: contact('logisticsReceive'), cradleSeat: contact('cradle'),
  };
}

export function rehearsal(d, id, destination) {
  const steps = [];
  const add = (label, path, speed, options = {}) => {
    const start = steps.at(-1)?.end ?? 0;
    const metres = length(path);
    steps.push({label, path, speed, start, metres, end: start + (options.hold ?? metres / speed), ...options});
  };
  const hold = (label, p, seconds, options) => add(label, [p], 1, {...options, hold: seconds});
  const shipment = ['direct', 'theatre', 'occupied'].includes(id);
  let actor = 'max';
  if (id === 'handload') {
    actor = 'sam';
    const {pickup, load, carry, trayPickup, trayDeposit, advance} = d.infeed;
    hold('sam lifts raw tray R–01 from the open Intake rails', pickup, LIFT_SECONDS,
      {manual: 'lift', marker: 'Pickup', heading: [0,-1], focus: trayPickup});
    add('sam carries R–01 across the open floor', carry, CARRY,
      {manual: 'carry', marker: 'Carry'});
    hold('sam sets R–01 on the near lip and lets go', load, PLACE_SECONDS,
      {manual: 'place', marker: 'Load', heading: [0,1], focus: trayDeposit});
    hold('The powered rollers take R–01 east past the loading deck', load, length(advance) / BELT + .35,
      {manual: 'advance', marker: 'Clears first rollers', heading: [0,1]});
  } else if (id === 'staff') {
    actor = 'ed';
    add('Yard → Lobby → Dispatch → Security → Forge', d.staff, WALK);
  } else if (id === 'bridge') {
    const north = d.bridgeWalk[1];
    const south = d.bridgeWalk.at(-2);
    const upper = d.bridgeOut.slice(0, 4);
    const crossing = [north, ...d.bridgeWalk.slice(2, 5)];
    const lower = [south, ...d.bridgeOut.slice(7)];
    add('Leave the Press working face', upper, WALK);
    add('Cross above the running carrier', crossing, SAFETY_PACE, {bridge: true});
    add('Reach kit at the Belt control', lower, WALK, {focus: d.cp.driveControl.foot});
    hold('Confer with kit', lower.at(-1), 2, {focus: d.cp.driveControl.foot, heading: [1,0]});
    add('Return to the footbridge', [...lower].reverse(), WALK);
    add('Return across the running belt', [...crossing].reverse(), SAFETY_PACE, {bridge: true});
    add('Resume at the Press', [...upper].reverse(), WALK);
  } else if (id === 'intro') {
    actor = 'lou';
    hold('lou · “Three.” All three remain in their rack slots.', plus(d.pickup, 0, 1.3), 6, {focus: d.rackSlots[1]});
  } else if (shipment) {
    actor = 'mae';
    hold('mae lifts C–01 from the press rack', d.pickup, 2, {focus: d.rackSlots[0], deposit: d.rackSlots[0], pickup: true, heading: [-1, 0]});
    const first = id === 'direct' ? d.toLogistics : d.toTheatre;
    const stop = first.at(-1);
    add(id === 'direct' ? 'Carry through the lower east door' : 'Carry through the upper east door', first, CARRY,
      {carry: true, focus: stop, sample: true});
    if (id === 'occupied') {
      hold('jo checks C–01 at Theatre · cradle occupied', stop, 2.5,
        {handoff: true, carry: true, focus: stop, heading: [1, 0]});
      const waitingView = plus(d.waiting, (d.cradle[0]-d.waiting[0])*.33, (d.cradle[1]-d.waiting[1])*.48);
      add('Carry to the marked waiting bay', d.toWait, CARRY, {carry: true, focus: waitingView, mark: d.waiting});
      hold('Wait with C–01 in arms · cradle stays occupied', d.waiting, 5, {carry: true, focus: waitingView, mark: d.waiting});
    } else {
      hold(id === 'direct' ? 'ben receives C–01 at Logistics' : 'jo receives C–01 at Theatre',
        stop, 2.5, {handoff: true, deposit: id === 'direct' ? d.logisticsSeat : d.theatreSeat,
          focus: stop, heading: [1, 0]});
      if (id === 'theatre') {
        add('Deliver C–01 to the conditioning cradle', d.toCradle, CARRY, {carry: true, focus: d.cradle});
        hold('Seat C–01 · conditioning time in this study', d.cradle, 6, {deposit: d.cradleSeat, handoff: true, focus: d.cradle, heading: [1, 0]});
        add('Lift C–01 and carry south to Logistics', d.conditioned, CARRY,
          {carry: true, focus: d.logisticsReceive, sample: true});
        hold('ben receives C–01 at Logistics', d.logisticsReceive, 2.5, {handoff: true, deposit: d.logisticsSeat, focus: d.logisticsReceive, heading: [1, 0]});
      }
      const dock = destination === 'quota' ? d.toQuota : d.toMuster;
      add(destination === 'quota' ? 'Allocate to quota dock' : 'Allocate to retained muster', dock, CARRY,
        {carry: true, focus: dock.at(-1), sample: true});
      hold('Set C–01 at allocation point', dock.at(-1), 2.5, {
        deposit: plus(dock.at(-1), .73, .16), transfer: true, focus: dock.at(-1), allocation: true, heading: [1, 0],
      });
    }
  } else {
    const supervisor = d.obj.supervisor;
    const rack = d.obj.rack;
    const focus = [(supervisor.x + rack.x) / 2, (supervisor.y + rack.y) / 2 + .22];
    hold('STILETTO orders a restart with the guard open · max sees the open guard and knows the interlock rule',
      d.cp.pressControl.foot, 3, {focus, matched: true});
    const duration = Math.max(2, length(d.challenge) / WALK);
    if (id === 'challenge') {
      add('max leaves the Press to challenge the order', d.challenge, WALK, {focus, matched: true, hold: duration});
    } else {
      hold('max stays at the Press and tends the controls', d.cp.pressControl.foot, duration, {focus, matched: true, working: true});
    }
    hold(id === 'challenge' ? 'max puts his name behind the correction' : 'max leaves STILETTO to own the call',
      id === 'challenge' ? d.challenge.at(-1) : d.cp.pressControl.foot, 3, {focus, matched: true, working: id === 'work'});
  }
  return {id, actor, steps, shipment, duration: steps.at(-1).end, metres: steps.reduce((sum, step) => sum + step.metres, 0)};
}

export function frameAt(show, t, d) {
  const step = show.steps.find(s => t < s.end) ?? show.steps.at(-1);
  const elapsed = t - step.start;
  const point = sample(step.path, elapsed * step.speed);
  if (step.heading) point.heading = step.heading;
  const remain = step.focus ? distance(point.p,step.focus) : 0;
  const blend = step.sample ? Math.min(1, Math.max(0, (remain - 3.45) / 3.0)) : 0;
  let focus = step.focus ? step.focus.map((n,i) => n * (1 - blend) + point.p[i] * blend) : point.p;
  let tray;
  if (step.manual) {
    const {trayPickup, trayDeposit, advance, load, pickup} = d.infeed;
    const progress = Math.max(0, Math.min(1, elapsed / (step.end - step.start)));
    const held = plus(point.p, 0, -.38);
    const mix = (a,b,n) => a.map((value,i) => value + (b[i]-value)*n);
    if (step.manual === 'lift') {
      tray = mix(trayPickup,held,Math.max(0,(progress-.20)/.80));
      focus = mix(trayPickup,pickup,.32);
    } else if (step.manual === 'carry') {
      tray = held;
      focus = point.p;
    } else if (step.manual === 'place') {
      tray = mix(held,trayDeposit,Math.min(1, progress / .70));
      focus = mix(load,trayDeposit,.50);
    } else {
      tray = sample(advance,elapsed * BELT).p;
      focus = mix(load,tray,Math.min(.75,.5 + progress*.35));
    }
  }
  let elevation = 0;
  if (step.bridge) {
    const {y, h, northRun, southRun, underside, slab} = d.obj.bridge;
    const north = y - h / 2;
    const south = y + h / 2;
    elevation = (underside + slab) * Math.max(0, Math.min(1,
      (point.p[1] - north + northRun) / northRun, (south + southRun - point.p[1]) / southRun));
  }
  let turnSubject;
  let turnBlend = 0;
  if (show.id === 'bridge') {
    const {turnStart, turnEnd} = d.belt;
    const lead = lineFrame(d,show,t).loads[0];
    if (lead) {
      turnBlend = Math.max(0,Math.min(1,(lead.metres-turnStart+.65)/.65,(turnEnd+.65-lead.metres)/.65));
      if (turnBlend) {
        turnSubject = lead.p;
        focus = focus.map((n,i) => n + (turnSubject[i]-n)*turnBlend/2);
        focus[1] += .55*turnBlend; // Keep the south working face in the bridge turn shot.
      }
    }
  }
  return {...point, step, elapsed, focus, elevation, tray, turnSubject, turnBlend};
}

const firstLoad = (belt, matched) => Math.max(0, belt.total - (matched ? 11.45 : 16));

export function turnTimes(belt) {
  return [belt.turnStart,(belt.turnStart + belt.turnEnd)/2,belt.turnEnd].map(m => (m - firstLoad(belt,false))/BELT);
}

export function crossingTime(belt, step) {
  return step.start + Math.abs(step.path[0][1] - belt.entry[1])/step.speed;
}

export function lineFrame(d, show, t) {
  const {belt} = d;
  const matched = ['challenge','work'].includes(show.id);
  const bridgeTake = show.id === 'bridge';
  const head = firstLoad(belt,matched);
  const complete = bridgeTake && head + BELT*t >= belt.total;
  const endpoint = bridgeTake || matched ? belt.total : belt.press;
  // Time a separate load to each deck crossing, using speed along the same route as the turn.
  const crossingLoads = show.steps.filter(step => step.bridge)
    .map(step => belt.bridge - BELT * crossingTime(belt,step));
  const starts = bridgeTake ? [head,...crossingLoads].sort((a,b) => b-a) :
    [head,Math.min(head-2.3,belt.total*.46),Math.min(head-4.6,belt.total*.16)];
  const loads = !belt.fits || ['intro','staff','handload'].includes(show.id) ? [] :
    starts.flatMap(initial => {
      const metres = initial + BELT*t;
      if (metres < 0 || metres >= endpoint) return [];
      return [{...beltPose(belt,metres), metres, state: metres < belt.press ? 'washed' : 'pressed'}];
    });
  return {loads, remaining: matched || (bridgeTake && !complete) ? 2 : 3};
}

function segmentDistance(p, a, b) {
  const dx = b[0]-a[0];
  const dy = b[1]-a[1];
  const squared = dx*dx + dy*dy;
  if (!squared) return distance(p,a);
  const projection = ((p[0]-a[0])*dx + (p[1]-a[1])*dy) / squared;
  const t = Math.max(0,Math.min(1,projection));
  return distance(p,plus(a,t*dx,t*dy));
}

function rectDistance(p, r) {
  return Math.hypot(Math.max(r.x-p[0],0,p[0]-r.x-r.w), Math.max(r.y-p[1],0,p[1]-r.y-r.h));
}

function overlap(a, b) {
  return a.x < b.x + b.w - GEOMETRY_TOLERANCE && a.x + a.w > b.x + GEOMETRY_TOLERANCE &&
    a.y < b.y + b.h - GEOMETRY_TOLERANCE && a.y + a.h > b.y + GEOMETRY_TOLERANCE;
}

function straightSurface({from,to}) {
  return rect([(from[0] + to[0]) / 2,(from[1] + to[1]) / 2],
    Math.abs(to[0] - from[0]) || BELT_WIDTH, Math.abs(to[1] - from[1]) || BELT_WIDTH);
}

function surfaceHits(part, box) {
  if (!part.radius) return overlap(straightSurface(part), box);
  // In the bend's southeast quadrant a rectangle spans every radius between its nearest and farthest corners.
  const [x,y] = part.center;
  const right = box.x + box.w - x;
  const bottom = box.y + box.h - y;
  return right > GEOMETRY_TOLERANCE && bottom > GEOMETRY_TOLERANCE &&
    Math.hypot(Math.max(0,box.x-x),Math.max(0,box.y-y)) < part.radius + BELT_HALF_WIDTH - GEOMETRY_TOLERANCE &&
    Math.hypot(right,bottom) > part.radius - BELT_HALF_WIDTH + GEOMETRY_TOLERANCE;
}

function surfaceDistance(part, p) {
  if (!part.radius) return rectDistance(p,straightSurface(part));
  const [x,y] = part.center;
  const inner = part.radius - BELT_HALF_WIDTH;
  const outer = part.radius + BELT_HALF_WIDTH;
  if (p[0] >= x && p[1] >= y) {
    const radial = distance(p,part.center);
    return Math.max(inner - radial, radial - outer, 0);
  }
  return Math.min(segmentDistance(p,[x+inner,y],[x+outer,y]), segmentDistance(p,[x,y+inner],[x,y+outer]));
}

export function carrierFootprint({p,heading: [dx,dy]}) {
  return [-1,1].flatMap(along => [-1,1].map(across =>
    plus(p, along*dx*TRAY_HALF_LENGTH - across*dy*BELT_HALF_WIDTH,
      along*dy*TRAY_HALF_LENGTH + across*dx*BELT_HALF_WIDTH)));
}

const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);

function hull(points) {
  const sorted = points.sort((a,b) => a[0]-b[0] || a[1]-b[1]);
  const half = sequence => {
    const edge = [];
    for (const p of sequence) {
      while (edge.length >= 2 && cross(edge.at(-2),edge.at(-1),p) <= 0) edge.pop();
      edge.push(p);
    }
    return edge.slice(0,-1);
  };
  return [...half(sorted),...half(sorted.reverse())];
}

function sweep(part) {
  // A half-degree chord underestimates a rotating corner by under 0.03 mm.
  const count = part.radius ? 180 : 1;
  const pad = part.radius ? .00003 : 0;
  const poses = Array.from({length: count + 1}, (_,i) => part.pose(part.metres*i/count));
  return poses.slice(1).map((next,i) => {
    const points = hull([...carrierFootprint(poses[i]), ...carrierFootprint(next)]);
    const edges = points.map((a,k) => [a,points[(k+1)%points.length]]);
    const axes = [[1,0],[0,1], ...edges.map(([a,b]) => {
      const metres = distance(a,b);
      return [(b[1]-a[1])/metres,(a[0]-b[0])/metres];
    })].map(([x,y]) => {
      const projections = points.map(p => p[0]*x + p[1]*y);
      return {x,y, min: Math.min(...projections)-pad, max: Math.max(...projections)+pad};
    });
    return {axes,edges,pad};
  });
}

function sweepHits(swept, box) {
  return swept.some(({axes}) => axes.every(({x,y,min,max}) => {
    const a = (box.x + (x < 0 ? box.w : 0))*x + (box.y + (y < 0 ? box.h : 0))*y;
    const b = a + Math.abs(x)*box.w + Math.abs(y)*box.h;
    return a < max - GEOMETRY_TOLERANCE && b > min + GEOMETRY_TOLERANCE;
  }));
}

function nearSweep(swept, p, margin) {
  return swept.some(({axes,edges,pad}) => {
    const [x,y] = axes;
    if (p[0]+margin <= x.min || p[0]-margin >= x.max || p[1]+margin <= y.min || p[1]-margin >= y.max) return false;
    return edges.every(([a,b]) => cross(a,b,p) >= 0) ||
      edges.some(([a,b]) => segmentDistance(p,a,b) + GEOMETRY_TOLERANCE < margin + pad);
  });
}

function samples(path, visit) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    const count = Math.max(1, Math.ceil(distance(a, b) / 0.12));
    for (let k = 0; k <= count; k++) visit(plus(a, (b[0] - a[0]) * k / count, (b[1] - a[1]) * k / count));
  }
}

// Floor-level walking clearance. The raised bridge is entered only at its two approaches.
export function floorClearance(d, {vision = false} = {}) {
  const walls = d.walls.map(({a,b}) => rect([(a[0]+b[0])/2,(a[1]+b[1])/2],
    Math.abs(a[0]-b[0])+2*WALL_HALF_WIDTH, Math.abs(a[1]-b[1])+2*WALL_HALF_WIDTH));
  const solids = Object.entries(d.obj)
    .filter(([id]) => !['bridge','waiting','muster','supervisor'].includes(id))
    .map(([,o]) => rect([o.x,o.y],o.w,o.h));
  const panels = Object.values(d.cp).map(c => rect(c.p,c.w,c.h));
  const {bridge} = d.obj;
  const north = d.bridgeWalk[1][1]-bridge.northLanding;
  const south = d.southLandingEdge;
  const runway = rect([bridge.x,(north+south)/2],bridge.w,south-north);
  const boxes = [...walls,...solids,...panels,d.infeed.deck,runway];
  if (d.belt.coupling.guard) boxes.push(d.belt.coupling.guard);
  if (vision) {
    const occluders = vision==='elevated' ? [...walls,...solids] : [...walls,...solids,rect([bridge.x,bridge.y],bridge.w,bridge.h)];
    return p => Math.min(...occluders.map(box => rectDistance(p,box)));
  }
  return p => Math.min(...boxes.map(box => rectDistance(p,box)),
    ...d.belt.parts.map(part => surfaceDistance(part,p)));
}

export function walkingClearance(d,p) {
  return floorClearance(d)(p);
}

export function conflicts(plan, d = derive(plan), {handload=false} = {}) {
  const found = new Set();
  const issues = message => found.add(message);
  const wallRects = d.walls.map(w => ({
    name: rooms[w.id] + ' wall', x: Math.min(w.a[0], w.b[0]) - WALL_HALF_WIDTH,
    y: Math.min(w.a[1], w.b[1]) - WALL_HALF_WIDTH,
    w: Math.abs(w.a[0] - w.b[0]) + 2 * WALL_HALF_WIDTH, h: Math.abs(w.a[1] - w.b[1]) + 2 * WALL_HALF_WIDTH,
  }));
  const fixtures = Object.entries(d.obj).filter(([id]) => !['bridge', 'waiting', 'muster', 'supervisor'].includes(id))
    .map(([id, o]) => ({...rect([o.x, o.y], o.w, o.h), name: objects[id]}));
  const consoles = Object.entries(d.cp).map(([id, c]) => ({...rect(c.p, c.w, c.h), name: controls[id][0]}));
  const blockers = [...wallRects, ...fixtures, ...consoles];
  const deck = {...d.infeed.deck, name: 'First roller deck'};
  const {belt} = d;
  const {coupling} = belt;
  const rollerParts = belt.groups.flatMap(group => group.parts);
  const swept = belt.groups.map(({parts,hosts}) => ({parts,hosts, envelope: parts.flatMap(sweep)}));
  const nearBelt = (p, margin) => rectDistance(p,deck) + GEOMETRY_TOLERANCE < margin ||
    rollerParts.some(part => surfaceDistance(part,p) + GEOMETRY_TOLERANCE < margin) ||
    swept.some(({envelope}) => nearSweep(envelope,p,margin));
  if (!belt.fits || belt.pressLead < TRAY_HALF_LENGTH - GEOMETRY_TOLERANCE)
    issues('Rollers and Press need room for the tangent 2 m turn and a straight carrier lead into the Press');
  if (!coupling.onStraight)
    issues('Belt drive shaft must meet the south rail on the straight, west of the bend');
  if (!coupling.attached && coupling.onStraight && belt.fits)
    issues('Belt drive housing must leave a 0.10–0.35 m gap for its guarded shaft at the south rail');
  if (coupling.guard) {
    const hit = blockers.find(r => overlap(r,coupling.guard));
    if (hit) issues('Belt drive shaft is obstructed by ' + hit.name);
    blockers.push({...coupling.guard, name: 'Belt drive shaft'});
  }
  const driveControl = d.cp.driveControl;
  const drive = d.obj.drive;
  const controlGap = driveControl.p[1] - driveControl.h/2 - (drive.y + drive.h/2);
  if (driveControl.facing !== 2 || controlGap < -GEOMETRY_TOLERANCE || controlGap > .20 ||
      Math.abs(driveControl.p[0]-drive.x) + driveControl.w/2 > drive.w/2 + GEOMETRY_TOLERANCE)
    issues('Put the Belt control and kit on the housing’s south working face');
  if (d.truckRun) {
    const {intake,wash,prepA,prepB} = d.obj;
    const valve = d.cp.washControl;
    if (intake.w<1.76 || intake.h<1.58) issues('Allow space for four shelf footprints with two tiers each');
    if ([prepA,prepB].some(bench => bench.w<.95 || bench.h<.70))
      issues('Both prep benches need a full working surface');
    if (wash.w<4.04 || wash.h<.92) issues('Allow space for three independent Wash bays');
    const gap = wash.y-wash.h/2-(valve.p[1]+valve.h/2);
    if (valve.facing !== 0 || gap < -GEOMETRY_TOLERANCE || gap > .20 ||
        Math.abs(valve.p[0]-wash.x)+valve.w/2 > wash.w/2+GEOMETRY_TOLERANCE)
      issues('Put the Wash valve on the north rim, facing the operating apron');
  }
  for (const door of Object.values(d.aperture)) {
    if (door.at - door.width / 2 < door.min || door.at + door.width / 2 > door.max) issues(doors[door.id][0] + ' extends past its wall');
  }
  if (distance(d.truckEnd, d.aperture.unload.p) > 0.05) issues('Truck bed and shutter are out of alignment');
  const home = {theatreReceive: 'theatre', cradle: 'theatre', waiting: 'theatre',
    logisticsReceive: 'logistics', muster: 'logistics'};
  for (const [id, o] of Object.entries(d.obj)) {
    if (id === 'truck') continue;
    const bounds = plan.rooms[home[id] ?? 'forge'];
    if (o.x - (o.w ?? 0) / 2 < bounds.west || o.x + (o.w ?? 0) / 2 > bounds.east ||
        o.y - (o.h ?? 0) / 2 < bounds.north || o.y + (o.h ?? 0) / 2 > bounds.south) {
      issues(objects[id] + ' extends outside ' + rooms[home[id] ?? 'forge']);
    }
  }
  for (const [id, c] of Object.entries(d.cp)) {
    const other = [...blockers,deck].filter(r => r.name !== controls[id][0]);
    const collision = other.find(r => overlap(c.approach,r));
    if (collision) issues(controls[id][0] + ' approach hits ' + collision.name);
    if (rollerParts.some(part => surfaceHits(part,c.approach)) ||
        swept.some(({envelope}) => sweepHits(envelope,c.approach)) ||
        nearBelt(c.foot,HUMAN_RADIUS)) issues(controls[id][0] + ' approach overlaps the moving belt');
  }
  const {bridge} = d.obj;
  const south = d.bridgeWalk.at(-2)[1] + bridge.southLanding;
  const north = d.bridgeWalk[1][1] - bridge.northLanding;
  const runway = rect([bridge.x, (south + north) / 2], bridge.w, south - north);
  const obstruction = [...blockers,deck].find(r => overlap(runway,r));
  if (obstruction) issues('Bridge stair or landing hits ' + obstruction.name);
  if (bridge.w < 1.2 || Math.min(bridge.northLanding, bridge.southLanding) < 1.2) issues('Bridge or landing is narrower/shallower than the 1.20 m study minimum');
  if (d.southClearance + GEOMETRY_TOLERANCE < MIN_SERVICE_AISLE) issues('South service aisle needs 1.20 m clear beyond the bridge landing');
  if (d.eastClearance + GEOMETRY_TOLERANCE < 2 * LOAD_RADIUS) issues('East rack aisle is too narrow for the loaded carrier');
  if ((bridge.underside + bridge.slab) / Math.min(bridge.northRun, bridge.southRun) > 1) issues('Bridge stair pitch exceeds the 45° study limit');
  if (d.headroom + 1e-8 < plan.vertical.minimumGap) issues('Loaded carrier fails the bridge clearance allowance');
  if (plan.rooms.theatre.north <= plan.rooms.security.north ||
      plan.rooms.theatre.north >= plan.rooms.security.south) issues('Theatre north wall no longer aligns with the Security wing');
  const bridgeWest = bridge.x - bridge.w / 2;
  const bridgeEast = bridge.x + bridge.w / 2;
  if (bridgeWest < belt.straightStart[0] - GEOMETRY_TOLERANCE || bridgeEast > belt.entry[0] + GEOMETRY_TOLERANCE ||
      Math.abs(belt.entry[1] - bridge.y) + BELT_HALF_WIDTH > bridge.h / 2 + GEOMETRY_TOLERANCE) {
    issues('Belt crossing misses the bridge deck or overlaps a stair');
  }
  const stairsAndLandings = [
    {x:bridgeWest,y:north,w:bridge.w,h:bridge.y-bridge.h/2-north},
    {x:bridgeWest,y:bridge.y+bridge.h/2,w:bridge.w,h:south-bridge.y-bridge.h/2},
  ];
  if (stairsAndLandings.some(area => rollerParts.some(part => surfaceHits(part,area)) ||
      swept.some(({envelope}) => sweepHits(envelope,area))))
    issues('Powered belt or loaded carrier obstructs a bridge stair or landing');
  const deckHit = blockers.find(r => overlap(deck,r));
  if (deckHit) issues('First roller deck intersects ' + deckHit.name);
  const crew = [...Object.entries(d.cp).map(([id,c]) => [controls[id][2],c.foot]),
    ['STILETTO',[d.obj.supervisor.x,d.obj.supervisor.y]],
    ['jo',plus([d.obj.theatreReceive.x,d.obj.theatreReceive.y],.29,1.28)],
    ['ben',plus([d.obj.logisticsReceive.x,d.obj.logisticsReceive.y],.3,-1.28)]];
  for (const {parts,hosts,envelope} of swept) {
    for (const r of blockers) {
      if (hosts.some(id => r.name === objects[id])) continue;
      if (parts.some(part => surfaceHits(part,r))) issues('Powered belt intersects ' + r.name);
      else if (sweepHits(envelope,r)) issues('Loaded carrier sweep intersects ' + r.name);
    }
  }
  for (const [name,p] of crew) {
    if (nearBelt(p,HUMAN_RADIUS)) issues(name + ' stands within reach of the moving belt or loaded carrier');
    if (coupling.guard && rectDistance(p,coupling.guard) + GEOMETRY_TOLERANCE < HUMAN_RADIUS)
      issues(name + ' stands too close to the Belt drive shaft');
  }
  if (d.infeed.dirty <= d.belt.start[0]+TRAY_HALF_LENGTH || d.infeed.clean <= d.infeed.dirty+.96 ||
      d.infeed.clean >= d.obj.bridge.x-d.obj.bridge.w/2-.5) issues('Set dirty pickup then clean re-entry on the first straight before the bridge');
  for (const [i,a] of fixtures.entries()) {
    const hit = fixtures.slice(i+1).find(b => overlap(a,b));
    if (hit && ['prepA','prepB','ready','discard','wash'].some(id => [a.name,hit.name].includes(objects[id]))) {
      issues(a.name + ' overlaps ' + hit.name);
    }
  }
  const {intake} = d.obj;
  const {pickupOffsetX, deckWidth, deckLength, loadFromWest, stanceClearance} = plan.infeed;
  const {carry, trayPickup, trayDeposit, faceGap, advance} = d.infeed;
  if (handload && (Math.abs(pickupOffsetX) + TRAY_HALF_LENGTH > intake.w / 2 || intake.h < 2 * TRAY_LIP_INSET))
    issues('Raw tray needs a full pickup surface on the Intake rails');
  if (loadFromWest < TRAY_HALF_LENGTH || loadFromWest + TRAY_HALF_LENGTH > deckLength ||
      deckWidth < 2 * BELT_HALF_WIDTH)
    issues('Raw tray needs a full roller deck surface at the load mark');
  if (handload && (stanceClearance < LOAD_RADIUS || faceGap < 2 * stanceClearance ||
      distance(carry[0],trayPickup) > HAND_REACH || distance(carry[1],trayDeposit) > HAND_REACH))
    issues('Hand-load needs clear floor and both tray surfaces within reach');
  const stairFootprint = rect([bridge.x, (d.bridgeWalk[1][1] + d.bridgeWalk.at(-2)[1]) / 2],
    bridge.w, d.bridgeWalk.at(-2)[1] - d.bridgeWalk[1][1]);
  if (handload) samples(carry, p => {
    const hit = blockers.find(r => rectDistance(p,r) + GEOMETRY_TOLERANCE < LOAD_RADIUS);
    if (hit) issues('Hand-carry route is obstructed by ' + hit.name);
    if (rectDistance(p,stairFootprint) < LOAD_RADIUS) issues('Hand-carry route intersects the bridge stairs');
    if (nearBelt(p,LOAD_RADIUS)) issues('Hand-carry route crosses the moving belt');
  });
  // The deposit and first powered motion deliberately contact the deck.
  samples(advance, p => {
    const hit = blockers.find(r => rectDistance(p,r) < TRAY_HALF_LENGTH);
    if (hit) issues('Raw tray advance is obstructed by ' + hit.name);
  });
  const routes = {
    'Staff walk': [d.staff], 'Bridge walk': [d.bridgeOut], 'Challenge walk': [d.challenge],
    'Direct shipment': [d.toLogistics], 'Scheduled shipment': [d.toTheatre, d.toCradle, d.conditioned],
    'Occupied cradle': [d.toTheatre, d.toWait], 'Quota allocation': [d.toQuota], 'Retained allocation': [d.toMuster],
  };
  for (const [index, [label, paths]] of Object.entries(routes).entries()) {
    const margin = index < 3 ? HUMAN_RADIUS : LOAD_RADIUS;
    for (const path of paths) samples(path, p => {
      const hit = blockers.find(r => rectDistance(p,r) + GEOMETRY_TOLERANCE < margin);
      if (hit) issues(label + ' is obstructed by ' + hit.name);
      if (index === 1 && distance(p,driveControl.foot) + GEOMETRY_TOLERANCE < 2*HUMAN_RADIUS)
        issues('Bridge walk crowds kit at the Belt control');
      if (nearBelt(p,margin) &&
          !(index === 1 && Math.abs(p[0] - bridge.x) < bridge.w / 2 &&
            Math.abs(p[1] - bridge.y) < bridge.h / 2)) issues(label + ' crosses the moving belt at floor level');
    });
  }
  return [...found];
}
