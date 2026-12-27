import { drawFactorySprite, drawLabels, type Label, factoryPrimitives, factoryProjection, floorDepth, type Rect, type XY } from "../factory-scene";
import type { DaysItem, DaysRender, DaysState, EffectiveTuning, Point } from "../engine/days-profile";
import poses from "../intro/compact-poses.json";
import { drawRoomMaterial, roomMaterials } from "../room-material";
import type { Room } from "./contract";
import type { Bank } from "../../../components/loopforge/intro/paint";

type Geometry = DaysRender["geometry"];
const metres = ([x, y]: Point): XY => [x / 1000, y / 1000];
const centred = (x: number, y: number, w: number, h: number): Rect => ({x: x - w / 2, y: y - h / 2, w, h});
const angles = poses.angles as unknown as Record<string, Point[]>;
const hands = poses.hands as Record<string, (number | boolean)[][]>;
const palette: Record<string, string> = {
  sam: "#d9b373", jo: "#72cabc", kit: "#b3c67b", ed: "#d49b85",
  gus: "#acadd1", mae: "#cf9ca9", ben: "#89bace", lou: "#bca783",
};
const stations = {intake: "Intake", wash: "Wash", drive: "Drive", rack: "Output"};
function at<T extends [number, ...unknown[]]>(track: T[], tick: number) {
  let first = 0, last = track.length;
  while (first < last) {
    const middle = (first + last) >>> 1;
    if (track[middle][0] <= tick) first = middle + 1;
    else last = middle;
  }
  return track[Math.max(0, first - 1)];
}
const cardTrack = poses.card as [number, string?, number?, number?][];
const boomTrack = poses.boom as [number, number, boolean][];
const truckTrack = poses.truck as [number, number][];
const dieTrack = poses.die as [number, number][];
function frameSubjects(state: DaysState, geometry: Geometry, room: Room): Point[] {
  const {shot, call, speed, phase} = state.world;
  if (shot) {
    if (!shot.track && angles[shot.label]?.length) return angles[shot.label];
    return shot.targets.flatMap(target => {
      if (typeof target !== "string") return [target];
      if (target.startsWith("tray:")) {
        const tray = state.items.find(item => item.id === Number(target.slice(5)));
        return tray?.x_mm !== undefined && tray.y_mm !== undefined ? [[tray.x_mm, tray.y_mm] as Point] : [];
      }
      const actor = state.agents.find(actor => actor.id === target);
      return actor ? [[actor.x_mm, actor.y_mm] as Point] : [];
    });
  }
  if (room === "security") {
    const crew = state.agents.filter(actor => actor.room === "security" || actor.room === "dispatch");
    return phase === "morning" || phase === "checkout"
      ? [geometry.desk.card, geometry.doors.inspection.p, ...crew.map(a => [a.x_mm, a.y_mm] as Point)]
      : [geometry.doors.dispatchSecurity.p, geometry.doors.forgeGate.p, ...crew.map(a => [a.x_mm, a.y_mm] as Point)];
  }
  const receiver = geometry.intercoms["intercom.conveyor"];
  if (["ringing", "connected", "waiting"].includes(call.stage) || speed.stage === "at_receiver")
    return [receiver.face, receiver.stand, [receiver.stand[0] + 2800, receiver.stand[1] + 1450]];
  if (["walking", "switching"].includes(speed.stage)) {
    const kit = state.agents.find(a => a.id === "kit")!;
    return [[kit.x_mm, kit.y_mm], geometry.controls.driveControl.working];
  }
  return [geometry.load, geometry.controls.driveControl.working, geometry.output[0], [0, 4200]];
}
function centre(subjects: Point[], offset: Point, width: number, height: number, close: boolean, yard: boolean) {
  const xs = subjects.map(p => (p[0] + (yard ? p[1] * .35 : 0)) / 1000);
  const ys = subjects.map(p => p[1] / 1000);
  const lx = Math.min(...xs), rx = Math.max(...xs), ty = Math.min(...ys), by = Math.max(...ys);
  const y = (ty + by) / 2;
  const fieldDepth = yard ? .58 : floorDepth;
  const scale = Math.min(close ? 82 : 70, (width - 30) / (rx - lx + 2.7), height * (yard ? .77 : .68) / ((by - ty) * fieldDepth + 2.8));
  return {x: (lx + rx) / 2 + offset[0] / 1000 - (yard ? y * .35 : 0), y: y + offset[1] / 1000, scale};
}

export type CompactCamera = { day: number; tick: number; shot: string; x: number; y: number; scale: number };
export function paintCompactShift(
  ctx: CanvasRenderingContext2D, width: number, height: number, state: DaysState, geometry: Geometry,
  bank: Bank, room: Room, captioned: boolean, frameTick: number, camera: CompactCamera,
  tuning: EffectiveTuning | undefined, prior: DaysState | undefined, reducedMotion: boolean,
) {
  const w = state.world;
  const opening = w.day === 1;
  const tick = w.presentation_tick;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#090f11";
  ctx.fillRect(0, 0, width, height);
  if (opening && w.phase === "checkout") return;
  const targets = frameSubjects(state, geometry, room);
  const shot = w.shot?.label ?? room;
  const yard = shot === "Front yard · the morning walk";
  const fallback = geometry.doors.forgeGate.p;
  const fit = centre(targets.length ? targets : [fallback], w.shot?.offset_mm ?? [0, 0], width, height,
    opening ? targets.length <= 3 : room === "conveyor" && targets.length <= 3, yard);
  const continuous = camera.day === w.day && camera.shot === shot && frameTick >= camera.tick && frameTick - camera.tick < 10;
  const weight = !reducedMotion && continuous && camera.scale && !w.shot ? .24 : 1;
  camera.x += (fit.x - camera.x) * weight;
  camera.y += (fit.y - camera.y) * weight;
  camera.scale += (fit.scale - camera.scale) * weight;
  Object.assign(camera, {day: w.day, tick: frameTick, shot});
  const scale = camera.scale, project = factoryProjection(width, height, camera.x, camera.y, scale, yard);
  const {polygon, footprint, block} = factoryPrimitives(ctx, project);
  const layers: {depth: number; draw: () => void}[] = [];
  const depth = (y: number, draw: () => void) => layers.push({depth: y, draw});
  const sprite = (id: string, frame: number, x: number, y: number, size = 1) =>
    drawFactorySprite(ctx, bank.images, bank.art.sheets, id, frame, x, y, size * scale / 64);
  function groundLine(a: Point, b: Point, ink: string, thickness: number, z = 0) {
    const [x, y] = project(...metres(a), z), [xx, yy] = project(...metres(b), z);
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1, thickness * scale);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(xx, yy);
    ctx.stroke();
  }
  function tag(text: string, x: number, y: number, color = "#ead7aa") {
    ctx.font = `bold ${width < 560 ? 10 : 12}px monospace`;
    ctx.textAlign = "center";
    const measured = ctx.measureText(text).width + 10;
    ctx.fillStyle = "#141e20e8";
    ctx.fillRect(x - measured / 2, y - 11, measured, 15);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  // The existing tiles and fixed light plates are registered in each compact room.
  // Fit the baked light independently to the compact room envelope.
  ctx.save();
  ctx.globalAlpha = .67;
  const paving = yard ? factoryProjection(width, height, camera.x, camera.y, scale) : project;
  drawRoomMaterial(ctx, width, height, "security", paving, bank.images, false);
  ctx.restore();
  const floor = geometry.rooms;
  const entrance = metres(geometry.doors.staffEntrance.p);
  footprint({x: entrance[0] - 1.56, y: 0, w: 3.12, h: 35}, "#8f8a7545");
  if (yard) {
    for (let y = 0; y < 35; y += 1.4)
      footprint({x: entrance[0] - 1.47, y, w: 2.94, h: .024}, "#c5b89727");
  }
  groundLine([-12200, 0], [-12200, 35000], "#b1a38755", .04);
  groundLine([-9400, 0], [-9400, 35000], "#b1a38755", .04);
  for (const [id, bounds] of Object.entries(floor)) {
    const x = bounds.west / 1000, y = bounds.north / 1000;
    const spanX = (bounds.east - bounds.west) / 1000, spanY = (bounds.south - bounds.north) / 1000;
    const [left, top] = project(x, y), [right, bottom] = project(x + spanX, y + spanY);
    if (right < 0 || bottom < 0 || left > width || top > height) continue;
    const material = id === "forge" || id === "logistics" ? "conveyor" : "security";
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    if (yard) {
      const corners = [project(x, y), project(x + spanX, y), project(x + spanX, y + spanY), project(x, y + spanY)];
      polygon(corners, "#384143");
    } else drawRoomMaterial(ctx, width, height, material, project, bank.images, false);
    if (!yard && (id === "forge" || id === "security")) {
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = .65;
      ctx.drawImage(bank.images[roomMaterials[material].room.file], left, top, right - left, bottom - top);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.fillStyle = id === "forge" ? "#20464c28" : id === "security" ? "#b48b5126" : "#111d232c";
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.restore();
    if (scale >= 25 && id !== "theatre") tag(id === "forge" ? "CONVEYOR" : id.toUpperCase(), left + (right - left) / 2, top + 21);
  }
  for (const sign of [-1, 1]) {
    const x = entrance[0] + sign * 2.1;
    for (const y of [6.0, 13.4, 20.8, 28.2]) {
      const [px, py] = project(x, y);
      if (px < -scale * 2 || px > width + scale * 2 || py < -scale || py > height + scale * 2) continue;
      block(centred(x, y, .20, .25), .52, "#374245", "#8c8c76");
      footprint(centred(x, y, .16, .17), "#cbb88c", .54);
    }
  }
  for (const {a, b} of geometry.walls) {
    const [x, y] = metres(a), [ex, ey] = metres(b);
    const wall = {x: Math.min(x, ex) - .07, y: Math.min(y, ey) - .07, w: Math.abs(ex - x) + .14, h: Math.abs(ey - y) + .14};
    block(wall, .31, "#172327", "#89938a");
  }
  if (yard) {
    const threshold = geometry.doors.staffEntrance.width / 1000;
    const lobby = geometry.rooms.lobby;
    const left = lobby.west / 1000, right = lobby.east / 1000;
    const west = entrance[0] - threshold / 2, east = entrance[0] + threshold / 2;
    for (const [x, width] of [[left, west - left], [east, right - east]]) {
      block({x, y: -.25, w: width, h: .25}, 2.8, "#555853", "#97927b");
      for (let post = x + .55; post < x + width - .2; post += 2)
        block({x: post, y: -.21, w: .18, h: .26}, 2.56, "#313c3e", "#85897c");
    }
    block({x: west - .18, y: -.29, w:threshold + .36, h:.32}, 3.27, "#484f4b", "#b8a579", 2.61);
    const [doorX, doorY] = project(entrance[0], 0, 2.95);
    tag("LOOPFORGE", doorX, doorY);
  }
  for (const [id, door] of Object.entries(geometry.doors)) {
    if (id === "inspection") continue;
    const horizontal = ["staffEntrance", "forgeGate", "southDoor"].includes(id);
    const [x, y] = metres(door.p);
    const span = door.width / 1000;
    const r = centred(x, y, horizontal ? span : .26, horizontal ? .26 : span);
    footprint(r, "#8c784f");
    for (const side of [-1, 1])
      block(centred(x + (horizontal ? side * span / 2 : 0), y + (horizontal ? 0 : side * span / 2), .25, .25), .76, "#394647", "#cfab69");
  }

  // Rails, rollers and their moving highlights use the measured belt curve.
  function beltLine(ink: string, thickness: number) {
    ctx.beginPath();
    geometry.belt.forEach((point, i) => {
      const [x, y] = project(...metres(point), .51);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.strokeStyle = ink;
    ctx.lineWidth = thickness * scale;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  const fixture = (id: string) => {
    const {x, y, w, h} = geometry.fixtures[id];
    return centred(x / 1000, y / 1000, w / 1000, h / 1000);
  };
  const press = fixture("press");
  const switchPoint = geometry.controls.driveControl.working;
  const receiver = geometry.intercoms["intercom.conveyor"];
  if (!yard) {
    beltLine("#172326", 1);
    beltLine("#82918a", .80);
    beltLine("#3e5456", .63);
    ctx.setLineDash([.06 * scale, .17 * scale]);
    ctx.lineDashOffset = -(w.factory_tick * w.speed.actual_mm_s / 20000 * scale) % (scale * .23);
    beltLine("#a3b5a7", .56);
    ctx.setLineDash([]);
    for (const [point, ink] of [[geometry.load, "#dcbd7d"], [geometry.dirty, "#d89679"], [geometry.clean, "#a0d8c8"]] as const) {
      const [x, y] = metres(point);
      footprint(centred(x, y, .28, .95), ink, .54);
    }

    const activeStroke = state.items.find(item => item.location === "press");
    const progress = (activeStroke?.operation_ticks ?? 0) / (tuning?.stroke_ticks || 1);
    const ram = opening ? at(dieTrack, tick)[1] : Math.round(6 * Math.sin(Math.PI * Math.min(1, progress)));
    const [pressX, pressY] = project(press.x + press.w / 2, press.y + press.h * .63);
    depth(press.y, () => sprite("press-back", 6 - ram, pressX, pressY, .85));
    depth(press.y + press.h * .74, () => sprite("press-front", 0, pressX, pressY, .85));
    const workingPosts = new Set(state.agents.filter(a => a.room === "conveyor" && a.post && !a.walking).map(a => a.post));
    for (const [id, color, rise] of [
      ["intake", "#8a7959", .75], ["wash", "#53787e", .77], ["drive", "#6f7762", 1.05],
      ["prepA", "#87775d", .63], ["prepB", "#87775d", .63], ["ready", "#717b6d", .64],
      ["rack", "#7b8276", .73], ["bridge", "#88918a", 1.18], ["logisticsReceive", "#6d796e", .68],
    ] as const) {
      const r = fixture(id), name = stations[id as keyof typeof stations];
      depth(r.y + r.h / 2, () => {
        block(r, rise, "#2b3a3d", color);
        footprint({x:r.x + .07, y:r.y + .09, w:r.w - .14, h:.09}, "#bac0a8", rise + .01);
        if (id === "intake") {
          // The four pairs of rails sit under the eight registered shelf seats.
          for (const [x, y] of geometry.intake.map(metres)) {
            footprint(centred(x, y, .90, .30), "#28383a", rise + .02);
            footprint(centred(x, y - .17, .89, .045), "#c1a873", rise + .04);
            footprint(centred(x, y + .17, .89, .045), "#a19573", rise + .04);
          }
        }
        if (id === "drive") {
          const [x, y] = [r.x + r.w / 2, r.y + r.h / 2];
          const actual = w.speed.actual !== "stopped";
          block(centred(x, y, r.w * .68, r.h * .64), rise + .14, "#283530", "#374845", rise);
          for (let i = 0; i < 6; i++) {
            footprint(centred(x, y - .54 + i * .16, r.w * .50, .048), "#9da990", rise + .15);
          }
          for (const dx of [-.46, .46]) {
            const [gx, gy] = project(x + dx, y + .26, rise + .18);
            ctx.strokeStyle = actual ? "#cac29b" : "#8c927d";
            ctx.lineWidth = Math.max(1, scale * .065);
            ctx.beginPath();
            ctx.ellipse(gx, gy, scale * .22, scale * .16, 0, 0, 2 * Math.PI);
            ctx.stroke();
            const spoke = w.factory_tick * w.speed.actual_mm_s / 2000;
            ctx.beginPath();
            ctx.moveTo(gx - Math.cos(spoke) * scale * .16, gy - Math.sin(spoke) * scale * .12);
            ctx.lineTo(gx + Math.cos(spoke) * scale * .16, gy + Math.sin(spoke) * scale * .12);
            ctx.stroke();
          }
        }
        if (id === "bridge") {
          const x = r.x + r.w / 2;
          for (let i = 0; i < 10; i++) {
            const y = r.y - 1.8 + i * .18;
            const z = rise * (i + 1) / 10;
            block(centred(x, y, r.w * .86, .18), z, "#344447", "#747d75", Math.max(0,z-.17));
            block(centred(x, r.y + r.h + 1.8 - i * .18, r.w * .86, .18), z, "#344447", "#747d75", Math.max(0,z-.17));
          }
          for (const side of [-1, 1]) {
            block({x:x + side * (r.w / 2 - .06), y:r.y, w:.06, h:r.h}, rise + .57, "#606153", "#c0a772", rise+.50);
          }
        }
        if (name) {
          const [x, y] = project(r.x + r.w / 2, r.y + r.h, rise * .43);
          tag(name.toUpperCase(), x, y);
          bank.world(ctx, workingPosts.has(id) ? "fl-post-staffed" : "fl-post-vacant", x + r.w * scale * .42, y - 5, scale);
        }
      });
    }
    const washHousing = fixture("wash");
    depth(washHousing.y + .58, () => {
      const {x, y, w} = washHousing;
      const metresPoint = (dx:number, dy:number): Point => [(x+dx)*1000, (y+dy)*1000];
      groundLine(metresPoint(.27,.35),metresPoint(w-.27,.35),"#a0b4ad",.10,1.22);
      for (const [bayX] of geometry.wash) {
        groundLine([bayX, (y+.35)*1000],[bayX,(y+.73)*1000],"#abbeb5",.075,1.17);
      }
    });
    for (const [point, filled] of geometry.wash.map((point, i) => [point, state.items.find(item => item.location === "wash" && item.slot === i)] as const)) {
      const [x, y] = metres(point);
      depth(y + .8, () => {
        block(centred(x, y, 1.03, .80), .83, "#3a6772", filled?.quality === "clean" ? "#8abbac" : "#394d51");
        if (filled && filled.quality !== "clean") {
          groundLine([point[0]-320, point[1]-270], [point[0]+30, point[1]+220], "#a6e1e1ba", .035, .89);
          groundLine([point[0]+295, point[1]-270], [point[0]+40, point[1]+220], "#a6e1e1ba", .035, .89);
        }
      });
    }
    for (const point of geometry.output) {
      const [x, y] = metres(point);
      const [px, py] = project(x, y, .76);
      depth(y + .65, () => bank.world(ctx, "fl-rack-cradle", px, py, scale));
      depth(y + .78, () => bank.world(ctx, "fl-rack-lip", px, py, scale));
    }

    const register = geometry.desk.surface;
    const desk = {x:register.x / 1000, y:register.y / 1000, w:register.w / 1000, h:register.h / 1000};
    const [deskPX, deskPY] = project(desk.x + desk.w * .63, desk.y + desk.h);
    depth(desk.y - .02, () => sprite("desk-back", 0, deskPX, deskPY, .71));
    depth(desk.y + desk.h / 2, () => {
      block(desk, .8, "#51483b", "#9c805a");
      footprint(centred(desk.x + desk.w / 2, desk.y + desk.h * .78, .39, .27), "#d6c399", .82);
      block(centred(desk.x + desk.w / 2, desk.y + .24, .25, .27), .93, "#343e38",
        w.checkout.reader_ready_tick !== null ? "#aadbab" : "#6c7461");
    });
    const inspection = geometry.doors.inspection;
    const [ix, iy] = metres(inspection.p);
    const hinge: Point = [inspection.p[0] - inspection.width / 2, inspection.p[1]];
    const passageOpen = w.admission_policy === "lift_bar" || w.admission_policy === "all_clear" ||
      w.crew_waiting.length === 0 && w.phase === "working";
    const [, lift, parked] = opening ? at(boomTrack, tick) : [0, passageOpen ? 24 : 0, passageOpen];
    depth(iy, () => {
      block(centred(ix - inspection.width / 2000, iy, .26, .32), .81, "#323b38", "#ba975e");
      const reach = Math.cos(lift / 24 * Math.PI / 2);
      const end: Point = [Math.round(hinge[0] + inspection.width * reach), Math.round(hinge[1] + (parked ? inspection.width : -320 * lift / 24))];
      groundLine(hinge, end, "#453e2b", .16, .78);
      groundLine(hinge, end, "#d2af67", .095, .84);
      for (let step = 1; step <= 5; step += 2) {
        const section = (n: number): Point => [Math.round(hinge[0] + (end[0] - hinge[0]) * n / 6), Math.round(hinge[1] + (end[1] - hinge[1]) * n / 6)];
        groundLine(section(step), section(step + .48), "#292f2d", .10, .845);
      }
    });
    for (const [id, {face, stand}] of Object.entries(geometry.intercoms)) {
      const [x, y] = metres(face);
      const contact = id === "intercom.conveyor" && state.agents.some(actor =>
        Math.hypot(actor.x_mm - stand[0], actor.y_mm - stand[1]) <= 250 && actor.facing_mm[1] < 0 &&
        (actor.id === "LIMEN" || actor.id === "STILETTO"));
      depth(y + .1, () => {
        block(centred(x, y, .68, .30), 1.05, "#354649", "#7b877e");
        const [px, py] = project(x + .19, y + .05, 1.08);
        ctx.fillStyle = contact ? w.call.stage === "ringing" ? "#ffcd6f" : "#a0e7ca" : "#626c5d";
        if (contact) { ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle; }
        ctx.fillRect(px - 2, py - 2, 5, 4);
        ctx.shadowBlur = 0;
      });
    }
    const [sx, sy] = metres(switchPoint);
    depth(sy + .01, () => {
      block(centred(sx, sy, .57, .33), .9, "#3d4d46", "#8b946d");
      const [px, py] = project(sx, sy, .96);
      ctx.fillStyle = w.speed.actual === "stopped" ? "#f68e75" : "#9ee4af";
      ctx.fillRect(px - 4, py - 2, 8, 4);
    });

    const truck = fixture("truck");
    const offset = (opening && w.truck.id === "truck-1" ? at(truckTrack, tick)[1] : w.truck.offset_mm) / 1000;
    const truckId = w.truck.id;
    if (truckId) {
      depth(truck.y - .5, () => {
        const r = {...truck, x:truck.x + offset};
        // LEVEL's west gate backs the open bed in tail first. Paint separate cab,
        // deck, rails and wheel pairs so the four occupied seats remain exposed.
        for (const x of [r.x + 1.1, r.x + r.w - 1.05]) {
          for (const y of [r.y - .12, r.y + r.h + .12]) block(centred(x, y, .99, .37), .32, "#162023", "#424b48");
        }
        block(r, .63, "#313d3d", "#78796d");
        block({x:r.x - .11, y:r.y + .24, w:.23, h:r.h - .48}, .47, "#252f30", "#979680", .29);
        block({x:r.x + .10, y:r.y + .12, w:r.w * .26, h:r.h - .24}, 1.61, "#414c4e", "#a39472");
        footprint({x:r.x + .30, y:r.y + .31, w:.33, h:r.h - .62}, "#253e46", 1.62);
        for (const y of [r.y + .22, r.y + r.h - .37]) {
          footprint({x:r.x + .66,y,w:1.00,h:.14},"#2a3d40",1.62);
          footprint({x:r.x + r.w - .15,y,w:.1,h:.17},"#d37a57",.68);
        }
        footprint({x:r.x + 2.05, y:r.y + .11, w:r.w - 2.23, h:r.h - .22}, "#514d40", .66);
        for (let i = 1; i < 5; i++) {
          footprint({x:r.x + 2.18, y:r.y+.19+i*(r.h-.40)/5, w:r.w - 2.38, h:.045}, "#9b917b", .67);
        }
        for (const y of [r.y + .08, r.y + r.h - .16])
          block({x:r.x + 2, y, w:r.w - 2, h:.09}, .89, "#525c55", "#a1a58d");
        const [tx, ty] = project(r.x + r.w / 2, r.y + r.h + .61);
        tag(truckId.toUpperCase().replace("-", " "), tx, ty);
      });
    } else {
      const unload = geometry.doors.unload;
      const [x, y] = metres(unload.p);
      depth(y, () => block(centred(x, y, .26, unload.width / 1000), 1.36, "#474f50", "#8d8976"));
    }
  }

  function tray(item: DaysItem, x: number, y: number, z: number) {
    const ink = item.clean_credited ? "#e5c496" : item.quality === "clean" ? "#b0ddd0" : item.quality === "damaged" ? "#a66758" : "#ca9281";
    block(centred(x,y,.73,.54),z,"#20292d","#637679",z-.11);
    const [px, py] = project(x, y, z + .018);
    const unit = scale * .36;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.moveTo(px - .70 * unit, py + .24 * unit);
    if (item.clean_credited) {
      ctx.lineTo(px - .77 * unit, py - .12 * unit);
      ctx.lineTo(px - .43 * unit, py - .39 * unit);
      ctx.lineTo(px + .50 * unit, py - .39 * unit);
      ctx.lineTo(px + .73 * unit, py - .10 * unit);
    } else {
      ctx.quadraticCurveTo(px - .88 * unit, py - .29 * unit, px - .48 * unit, py - .23 * unit);
      ctx.quadraticCurveTo(px - .30 * unit, py - .57 * unit, px - .03 * unit, py - .32 * unit);
      ctx.quadraticCurveTo(px + .22 * unit, py - .50 * unit, px + .32 * unit, py - .30 * unit);
      ctx.quadraticCurveTo(px + .79 * unit, py - .33 * unit, px + .74 * unit, py + .07 * unit);
    }
    ctx.lineTo(px + .54 * unit, py + .24 * unit);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = item.quality === "clean" ? "#537e75" : "#76565a";
    ctx.lineWidth = Math.max(1, unit * .08);
    ctx.beginPath();
    ctx.moveTo(px - .43 * unit, py + .03 * unit);
    ctx.lineTo(px - .18 * unit, py - .13 * unit);
    ctx.lineTo(px + .08 * unit, py - .01 * unit);
    ctx.lineTo(px + .30 * unit, py - .17 * unit);
    ctx.lineTo(px + .50 * unit, py);
    ctx.stroke();
    if (scale > 19 || item.location === "truck" || item.id === w.next_tray?.id) {
      tag(`#${item.number}`,px,py - 4,item.id === w.next_tray?.id ? "#bff1df" : "#f3dbad");
    }
  }
  const stock = state.items.filter(item => item.kind !== "card" && !item.loss && item.x_mm !== undefined && item.y_mm !== undefined);
  for (const item of stock.filter(item => !item.holder_id)) {
    const x = item.x_mm! / 1000, y = item.y_mm! / 1000;
    const z = item.location === "belt" || item.location === "press" ? .58 :
      item.location === "wash" ? .94 : item.location === "truck" ? .72 : .79;
    const seat = item.location === "press" ? press.y + press.h * .70 : y + (item.location === "wash" ? .88 : item.location === "output" ? .71 : .09);
    depth(seat, () => tray(item, x, y, z));
  }

  const labels: Label[] = [];
  const before = new Map(prior?.agents.map(actor => [actor.id, actor]));
  function actorHand(px: number, py: number, hand: Point, pedal = false) {
    const [x, y] = project(...metres(hand), pedal ? .06 : .85);
    if (Math.hypot(px - x, py - y) > scale * 1.9) return;
    ctx.strokeStyle = pedal ? "#a3abaa" : "#d1b38a";
    ctx.lineWidth = Math.max(1, scale * .06);
    ctx.beginPath();
    ctx.moveTo(px, py - scale * (pedal ? .17 : .62));
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = "#e5c69a";
    ctx.fillRect(x - 2, y - 2, 4, 4);
  }
  for (const actor of state.agents) {
    const {id, x_mm:x, y_mm:y, facing_mm:[dx, dy]} = actor;
    const [px, py] = project(x / 1000, y / 1000, actor.on_bed ? .63 : 0);
    if (px < -scale * 2 || px > width + scale * 2 || py < -scale || py > height + scale * 2) continue;
    const previous = before.get(id);
    const walking = actor.walking || !!previous && Math.hypot(x - previous.x_mm, y - previous.y_mm) > 14;
    const direction = dy < -100 ? "N" : "S";
    const gait = walking ? Math.floor(w.factory_tick / 2.6) % 8 : 0;
    const supervisor = id === "LIMEN" || id === "STILETTO";
    const key = supervisor ? `char-${id.toLowerCase()}-check` :
      `char-${id === "max" ? "max" : "bob"}-walk-${direction}`;
    const authored = opening && hands[id] ? at(hands[id] as [number, ...unknown[]][], tick) : undefined;
    const atReceiver = id === w.call.caller && dy < 0 &&
      Math.hypot(x - receiver.stand[0], y - receiver.stand[1]) <= 250;
    const reserved = !walking && stock.find(item => item.reserved_by === id && !item.holder_id);
    const workContact = reserved ? [reserved.x_mm!, reserved.y_mm!] as Point : undefined;
    const contact = authored && typeof authored[1] === "number" && typeof authored[2] === "number" ? [authored[1], authored[2]] as Point :
      atReceiver ? receiver.face : id === "kit" && w.speed.stage === "switching" ? switchPoint : workContact;
    const size = (yard ? 1.17 : 1) * (supervisor ? .86 : id === "max" || id === "gus" ? .96 : id === "kit" || id === "jo" ? .82 : .90);
    const top = py - (bank.art.sheets[key]?.[4] ?? 70) * scale * size / 64;
    labels.push({id, x:px, y:py, top});
    depth(y / 1000 + .07, () => {
      ctx.fillStyle = "#09141685";
      ctx.beginPath(); ctx.ellipse(px + scale * .11, py + scale * .035, scale * .34, scale * .12, 0, 0, Math.PI * 2); ctx.fill();
      const mirror = Math.abs(dx) > Math.abs(dy) && dx < 0;
      if (mirror) {ctx.save(); ctx.translate(2 * px, 0); ctx.scale(-1, 1);}
      const pose = supervisor ? contact ? id === "LIMEN" ? 6 : 78 : 0 : gait;
      sprite(key, pose, px, py - (walking && supervisor && !reducedMotion ? Math.abs(Math.sin(w.factory_tick * .38)) * scale * .045 : 0), size);
      if (mirror) ctx.restore();
      if (palette[id]) {
        ctx.fillStyle = palette[id];
        ctx.fillRect(px - scale * .17, py - scale * .43, Math.max(2, scale * .20), Math.max(2, scale * .052));
      }
      if (contact) actorHand(px, py, contact, Boolean(authored?.[3]));
      const held = stock.find(item => item.holder_id === id);
      if (held) {
        const graspX = (held.x_mm === undefined ? x : held.x_mm) / 1000;
        const graspY = (held.y_mm === undefined ? y : held.y_mm) / 1000;
        const registered = Math.hypot(graspX - x / 1000, graspY - y / 1000) > .20;
        const hx = registered ? graspX : graspX + (dx < 0 ? -.38 : .38), hy = registered ? graspY : graspY + dy / 6000;
        actorHand(px, py, [hx * 1000, hy * 1000]);
        tray(held, hx, hy, .82 + (actor.on_bed ? .63 : 0));
      }
    });
  }

  const [, owner, cardX, cardY] = opening ? at(cardTrack, tick) : [0, "STILETTO", undefined, undefined];
  const credential = state.items.find(item => item.kind === "card" && item.owner_id === owner);
  if (credential && cardX !== undefined && cardY !== undefined) {
    const [cx, cy] = project(cardX / 1000, cardY / 1000, .87);
    depth(cardY / 1000 + 1.5, () => sprite("credential", 0, cx, cy, 1.25));
  } else if (!opening && w.phase === "checkout" && credential) {
    const holder = state.agents.find(actor => actor.id === credential.holder_id);
    if (holder) {
      const [cx, cy] = project(holder.x_mm / 1000 + .30, holder.y_mm / 1000, .75);
      depth(holder.y_mm / 1000 + .16, () => sprite("credential", 0, cx, cy));
    }
  }
  layers.sort((a, b) => a.depth - b.depth);
  layers.forEach(layer => layer.draw());
  drawLabels(ctx,width,height,labels,captioned ? w.captions.map(cue => ({
    event_id:cue.event_id,speaker:cue.speaker_label,anchor:cue.speaker_label.split(" · ")[0],
    text:cue.text,tick:cue.presentation_tick,until:cue.presentation_tick + cue.duration_ticks,
  })) : []);
}
