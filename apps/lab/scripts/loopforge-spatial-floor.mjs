// Generates the app spatial modules from the single canonical factory geometry.
// Absolute geometry (zones, portals, shell, fixtures, anchors) comes only from
// approved-factory.json. Authored placement intent (work areas, construction reserves,
// aisles, equipment study, staging) is declared once here as fractions of each room and
// re-projected onto the canonical rects, so a refit can never leave stale tile bounds behind.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const canonical = JSON.parse(fs.readFileSync(path.join(here, '../lib/loopforge/spatial/approved-factory.json'), 'utf8'));
const OUT = path.join(here, '../lib/loopforge/spatial');
const T = 8; // tiles per metre, shared with the sprite bank

const pts = canonical.zones.flatMap(z => z.polygon).concat(canonical.galleries.flatMap(g => [[g.x, g.y], [g.x + g.w, g.y + g.h]]));
const OX = Math.min(...pts.map(p => p[0])), OY = Math.min(...pts.map(p => p[1]));
const tx = v => Math.round((v - OX) * T), ty = v => Math.round((v - OY) * T);
const rect = r => ({x: tx(r.x), y: ty(r.y), w: Math.round(r.w * T), h: Math.round(r.h * T)});
const bounds = poly => {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  return {x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)};
};
const zones = canonical.zones.map(z => ({id: z.id, name: z.name, short: z.short, number: z.number, kind: z.kind, rect: rect(bounds(z.polygon))}));
const zoneRect = id => zones.find(z => z.id === id).rect;
const W = Math.max(...zones.map(z => z.rect.x + z.rect.w).concat(canonical.galleries.map(g => tx(g.x + g.w))));
const H = Math.max(...zones.map(z => z.rect.y + z.rect.h).concat(canonical.galleries.map(g => ty(g.y + g.h))));

// Circulation: the approved Security concourse reaches each tech room through an aligned
// doorway pair across the pipe gallery; the pair is one navigable opening here.
const portal = id => canonical.portals.find(p => p.id === id);
const spanTiles = (a, b) => ({start: {x: tx(a[0]), y: ty(a[1])}, end: {x: tx(b[0]), y: ty(b[1])}});
const widthFor = kind => kind === 'freight' ? 16 : kind === 'wicket' ? 8 : 6;
const PORTALS = [];
const add = (id, a, b, s, e, width) => PORTALS.push({id, a, b, ...spanTiles(s, e), width});
for (const id of ['lobby-dispatch', 'dispatch-security', 'security-conveyor', 'dispatch-conveyor', 'security-theatre', 'forge-theatre', 'forge-logistics-freight', 'theatre-logistics-freight', 'theatre-logistics-wicket']) {
  const p = portal(id);
  const [a, b] = {
    'lobby-dispatch': ['lobby', 'dispatch'], 'dispatch-security': ['dispatch', 'security'],
    'security-conveyor': ['security', 'conveyor'], 'dispatch-conveyor': ['dispatch', 'conveyor'],
    'security-theatre': ['security', 'theatre'], 'forge-theatre': ['conveyor', 'theatre'],
    'forge-logistics-freight': ['conveyor', 'shipping'], 'theatre-logistics-freight': ['theatre', 'shipping'],
    'theatre-logistics-wicket': ['theatre', 'shipping'],
  }[id];
  add(id, a, b, p.span[0], p.span[1], id === 'security-theatre' ? 8 : widthFor(p.kind));
}
for (const room of ['weaving', 'brewery', 'cortex']) {
  const outer = portal(`security-${room}`), inner = portal(`${room}-inner`);
  add(`security-${room}`, 'security', room, outer.span[0], inner.span[1], 6);
}

// Shell outline: trace the union of room floors and galleries at tile resolution.
const covered = new Set();
const fill = r => {for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) covered.add(y * W + x);};
zones.forEach(z => fill(z.rect));
canonical.galleries.forEach(g => fill(rect(g)));
const edges = new Map();
const edge = (x1, y1, x2, y2) => edges.set(`${x1},${y1}`, [x2, y2]);
for (const key of covered) {
  const x = key % W, y = Math.floor(key / W);
  if (!covered.has(key - W)) edge(x, y, x + 1, y);
  if (!covered.has(key + 1) || x === W - 1) edge(x + 1, y, x + 1, y + 1);
  if (!covered.has(key + W)) edge(x + 1, y + 1, x, y + 1);
  if (!covered.has(key - 1) || x === 0) edge(x, y + 1, x, y);
}
const loops = [];
const seen = new Set();
for (const start of edges.keys()) {
  if (seen.has(start)) continue;
  const loop = [];
  let cursor = start;
  do {
    seen.add(cursor);
    const [x, y] = cursor.split(',').map(Number);
    loop.push({x, y});
    cursor = edges.get(cursor).join(',');
  } while (cursor !== start && loop.length < edges.size + 1);
  loops.push(loop);
}
const area = loop => Math.abs(loop.reduce((s, p, i) => {
  const q = loop[(i + 1) % loop.length];
  return s + p.x * q.y - q.x * p.y;
}, 0));
const outline = loops.sort((a, b) => area(b) - area(a))[0];

const point = p => ({x: tx(p[0]), y: ty(p[1])});
const station = name => canonical.stations.find(s => s.name === name);
const CREW_OBSTACLES = canonical.fixtures.map(f => rect(f.rect));
const FIXTURE_SOCKETS = {
  terminal: {...point(canonical.anchors.find(a => a.name === 'Register clerk').floor), room: 'security', scale: 1},
  gate: {...point(canonical.gate.hinge), room: 'security', scale: 1},
  drive: {...point(station('Drive').sceneMetres ? [station('Drive').x, station('Drive').y] : [station('Drive').x, station('Drive').y]), room: 'conveyor', scale: 1},
};
const LINE_ORIGIN = point([station('Intake').x, station('Intake').y + 1.4]);
// The opening walk stays inside rooms unlocked at the start (Security, Conveyor) plus the
// support spaces they open onto; sealed wings are not part of the morning route.
const crewStops = ['security', 'forge', 'logistics', 'forge', 'dispatch', 'security'].map(r => point(canonical.standing[r]));

// Authored placement intent, as fractions of the room rect (x, y, w, h). Re-projected on
// every generation; the canonical room bounds always win.
const F = {
  workAreas: {
    security: [.32, .38, .43, .72], conveyor: [.10, .16, .38, .38], brewery: [.30, .15, .31, .26],
    weaving: [.48, .10, .34, .30], theatre: [.42, .27, .31, .27], cortex: [.03, .30, .39, .32],
    lobby: [.65, .02, .36, .60], dispatch: [.15, .37, .75, .42], shipping: [.30, .38, .46, .27],
  },
  reserves: [
    ['security-expansion', 'security', 'CLEARANCE EXPANSION', [.55, .13, .36, .75]],
    ['security-records', 'security', 'RECORDS', [.07, .06, .34, .31]],
    ['forge-feed', 'conveyor', 'FEED / BUFFER', [.05, .11, .28, .39]],
    ['forge-extension', 'conveyor', 'LINE EXTENSION', [.73, .14, .23, .36]],
    ['forge-west', 'conveyor', 'PRODUCTION BAY B', [.05, .61, .43, .32]],
    ['forge-east', 'conveyor', 'PRODUCTION BAY C', [.53, .61, .43, .32]],
    ['brew-feed', 'brewery', 'FEED PREPARATION', [.08, .05, .20, .60]],
    ['brew-process', 'brewery', 'PROCESS EXPANSION', [.33, .45, .56, .30]],
    ['brew-filter', 'brewery', 'FILTRATION / STORAGE', [.65, .05, .27, .34]],
    ['weave-west', 'weaving', 'LOOM HALL', [.07, .05, .36, .68]],
    ['weave-south', 'weaving', 'RIBBON HANDLING', [.49, .44, .38, .26]],
    ['theatre-west', 'theatre', 'AUDIENCE EXPANSION', [.06, .05, .32, .89]],
    ['theatre-east', 'theatre', 'CONDITIONING EXPANSION', [.74, .05, .21, .52]],
    ['theatre-east-south', 'theatre', 'CONDITIONING / SOUTH', [.74, .61, .21, .34]],
    ['theatre-south', 'theatre', 'ASSEMBLY / WAITING', [.44, .61, .26, .34]],
    ['cortex-east', 'cortex', 'ASSEMBLY EXPANSION', [.47, .09, .45, .54]],
    ['cortex-south', 'cortex', 'TEST / OUTFEED', [.06, .70, .86, .26]],
    ['cortex-north', 'cortex', 'SUBASSEMBLY', [.06, .09, .34, .17]],
  ],
  aisles: [
    ['conveyor', [.03, .50, .98, .11]], ['brewery', [.28, .03, .05, .75]], ['weaving', [.44, .03, .06, .75]],
    ['theatre', [.06, .57, .59, .05]], ['cortex', [.06, .63, .91, .07]],
  ],
  equipment: [
    ['holding', 'security', 'holding-cage', 'Holding cage', [.23, .72, .07, .16], 3.4, [.32, .78]],
    ['records', 'security', 'records-bank', 'Clearance records', [.39, .44, .07, .13], 2.8, [.36, .56]],
    ['intake', 'conveyor', 'intake', 'Intake / preheat', [.13, .27, .10, .07], 5.2, [.19, .23]],
    ['scrap', 'conveyor', 'scrap-maw', 'Scrap maw', [.13, .14, .05, .07], 3.4, [.18, .18]],
    ['outtake', 'conveyor', 'outtake', 'Outtake press', [.35, .27, .09, .07], 6.8, [.44, .30]],
    ['feed', 'conveyor', 'feed-bank', 'Process supply', [.24, .20, .08, .05], 4.8, [.33, .21]],
    ['substrate-vat', 'brewery', 'vat', 'Cognitive substrate reactor', [.36, .19, .11, .14], 8, [.42, .34]],
    ['filter-train', 'brewery', 'filters', 'Filtration train', [.53, .18, .05, .19], 5.4, [.51, .26]],
    ['brew-control', 'brewery', 'control', 'Reaction desk', [.34, .40, .04, .04], 1.9, [.36, .39]],
    ['loom-west', 'weaving', 'loom', 'West ribbon loom', [.50, .24, .06, .13], 3.6, [.57, .30]],
    ['loom-east', 'weaving', 'loom', 'East ribbon loom', [.73, .24, .06, .13], 3.6, [.71, .30]],
    ['column-west', 'weaving', 'neural-column', 'West neural column', [.50, .14, .05, .06], 8.4, [.56, .19]],
    ['column-east', 'weaving', 'neural-column', 'East neural column', [.74, .14, .05, .06], 8.4, [.72, .19]],
    ['harmonic-dais', 'weaving', 'harmonic-dais', 'Harmonic instrument', [.60, .14, .10, .09], 8.2, [.64, .25]],
    ['theatre-stage', 'theatre', 'theatre-stage', 'Projection stage', [.46, .31, .22, .07], 6.5, [.56, .39]],
    ['conditioning-bank', 'theatre', 'conditioning-bank', 'Conditioning cradles', [.46, .41, .22, .11], 1.7, [.43, .45]],
    ['assembly-core', 'cortex', 'assembly-chamber', 'Cortex assembly chamber', [.17, .37, .13, .10], 9.5, [.14, .41]],
    ['assembly-feed', 'cortex', 'assembly-feed', 'Prototype approach line', [.19, .50, .09, .09], 2.1, [.16, .54]],
    ['cooling-west', 'cortex', 'cooling-bank', 'West cooling bank', [.06, .33, .06, .18], 6.2, [.14, .35]],
    ['cooling-east', 'cortex', 'cooling-bank', 'East cooling bank', [.34, .33, .06, .18], 6.2, [.31, .35]],
    ['assembly-console', 'cortex', 'control', 'Assembly operator desk', [.28, .51, .06, .03], 1.9, [.30, .55]],
  ],
  staging: {
    security: ['Permission versus throughput', 'A clearance lane, holding cage and records desk frame the threshold to the line.', [.32, .81, .07, .09], 'LIMEN and STILETTO meet at the checkpoint. Queued workers can witness the dispute.'],
    conveyor: ['One line. A hall to build into.', 'A starter chain occupies one working bay; empty plots leave room for feeds, buffers, longer lines and parallel production.', [.24, .36, .11, .05], 'An open service aisle gives RIVET WITCH repair access, STILETTO a restart position and workers room to gather.'],
    theatre: ['The operator faces an audience', 'Conditioning cradles face the projection screens. Side aisles lead to the lecture stage.', [.47, .36, .19, .03], 'CATHEXIS can address the workforce from a shared forecourt; the same arrangement supports conditioning and collective defiance.'],
    brewery: ['A reactor with room for a process train', 'A large vat, suspended agitators and separate filtration train leave a working apron around the process.', [.37, .34, .10, .05], 'RIVET WITCH works at the vat edge; THRUM can turn its apron into a gathering. Spills have space to become visible.'],
    weaving: ['An instrument, not a tabletop loom', 'Paired ribbon looms and tall neural columns flank the approach to a raised harmonic instrument.', [.60, .25, .10, .13], 'THRUM owns the central listening space. Side access lets RIVET WITCH reach the mechanisms without occupying the forecourt.'],
    cortex: ['Assembly as a major plant', 'A suspended central chamber, twin cooling banks and an approach conveyor surround a technician service ring.', [.14, .44, .19, .03], 'The prototype can draw several specialists to separate stations. Specific supervisor outcomes here are still design work.'],
  },
};
const proj = (room, f) => {
  const r = zoneRect(room);
  return {x: Math.round(r.x + f[0] * r.w), y: Math.round(r.y + f[1] * r.h), w: Math.max(1, Math.round(f[2] * r.w)), h: Math.max(1, Math.round(f[3] * r.h))};
};
const projPoint = (room, f) => {
  const r = zoneRect(room);
  return {x: Math.round(r.x + f[0] * r.w), y: Math.round(r.y + f[1] * r.h)};
};

const j = o => JSON.stringify(o);
const floorTs = `// GENERATED by apps/lab/scripts/loopforge-spatial-floor.mjs from approved-factory.json.
// Do not edit: run \`node apps/lab/scripts/loopforge-spatial-floor.mjs\` (or make loopforge-design).
// One canonical geometry for every skin, study and episode; navigation helpers derive from it.
export const FLOOR_VERSION = ${j(canonical.version)};
export const FLOOR_SCALE = ${T};
export const FLOOR_SIZE = { width: ${W}, height: ${H} } as const;
export const FIRST_FLOOR_HEIGHT = ${canonical.hallHeight};
export const WORKER_HEIGHT = 1.9;
export type ManagedRoomId = ${zones.filter(z => z.kind === 'managed').map(z => `"${z.id}"`).join(' | ')};
export type ZoneId = ManagedRoomId | ${zones.filter(z => z.kind !== 'managed').map(z => `"${z.id}"`).join(' | ')};
export type Tile = Readonly<{ x: number; y: number }>;
export type Rect = Readonly<{ x: number; y: number; w: number; h: number }>;
export type FloorZone = Readonly<{ id: ZoneId; name: string; short: string; number: string; kind: "managed" | "support"; rect: Rect }>;
export const ZONES: readonly FloorZone[] = ${j(zones)};
export const MANAGED_ROOMS = [...ZONES.filter(z => z.kind === "managed")].sort((a, b) => a.number.localeCompare(b.number));
export const INITIAL_UNLOCKED: readonly ManagedRoomId[] = ["security", "conveyor"];
export function zone(id: ZoneId): FloorZone { return ZONES.find(z => z.id === id)!; }
export function contains(r: Rect, t: Tile): boolean { return t.x >= r.x && t.x < r.x + r.w && t.y >= r.y && t.y < r.y + r.h; }
export function zoneAt(t: Tile): FloorZone | undefined { return ZONES.find(z => contains(z.rect, t)); }
export function accessible(id: ZoneId, unlocked: readonly ManagedRoomId[]): boolean { return zone(id).kind === "support" || unlocked.includes(id as ManagedRoomId); }
export type Portal = Readonly<{ id: string; a: ZoneId; b: ZoneId; start: Tile; end: Tile; width: number }>;
export const PORTALS: readonly Portal[] = ${j(PORTALS)};
export function portalRect(p: Portal): Rect {
  return p.start.x !== p.end.x
    ? { x: Math.min(p.start.x, p.end.x), y: p.start.y, w: Math.abs(p.end.x - p.start.x) + 1, h: p.width }
    : { x: p.start.x, y: Math.min(p.start.y, p.end.y), w: p.width, h: Math.abs(p.end.y - p.start.y) + 1 };
}
export function portalOpen(p: Portal, unlocked: readonly ManagedRoomId[]): boolean { return accessible(p.a, unlocked) && accessible(p.b, unlocked); }
export function neighbours(id: ZoneId): ZoneId[] { return PORTALS.filter(p => p.a === id || p.b === id).map(p => p.a === id ? p.b : p.a); }
export function interactionEdge(a: ManagedRoomId, b: ManagedRoomId, unlocked: readonly ManagedRoomId[]): string | null {
  return PORTALS.find(p => ((p.a === a && p.b === b) || (p.a === b && p.b === a)) && portalOpen(p, unlocked))?.id ?? null;
}
export function portalAt(t: Tile): Portal | undefined { return PORTALS.find(p => contains(portalRect(p), t)); }
export function floorTile(t: Tile): boolean { return Number.isInteger(t.x) && Number.isInteger(t.y) && (!!zoneAt(t) || !!portalAt(t)); }
export function walkable(t: Tile, unlocked: readonly ManagedRoomId[], obstacles: readonly Rect[] = []): boolean {
  if (!floorTile(t) || obstacles.some(r => contains(r, t))) return false;
  const room = zoneAt(t); if (room) return accessible(room.id, unlocked);
  const p = portalAt(t); return !!p && portalOpen(p, unlocked);
}
export function openingBetween(a: Tile, b: Tile): Portal | undefined {
  return PORTALS.find(p => contains(portalRect(p), a) && contains(portalRect(p), b));
}
export function canStep(a: Tile, b: Tile, unlocked: readonly ManagedRoomId[], obstacles: readonly Rect[] = []): boolean {
  if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1 || !walkable(a, unlocked, obstacles) || !walkable(b, unlocked, obstacles)) return false;
  const za = zoneAt(a), zb = zoneAt(b);
  if (za && zb && za.id === zb.id) return true;
  const p = openingBetween(a, b); return !!p && portalOpen(p, unlocked);
}
export function findTilePath(start: Tile, end: Tile, unlocked: readonly ManagedRoomId[], obstacles: readonly Rect[] = []): Tile[] | null {
  if (!walkable(start, unlocked, obstacles) || !walkable(end, unlocked, obstacles)) return null;
  const key = (t: Tile) => t.y * FLOOR_SIZE.width + t.x;
  const queue: Tile[] = [start], parents = new Map<number, Tile | null>([[key(start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const t = queue[i];
    if (t.x === end.x && t.y === end.y) {
      const out: Tile[] = []; let cursor: Tile | null = t;
      while (cursor) { out.push(cursor); cursor = parents.get(key(cursor)) ?? null; }
      return out.reverse();
    }
    for (const n of [{ x: t.x + 1, y: t.y }, { x: t.x, y: t.y + 1 }, { x: t.x - 1, y: t.y }, { x: t.x, y: t.y - 1 }]) {
      if (!parents.has(key(n)) && canStep(t, n, unlocked, obstacles)) { parents.set(key(n), t); queue.push(n); }
    }
  }
  return null;
}
export const LINE_ORIGIN = ${j(LINE_ORIGIN)} as const;
export const FIXTURE_SOCKETS = ${j(FIXTURE_SOCKETS)} as const;
export const CREW_OBSTACLES: readonly Rect[] = ${j(CREW_OBSTACLES)};
const crewStops: readonly Tile[] = ${j(crewStops)};
export const CREW_ROUTE: readonly Tile[] = crewStops.flatMap((t, i) => i === 0 ? [] : findTilePath(crewStops[i - 1], t, INITIAL_UNLOCKED, CREW_OBSTACLES)!.slice(0, -1));
export const ROUTE_LENGTH = CREW_ROUTE.length * 1000;
export function crewPose(progress: number) {
  const i = Math.floor(progress / 1000) % CREW_ROUTE.length, a = CREW_ROUTE[i], b = CREW_ROUTE[(i + 1) % CREW_ROUTE.length], f = progress % 1000;
  const x = a.x * 1000 + 500 + (b.x - a.x) * f, y = a.y * 1000 + 500 + (b.y - a.y) * f;
  return { x, y, dx: b.x - a.x, dy: b.y - a.y, room: zoneAt({ x: Math.floor(x / 1000), y: Math.floor(y / 1000) })!.id };
}
export const GATE_CROSSINGS = CREW_ROUTE.flatMap((a, i) => {
  const b = CREW_ROUTE[(i + 1) % CREW_ROUTE.length];
  return zoneAt(a)?.id !== zoneAt(b)?.id && openingBetween(a, b)?.id === "security-conveyor" ? [i * 1000 + 500] : [];
});
export function worldPoint(x: number, y: number): [number, number, number] { return [x - FLOOR_SIZE.width / 2, 0, FLOOR_SIZE.height / 2 - y]; }
`;

const envelopeTs = `// GENERATED by apps/lab/scripts/loopforge-spatial-floor.mjs from approved-factory.json.
import { contains, PORTALS, portalRect, ZONES, type Rect, type Tile } from './floor';
export const BUILDING_OUTLINE: readonly Tile[] = ${j(outline)};
export const BUILDING_EDGES = BUILDING_OUTLINE.map((start, i) => ({ start, end: BUILDING_OUTLINE[(i + 1) % BUILDING_OUTLINE.length] }));
const ys = [...new Set(BUILDING_OUTLINE.map(p => p.y))].sort((a, b) => a - b);
export const BUILDING_BANDS: readonly Rect[] = ys.slice(0, -1).flatMap((y, i) => {
  const bottom = ys[i + 1], mid = (y + bottom) / 2;
  const xs = BUILDING_EDGES.filter(e => e.start.x === e.end.x && mid > Math.min(e.start.y, e.end.y) && mid < Math.max(e.start.y, e.end.y)).map(e => e.start.x).sort((a, b) => a - b);
  return xs.flatMap((x, j) => j % 2 ? [] : [{ x, y, w: xs[j + 1] - x, h: bottom - y }]);
});
export function inBuilding(t: Tile): boolean { return BUILDING_BANDS.some(r => contains(r, t)); }
function complement(excluded: readonly Rect[]): Rect[] {
  const all = [...BUILDING_BANDS, ...excluded];
  const xs = [...new Set(all.flatMap(r => [r.x, r.x + r.w]))].sort((a, b) => a - b);
  const ys = [...new Set(all.flatMap(r => [r.y, r.y + r.h]))].sort((a, b) => a - b);
  const result: Rect[] = [];
  for (let j = 0; j < ys.length - 1; j++) {
    const y = ys[j], h = ys[j + 1] - y;
    let run: Rect | undefined;
    const flush = () => {
      if (!run) return;
      const above = result.find(r => r.x === run!.x && r.w === run!.w && r.y + r.h === y);
      if (above) result[result.indexOf(above)] = { ...above, h: above.h + h };
      else result.push(run);
      run = undefined;
    };
    for (let i = 0; i < xs.length - 1; i++) {
      const x = xs[i], w = xs[i + 1] - x, p = { x: x + w / 2, y: y + h / 2 };
      if (inBuilding(p) && !excluded.some(r => contains(r, p))) run = run ? { ...run, w: run.w + w } : { x, y, w, h };
      else flush();
    }
    flush();
  }
  return result;
}
export const SERVICE_INFILL: readonly Rect[] = complement(ZONES.map(z => z.rect));
export const SERVICE_BLOCKS: readonly Rect[] = complement([...ZONES.map(z => z.rect), ...PORTALS.map(portalRect)]);
export const BUILDING_AREA = BUILDING_BANDS.reduce((area, r) => area + r.w * r.h, 0);
export const SERVICE_AREA = SERVICE_INFILL.reduce((area, r) => area + r.w * r.h, 0);
export const PIPE_WALL_AREA = SERVICE_BLOCKS.reduce((area, r) => area + r.w * r.h, 0);
`;

const capacityTs = `// GENERATED by apps/lab/scripts/loopforge-spatial-floor.mjs from approved-factory.json.
// Placement intent is authored as room fractions in the generator, never as tile bounds.
import type { ManagedRoomId, Rect, ZoneId } from './floor';
export const WORK_AREAS: Record<ZoneId, Rect> = ${j(Object.fromEntries(Object.entries(F.workAreas).map(([r, f]) => [r, proj(r, f)])))};
export type ConstructionReserve = Readonly<{ id: string; room: ManagedRoomId; label: string; rect: Rect }>;
export const CONSTRUCTION_RESERVES: readonly ConstructionReserve[] = ${j(F.reserves.map(([id, room, label, f]) => ({id, room, label, rect: proj(room, f)})))};
export const DELIVERY_AISLES: readonly { room: ManagedRoomId; rect: Rect }[] = ${j(F.aisles.map(([room, f]) => ({room, rect: proj(room, f)})))};
export function reservedArea(room: ZoneId): number {
  return CONSTRUCTION_RESERVES.filter(p => p.room === room).reduce((sum, p) => sum + p.rect.w * p.rect.h, 0);
}
`;

const equipmentTs = `// GENERATED by apps/lab/scripts/loopforge-spatial-floor.mjs from approved-factory.json.
// Scale-study placements are authored as room fractions in the generator; footprints and
// operator posts re-project onto the canonical rooms on every generation.
import type { ManagedRoomId, Rect, Tile } from './floor';
export type EquipmentKind = 'holding-cage' | 'records-bank' | 'intake' | 'scrap-maw' | 'outtake' | 'feed-bank' | 'vat' | 'filters' | 'control' | 'loom' | 'neural-column' | 'harmonic-dais' | 'theatre-stage' | 'conditioning-bank' | 'assembly-chamber' | 'assembly-feed' | 'cooling-bank';
export type EquipmentPlacement = Readonly<{ id: string; room: ManagedRoomId; kind: EquipmentKind; name: string; footprint: Rect; height: number; operator: Tile }>;
export const EQUIPMENT_STUDY: readonly EquipmentPlacement[] = ${j(F.equipment.map(([id, room, kind, name, f, height, op]) => ({id, room, kind, name, footprint: proj(room, f), height, operator: projPoint(room, op)})))};
export const ROOM_STAGING: Record<ManagedRoomId, { title: string; premise: string; encounter: Rect; interaction: string }> = ${j(Object.fromEntries(Object.entries(F.staging).map(([r, [title, premise, f, interaction]]) => [r, {title, premise, encounter: proj(r, f), interaction}])))};
export const SCALE_FIGURES = EQUIPMENT_STUDY.filter(e => !['security', 'conveyor'].includes(e.room)).map(e => ({room: e.room, x: e.operator.x + .5, y: e.operator.y + .5}));
`;

const files = {'floor.ts': floorTs, 'envelope.ts': envelopeTs, 'capacity.ts': capacityTs, 'equipment.ts': equipmentTs};
const check = process.argv.includes('--check');
let drift = false;
for (const [name, content] of Object.entries(files)) {
  const target = path.join(OUT, name);
  if (check) {
    if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== content) { console.error('spatial drift: ' + name); drift = true; }
  } else fs.writeFileSync(target, content);
}
if (check && drift) process.exit(1);
if (!check) console.log('spatial modules generated from ' + canonical.version);