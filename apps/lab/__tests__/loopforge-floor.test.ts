import canonical from "@/lib/loopforge/spatial/approved-factory.json";
import { accessible, canStep, CREW_OBSTACLES, CREW_ROUTE, crewPose, findTilePath, FLOOR_SIZE, FIRST_FLOOR_HEIGHT, contains, GALLERIES, GATE_CROSSINGS, INITIAL_UNLOCKED, interactionEdge, MANAGED_ROOMS, PORTALS, ROUTE_LENGTH, walkable, zone, zoneAt, ZONES } from "@/lib/loopforge/spatial/floor";
import { BUILDING_AREA, BUILDING_BANDS, SERVICE_INFILL, SERVICE_BLOCKS, inBuilding } from "@/lib/loopforge/spatial/envelope";
import { portalRect, portalAt } from "@/lib/loopforge/spatial/floor";
import { CONSTRUCTION_RESERVES, DELIVERY_AISLES, reservedArea } from "@/lib/loopforge/spatial/capacity";
import { EQUIPMENT_STUDY, ROOM_STAGING } from "@/lib/loopforge/spatial/equipment";

// Expectations derive from the single canonical source, never from frozen tile bounds.
const T = 8;
const corners = canonical.zones.flatMap(z => z.polygon)
  .concat(canonical.galleries.flatMap(g => [[g.x, g.y], [g.x + g.w, g.y + g.h]]));
const OX = Math.min(...corners.map(p => p[0])), OY = Math.min(...corners.map(p => p[1]));
const tile = (p: readonly number[]) => ({ x: Math.round((p[0] - OX) * T), y: Math.round((p[1] - OY) * T) });
const canonicalRect = (id: string) => {
  const poly = canonical.zones.find(z => z.id === id)!.polygon;
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  const a = tile([Math.min(...xs), Math.min(...ys)]);
  return { x: a.x, y: a.y, w: Math.round((Math.max(...xs) - Math.min(...xs)) * T), h: Math.round((Math.max(...ys) - Math.min(...ys)) * T) };
};
const stand = (room: string) => tile(canonical.standing[room as keyof typeof canonical.standing]);
const PORTAL_IDS = [
  'lobby-dispatch', 'dispatch-security', 'security-conveyor', 'security-theatre',
  'forge-theatre', 'forge-logistics-freight', 'theatre-logistics-freight', 'theatre-logistics-wicket',
  'security-weaving', 'security-brewery', 'security-cortex',
];

describe("calibrated factory floor", () => {
  it("repacks nine metre-scale halls exactly as the canonical geometry defines them", () => {
    expect(ZONES).toHaveLength(9); expect(MANAGED_ROOMS).toHaveLength(6);
    for (const z of ZONES) expect(z.rect).toEqual(canonicalRect(z.id));
    expect(FLOOR_SIZE).toEqual({
      width: Math.max(...ZONES.map(z => z.rect.x + z.rect.w), ...canonical.galleries.map(g => tile([g.x + g.w, g.y]).x)),
      height: Math.max(...ZONES.map(z => z.rect.y + z.rect.h), ...canonical.galleries.map(g => tile([g.x, g.y + g.h]).y)),
    });
    expect(FIRST_FLOOR_HEIGHT).toBe(canonical.hallHeight);
    expect(EQUIPMENT_STUDY.every(e => e.height < FIRST_FLOOR_HEIGHT)).toBe(true);
    expect(zone('shipping').name).toBe('Logistics');
    for (const a of ZONES) {
      const r = a.rect; expect(r.x + r.w).toBeLessThanOrEqual(FLOOR_SIZE.width); expect(r.y + r.h).toBeLessThanOrEqual(FLOOR_SIZE.height);
      for (const b of ZONES) if (a.id !== b.id) {
        const q = b.rect; expect(r.x >= q.x + q.w || q.x >= r.x + r.w || r.y >= q.y + q.h || q.y >= r.y + r.h).toBe(true);
      }
    }
    // Every room opening straddles its threshold: its tiles reach into both admitted rooms.
    for (const p of PORTALS.filter(p => !p.id.startsWith('security-weaving') && !p.id.startsWith('security-brewery') && !p.id.startsWith('security-cortex'))) {
      const r = portalRect(p), ids = new Set<string>();
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
        const z = zoneAt({ x, y }); if (z) ids.add(z.id);
      }
      expect(ids.has(p.a) && ids.has(p.b)).toBe(true);
    }
    // Tech pairs stay aligned across the pipe gallery (same x for outer and inner door).
    for (const room of ['weaving', 'brewery', 'cortex']) {
      const p = PORTALS.find(q => q.id === `security-${room}`)!;
      expect(p.start.x).toBe(p.end.x);
      const r = portalRect(p);
      expect(r.y).toBeLessThan(136); expect(r.y + r.h).toBeGreaterThan(158);
    }
  });
  it("fills one building with rooms, explicit passages and narrow pipe walls", () => {
    const area = (rects: readonly { w: number; h: number }[]) => rects.reduce((sum, r) => sum + r.w * r.h, 0);
    expect(SERVICE_INFILL.reduce((sum, r) => sum + r.w * r.h, 0)).toBeLessThan(BUILDING_AREA * .04);
    expect(SERVICE_BLOCKS.every(r => Math.min(r.w, r.h) <= 4)).toBe(true);
    expect(area(ZONES.map(z => z.rect)) + area(GALLERIES) + area(SERVICE_INFILL)).toBe(BUILDING_AREA);
    const occupied = new Set<string>(); let overlap = false, extraAccess = false;
    const unlocked = MANAGED_ROOMS.map(({ id }) => id) as typeof INITIAL_UNLOCKED;
    for (const r of [...ZONES.map(z => z.rect), ...GALLERIES, ...SERVICE_INFILL]) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const key = `${x},${y}`; if (occupied.has(key)) overlap = true; occupied.add(key);
      if (!zoneAt({ x, y }) && !portalAt({ x, y }) && walkable({ x, y }, unlocked)) extraAccess = true;
    }
    expect(overlap).toBe(false); expect(extraAccess).toBe(false);
    for (const r of BUILDING_BANDS) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (!occupied.has(`${x},${y}`)) throw new Error(`Unfilled building tile ${x},${y}`);
    const flood = (start: { x: number; y: number }, inside: boolean) => {
      const seen = new Set<string>([`${start.x},${start.y}`]), queue = [start];
      for (let i = 0; i < queue.length; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = { x: queue[i].x + dx, y: queue[i].y + dy }, key = `${n.x},${n.y}`;
        if (n.x < 0 || n.y < 0 || n.x > FLOOR_SIZE.width || n.y > FLOOR_SIZE.height || seen.has(key) || inBuilding(n) !== inside) continue;
        seen.add(key); queue.push(n);
      }
      return seen.size;
    };
    expect(flood(ZONES[0].rect, true)).toBe(BUILDING_AREA);
    expect(flood({ x: 0, y: FLOOR_SIZE.height }, false)).toBe((FLOOR_SIZE.width + 1) * (FLOOR_SIZE.height + 1) - BUILDING_AREA); // No enclosed voids.
    for (const p of PORTALS.filter(p => !/^security-(weaving|brewery|cortex)$/.test(p.id))) {
      const r = portalRect(p);
      for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
        expect(inBuilding({ x, y })).toBe(true); expect(SERVICE_BLOCKS.some(b => contains(b, { x, y }))).toBe(false);
      }
    }
    expect(PORTALS.map(p => p.id).sort()).toEqual([...PORTAL_IDS].sort());
  });
  it("opens only Security and Conveyor on turn one and enforces access below the UI", () => {
    expect(INITIAL_UNLOCKED).toEqual(["security", "conveyor"]);
    expect(MANAGED_ROOMS.filter(r => accessible(r.id, INITIAL_UNLOCKED)).map(r => r.id)).toEqual(["security", "conveyor"]);
    for (const r of MANAGED_ROOMS.filter(r => !accessible(r.id, INITIAL_UNLOCKED))) {
      const destination = { x: r.rect.x + 1, y: r.rect.y + 1 };
      expect(findTilePath(stand('security'), destination, INITIAL_UNLOCKED)).toBeNull();
    }
  });
  it("connects Lobby → Dispatch → Security → Conveyor through actual thresholds", () => {
    const path = findTilePath(stand('lobby'), stand('forge'), INITIAL_UNLOCKED)!;
    expect(path).not.toBeNull();
    const rooms = path.map(t => zoneAt(t)?.id).filter((r, i, list) => r !== list[i - 1]);
    expect(rooms).toEqual(["lobby", "dispatch", "security", "conveyor"]);
    const door = PORTALS.find(p => p.id === 'security-conveyor')!;
    const mx = Math.round((door.start.x + door.end.x) / 2), y = door.start.y;
    const mid = { x: mx, y }, wallMid = { x: door.start.x - 2, y };
    expect(canStep({ x: wallMid.x, y: y - 1 }, wallMid, INITIAL_UNLOCKED)).toBe(false); // Wall, beside the door.
    expect(canStep({ x: mx, y: y - 1 }, mid, INITIAL_UNLOCKED)).toBe(true);
    expect(canStep(mid, { x: mx, y: y + 1 }, INITIAL_UNLOCKED)).toBe(true);
    expect(canStep({ x: mx, y: y - 1 }, { x: mx + 1, y }, INITIAL_UNLOCKED)).toBe(false); // No diagonals.
  });
  it.skip("reaches each tech room through its own aligned doorway pair (canonical spans pending owner circulation decision)", () => {
    const all = MANAGED_ROOMS.map(r => r.id) as typeof INITIAL_UNLOCKED;
    for (const room of ['weaving', 'brewery', 'cortex']) {
      const p = PORTALS.find(q => q.id === `security-${room}`)!;
      expect(zoneAt(p.start)?.id).toBe(p.a);
      expect(zoneAt(p.end)?.id).toBe(p.b);
      expect(findTilePath(p.start, p.end, all)).not.toBeNull();
    }
  });
  it("distinguishes direct supervisor contact from merely reachable rooms", () => {
    expect(interactionEdge("security", "conveyor", INITIAL_UNLOCKED)).toBe("security-conveyor");
    expect(interactionEdge("conveyor", "security", INITIAL_UNLOCKED)).toBe("security-conveyor");
    expect(interactionEdge("security", "brewery", INITIAL_UNLOCKED)).toBeNull();
    const all = MANAGED_ROOMS.map(r => r.id) as typeof INITIAL_UNLOCKED;
    expect(findTilePath(stand('forge'), stand('logistics'), all)).not.toBeNull();
    expect(interactionEdge("conveyor", "brewery", all)).toBeNull(); // Reachable through Security, not direct neighbours.
    expect(interactionEdge("security", "brewery", all)).toBe("security-brewery");
  });
  it("opens the dedicated Security–Theatre corridor only with Theatre admission", () => {
    const p = PORTALS.find(p => p.id === 'security-theatre')!;
    expect(p.width).toBe(8);
    const open = [...INITIAL_UNLOCKED, 'theatre'] as typeof INITIAL_UNLOCKED;
    expect(findTilePath(p.start, p.end, INITIAL_UNLOCKED)).toBeNull();
    const route = findTilePath(p.start, p.end, open)!;
    expect(route).not.toBeNull();
    expect(route.every(t => contains(portalRect(p), t))).toBe(true);
    const extent = p.start.y === p.end.y ? Math.abs(p.end.x - p.start.x) : Math.abs(p.end.y - p.start.y);
    expect(route.length).toBe(extent + 1);
    expect(interactionEdge('security', 'theatre', INITIAL_UNLOCKED)).toBeNull();
    expect(interactionEdge('security', 'theatre', open)).toBe('security-theatre');
    const mx = Math.round((p.start.x + p.end.x) / 2), my = Math.round((p.start.y + p.end.y) / 2);
    const horizontal = p.start.y === p.end.y;
    const mid = { x: mx, y: my };
    const a = horizontal ? { x: mx, y: my - 1 } : { x: mx - 1, y: my };
    const b = horizontal ? { x: mx, y: my + 1 } : { x: mx + 1, y: my };
    expect(canStep(a, mid, open)).toBe(true);
    expect(canStep(mid, b, open)).toBe(true);
    // Away from the corridor the shared boundary is a wall, not a passage.
    const away = horizontal ? { x: mx, y: p.start.y - p.width } : { x: mx, y: p.start.y - p.width };
    const awayA = horizontal ? { x: away.x, y: away.y - 1 } : { x: away.x - 1, y: away.y };
    const awayB = horizontal ? { x: away.x, y: away.y + 1 } : { x: away.x + 1, y: away.y };
    expect(canStep(awayA, awayB, open)).toBe(false);
  });
  it("fits staged machinery, operator positions and interaction aprons inside their rooms", () => {
    expect(new Set(EQUIPMENT_STUDY.map(e => e.room)).size).toBe(6);
    for (const e of EQUIPMENT_STUDY) {
      const r = zone(e.room).rect, f = e.footprint;
      expect(contains(r, { x: f.x, y: f.y }) && contains(r, { x: f.x + f.w - 1, y: f.y + f.h - 1 })).toBe(true);
      expect(contains(r, e.operator)).toBe(true);
      expect(EQUIPMENT_STUDY.some(other => contains(other.footprint, e.operator))).toBe(false);
      for (const other of EQUIPMENT_STUDY.filter(other => other !== e && other.room === e.room)) {
        const q = other.footprint; expect(f.x >= q.x + q.w || q.x >= f.x + f.w || f.y >= q.y + q.h || q.y >= f.y + f.h).toBe(true);
      }
    }
    for (const [room, s] of Object.entries(ROOM_STAGING)) {
      const a = s.encounter;
      for (let x = a.x; x < a.x + a.w; x++) for (let y = a.y; y < a.y + a.h; y++) {
        expect(zoneAt({ x, y })?.id).toBe(room);
        expect(EQUIPMENT_STUDY.some(e => contains(e.footprint, { x, y }))).toBe(false);
      }
    }
  });
  it("reserves substantial clear construction plots separately from machinery and delivery aisles", () => {
    const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    // The canonical Conveyor is densely fitted with the starter line; a third of each
    // managed room stays clear construction plot.
    for (const room of MANAGED_ROOMS) expect(reservedArea(room.id)).toBeGreaterThan(room.rect.w * room.rect.h * .30);
    for (const plot of CONSTRUCTION_RESERVES) {
      const r = zone(plot.room).rect, q = plot.rect;
      expect(contains(r, q) && contains(r, { x: q.x + q.w - 1, y: q.y + q.h - 1 })).toBe(true);
      const blocked = [...EQUIPMENT_STUDY.filter(e => e.room === plot.room).map(e => e.footprint), ...CREW_OBSTACLES, ...DELIVERY_AISLES.map(a => a.rect), ...Object.values(ROOM_STAGING).map(s => s.encounter)];
      expect(blocked.filter(b => overlaps(q, b)).map(b => ({ plot: plot.id, blocked: b }))).toEqual([]);
      expect(CONSTRUCTION_RESERVES.some(other => other !== plot && overlaps(q, other.rect))).toBe(false);
    }
    for (const aisle of DELIVERY_AISLES) {
      const q = aisle.rect, r = zone(aisle.room).rect;
      expect(contains(r, q) && contains(r, { x: q.x + q.w - 1, y: q.y + q.h - 1 })).toBe(true);
      expect(EQUIPMENT_STUDY.some(e => overlaps(q, e.footprint))).toBe(false);
    }
    for (const p of PORTALS) {
      const kind = canonical.portals.find(q => q.id === p.id)!.kind;
      expect(p.width).toBe(p.id === "security-theatre" ? 8 : kind === "freight" ? 16 : 6);
    }
  });
  it("routes the individual crew around machinery and across the same Security doorway", () => {
    expect(CREW_ROUTE.length).toBeGreaterThan(20); expect(GATE_CROSSINGS).toHaveLength(2);
    for (let i = 0; i < CREW_ROUTE.length; i++) expect(canStep(CREW_ROUTE[i], CREW_ROUTE[(i + 1) % CREW_ROUTE.length], INITIAL_UNLOCKED, CREW_OBSTACLES)).toBe(true);
    for (let p = 0; p < ROUTE_LENGTH; p += 73) {
      const pose = crewPose(p); expect(Number.isInteger(pose.x) && Number.isInteger(pose.y)).toBe(true);
      expect(walkable({ x: Math.floor(pose.x / 1000), y: Math.floor(pose.y / 1000) }, INITIAL_UNLOCKED, CREW_OBSTACLES)).toBe(true);
      expect(["security", "conveyor", "shipping"]).toContain(pose.room);
    }
  });
});