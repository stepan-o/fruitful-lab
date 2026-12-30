"use client";

/** Classic overhead rehearsal presenter: a port of the deleted canvas rehearsal player's
 * visual language (zone fills, checkpoint deck, machine art, cast tokens with facing and
 * speaking rings, collision-avoided name labels) as a PURE function of the verified kernel
 * frame. No simulation, no transport, no timers: redraw on frame/size change only.
 * Approximations vs the old player: micro-pose cues (kneel/strike/jaw/rinse) are derived
 * from duty/post/operation_ticks instead of the retired score cue labels; the gate boom
 * follows world.truck phase instead of authored gate keyframes; trails use a capped
 * viewer-side pose ring buffer instead of resampling authored tracks. */
import {useEffect, useRef, useState} from "react";
import type {DaysRender, DaysState} from "@/lib/loopforge/engine/days-profile";
import geom from "@/lib/loopforge/intro/geometry.json";
import canonical from "@/lib/loopforge/spatial/approved-factory.json";

// In-app geometry only (the bundler cannot reach docs/): intro geometry supplies walls and
// fixtures; the canonical source supplies galleries and the staff-entrance/threshold spans.
const staff = canonical.portals.find(p => p.id === "staff-entrance")!;
const threshold = canonical.portals.find(p => p.id === "security-conveyor")!;
const floor = {
  ...geom,
  galleries: canonical.galleries,
  reserves: [] as {rect: {x: number; y: number; w: number; h: number}}[],
  exit: {x: staff.span[0][0], y: staff.span[0][1], w: staff.span[1][0] - staff.span[0][0]},
  doorway: {x: threshold.span[0][0], y: threshold.span[0][1] - .25, w: threshold.span[1][0] - threshold.span[0][0], h: .5},
};

type Props = {
  frame: {tick: number; state: DaysState};
  render: DaysRender;
  captioned: boolean;
  onReady?: () => void;
};

const COLOURS: Record<string, string> = {
  bob: "#f7bf78", sam: "#75c5ac", ed: "#c8b0e6", max: "#f0ce68", jo: "#86b9e8",
  gus: "#e79578", mae: "#beaf83", kit: "#8fcacb", lou: "#e6aab6", ben: "#a6bd85",
  LIMEN: "#74e5eb", STILETTO: "#ff9273", BELL: "#e4d4aa",
};
const OX = 18.6875, OY = 44.4375;
const m = (x: number, y: number): [number, number] => [x / 1000 + OX, y / 1000 + OY];
const ROOM_FILL: Record<string, string> = {security: "#273d3e", conveyor: "#413a31", lobby: "#36403a"};
const BOUNDS = (() => {
  const pts = floor.zones.flatMap(z => z.polygon)
    .concat(floor.galleries.map(g => [g.x, g.y]))
    .concat([[floor.exit.x, floor.exit.y + 16]]);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return {x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)};
})();

/** Shared camera: kernel shot framing when present, else whole-factory fit.
 * Studio uses the same centre/span so both presentations zoom identically. */
export function shotCamera(state: DaysState, world: DaysState["world"]): {centre: [number, number]; span: [number, number]} {
  let centre: [number, number] = [BOUNDS.x + BOUNDS.w / 2, BOUNDS.y + BOUNDS.h / 2];
  let span: [number, number] = [BOUNDS.w + 4, BOUNDS.h + 4];
  const shot = world.shot;
  if (shot && shot.targets.length) {
    const pts = shot.targets.map(t => {
      if (typeof t === "string") {
        const a = state.agents.find(x => x.id === t);
        return a ? m(a.x_mm, a.y_mm) : centre;
      }
      return m(t[0], t[1]);
    });
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    centre = [(Math.min(...xs) + Math.max(...xs)) / 2 + shot.offset_mm[0] / 1000,
      (Math.min(...ys) + Math.max(...ys)) / 2 + shot.offset_mm[1] / 1000];
    span = [Math.max(14, Math.max(...xs) - Math.min(...xs) + 8), Math.max(11, Math.max(...ys) - Math.min(...ys) + 7)];
  }
  return {centre, span};
}

function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, deps: unknown[]) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({w: 0, h: 0});
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height)}));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const surface = ref.current;
    const ctx = surface?.getContext("2d", {alpha: false});
    if (!surface || !ctx || !size.w || !size.h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    surface.width = Math.round(size.w * dpr); surface.height = Math.round(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, size.w, size.h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, ...deps]);
  return ref;
}

export function ClassicOverheadPresenter({frame, captioned, onReady}: Props) {
  useEffect(() => { onReady?.(); }, [onReady]);
  const trail = useRef<Map<string, [number, number][]>>(new Map());
  const state = frame.state;
  const world = state.world;
  const ref = useCanvas((ctx, width, height) => {
    const {centre, span} = shotCamera(state, world);
    const scale = Math.min(width / span[0], height / span[1]);
    const project = ([x, y]: [number, number]): [number, number] =>
      [(x - centre[0]) * scale + width / 2, (y - centre[1]) * scale + height / 2];
    const box = (x: number, y: number, w: number, h: number, fill?: string, stroke?: string) => {
      const [sx, sy] = project([x, y]);
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(sx, sy, w * scale, h * scale); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(sx, sy, w * scale, h * scale); }
    };
    const line = (pts: [number, number][], colour: string, weight = 1, dash: number[] = []) => {
      ctx.beginPath();
      pts.forEach((p, i) => { const [x, y] = project(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.strokeStyle = colour; ctx.lineWidth = weight; ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
    };
    const ellipse = (p: [number, number], rx: number, ry: number, fill?: string, stroke?: string) => {
      const [x, y] = project(p);
      ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx * scale), Math.max(.1, ry * scale), 0, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
    };
    const label = (p: [number, number], txt: string, colour: string, size = 10, align: CanvasTextAlign = "center") => {
      const [x, y] = project(p);
      ctx.font = "600 " + size + "px ui-monospace,monospace"; ctx.textAlign = align; ctx.textBaseline = "middle";
      ctx.fillStyle = colour; ctx.fillText(txt, x, y);
    };

    ctx.fillStyle = "#142824"; ctx.fillRect(0, 0, width, height);
    for (const z of floor.zones) {
      ctx.beginPath();
      z.polygon.forEach((p, i) => { const [x, y] = project(p as [number, number]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.closePath(); ctx.fillStyle = ROOM_FILL[z.id] ?? "#293633"; ctx.fill();
    }
    const left = Math.floor(centre[0] - width / scale / 2), top = Math.floor(centre[1] - height / scale / 2);
    for (let x = left; x < left + width / scale + 2; x++) line([[x, top], [x, top + height / scale + 2]], x % 5 ? "#d9e6cb0b" : "#d9e6cb16");
    for (let y = top; y < top + height / scale + 2; y++) line([[left, y], [left + width / scale + 2, y]], y % 5 ? "#d9e6cb0b" : "#d9e6cb16");
    // Checkpoint deck + queue rails (security floor).
    const sec = floor.zones.find(z => z.id === "security")!;
    const deck = {x: sec.rect.x + .6, y: sec.rect.y + .6, w: sec.rect.w - 1.2, h: sec.rect.h - 1.2};
    box(deck.x, deck.y, deck.w, deck.h, "#1c2c30", "#465657");
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = deck.x + .1 + col * (deck.w / 4), y = deck.y + .1 + row * (deck.h / 4);
      box(x, y, deck.w / 4 - .1, deck.h / 4 - .1, (col + row) % 3 === 0 ? "#273a3c" : "#243438", "#304448");
    }
    for (const r of floor.reserves.map(q => q.rect)) { ctx.setLineDash([3, 4]); box(r.x, r.y, r.w, r.h, "#7a9e7f0b", "#71857266"); ctx.setLineDash([]); }
    for (const g of floor.galleries) box(g.x, g.y, g.w, g.h, "#465548");
    for (const id of ["L2", "L3", "D1", "D2", "D3"]) for (const r of (floor.roomObjects as Record<string, {x: number; y: number; w: number; h: number}[]>)[id] ?? []) box(r.x, r.y, r.w, r.h, "#59675c", "#829381");
    for (const r of floor.walls) line([[r.x, r.y], [r.x + r.w, r.y + r.h]], "#a6b2a1", Math.max(1, .18 * scale));
    for (const p of floor.portals) box(p.rect.x, p.rect.y, p.rect.w, p.rect.h, p.initialAccess === "locked" ? "#c3a67a" : "#727766");
    const hall = floor.zones.find(z => z.id === "conveyor")!.rect;
    box(hall.x, hall.y, hall.w, hall.h, "#362e29", "#817464");
    // Staff entrance sign + lamps.
    const ex = floor.exit, cx = ex.x + ex.w / 2;
    box(ex.x, ex.y - .55, ex.w, 1.1, "#62615a");
    box(cx - 4.15, ex.y - 4.05, 8.3, 1.65, "#273630", "#bd9e67");
    label([cx, ex.y - 3.56], "LOOPFORGE", "#f6d696", Math.max(10, Math.min(19, scale * .85)));
    label([cx, ex.y - 2.86], "AI BRAIN FACTORY", "#d9c497", Math.max(7, Math.min(10, scale * .52)));
    label([cx, ex.y + 14.4], "OUTSIDE   /   SOUTH YARD", "#89b6a3", 10);

    // Machine art per fixture kind.
    const stopped = world.phase === "complete" || world.speed.actual === "stopped";
    for (const q of floor.fixtures) {
      const {x, y, w: fw, h} = q.rect, fcx = x + fw / 2, fcy = y + h / 2;
      if (q.kind === "rail") {
        line([[fcx, y], [fcx, y + h]], "#0c191d", Math.max(3, scale * .29));
        line([[fcx, y], [fcx, y + h]], "#697c7b", Math.max(2, scale * .17));
        continue;
      }
      if (q.kind === "drain") { box(x, y, fw, h, "#112422", "#bdc7af"); continue; }
      if (q.kind === "desk") {
        box(x, y, fw, h, "#465553", "#8a9891");
        box(x + .15, y + .15, fw * .48, h * .66, q.id === "register" ? "#f3deb4" : "#95c7c1");
        label([fcx, y + h + .38], q.name.toUpperCase(), "#e2dac4", Math.min(12, Math.max(8, scale * .49)));
        continue;
      }
      box(x - .08, y - .06, fw + .16, h + .2, "#252b28", "#6e6757");
      box(x, y, fw, h, "#655948", "#c4a77e");
      if (q.id === "intake") for (let i = .35; i < fw; i += .65) line([[x + i, y + .18], [x + i, y + h - .18]], "#c4aa81", 2);
      else if (q.id === "wash") {
        ellipse([fcx, fcy], 1.23, .74, "#3c6263", "#89b2ae");
        const washing = state.agents.some(a => a.post === "wash" && a.duty === "working");
        if (washing) for (let i = 0; i < 9; i++) { const k = (i * .29 + frame.tick * .09) % 1; line([[fcx - 1 + i * .24, fcy - .5], [fcx - .8 + i * .24, fcy - .2 + k * .7]], "#a5edee", 2); }
      } else if (q.id === "belt" || q.id === "bridge") for (let i = .15; i < fw - .15; i += .38) line([[x + i, y + .15], [x + i, y + h - .15]], "#ac9980", 2);
      else if (q.id === "press" || q.id === "forge") {
        const pressing = state.items.some(i => i.kind === "brain" && i.location === "press" && (i.operation_ticks ?? 0) > 0);
        for (const d of [-1, 1]) box(fcx + (d < 0 ? -1.46 : pressing ? .06 : .62), y + .13, pressing ? 1.4 : .86, h - .26, "#414c48", "#b1afa1");
      } else for (let i = .35; i < fw; i += .55) line([[x + i, y + .1], [x + i, y + h - .1]], "#c3b38f", 2);
      if (q.kind === "machine") {
        box(fcx - .66, y - .06, 1.32, .38, "#34413f", "#baa98b");
        box(fcx + .20, y + .01, .20, .16, stopped ? "#56615a" : "#bdcbae");
      }
      if (scale > 10) label([fcx, y + h + .55], q.name.toUpperCase(), "#f0d5a8", Math.max(9, Math.min(13, scale * .54)));
    }
    // Gate boom: raised while a truck is at the gate, else down.
    const hinge = m(floor.gate.hinge[0] * 1000, floor.gate.hinge[1] * 1000);
    const raised = Boolean(world.truck.id);
    line([hinge, [hinge[0] + (raised ? 0 : 2.9), hinge[1] - (raised ? 2.9 : 0)]], "#e8c477", 3);
    ellipse(hinge, .17, .17, "#e8c477", "#39453d");

    // Brain / cortex props from kernel items.
    for (const it of state.items) {
      if (it.kind === "card" || it.x_mm === undefined || it.y_mm === undefined) continue;
      const p = m(it.x_mm, it.y_mm);
      const done = it.delivered || it.location === "rack" || it.location === "logistics";
      const r = done ? .2 : .35;
      for (const dx of [-.35, .35]) ellipse([p[0] + dx * r, p[1]], r * .78, r, done ? "#cfae77" : "#edaaa0", "#603d37");
    }

    // Cast tokens with facing, speaking ring, trail and collision-avoided names.
    const voices = world.captions.filter(c => c.presentation_tick <= world.presentation_tick && world.presentation_tick < c.presentation_tick + c.duration_ticks);
    const names: {id: string; sx: number; sy: number; r: number; c: string}[] = [];
    for (const a of state.agents) {
      const p = m(a.x_mm, a.y_mm);
      const [sx, sy] = project(p);
      if (sx < -10 || sx > width + 10 || sy < -10 || sy > height + 10) continue;
      const c = COLOURS[a.id] ?? "#cfd8cf";
      const buf = trail.current.get(a.id) ?? [];
      buf.push(p); if (buf.length > 40) buf.shift();
      trail.current.set(a.id, buf);
      if (a.walking && buf.length > 2) line(buf.slice(-10), c + "88", 1.8, [3, 3]);
      const speaking = voices.some(v => v.speaker_label === a.id || v.speaker_label?.startsWith(a.id + " "));
      const checkpoint = world.phase === "intro" || world.phase === "morning";
      const boss = a.id === a.id.toUpperCase();
      const rad = (checkpoint && a.id === "LIMEN" ? .52 : boss ? .43 : .37);
      const angle = Math.atan2(a.facing_mm[1], a.facing_mm[0]);
      const dir = [Math.cos(angle), Math.sin(angle)], side = [-dir[1], dir[0]];
      const offset = (d: number, s: number): [number, number] => [p[0] + dir[0] * d + side[0] * s, p[1] + dir[1] * d + side[1] * s];
      if (speaking) ellipse(p, rad + .19, rad + .19, undefined, c);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(angle); ctx.scale(scale, scale);
      ctx.fillStyle = "#0a1615"; ctx.fillRect(-rad * .9, -rad * 1.15, rad * 1.8, rad * 2.3);
      ctx.fillStyle = checkpoint ? "#667674" : c; ctx.fillRect(-rad * .64, -rad, rad * 1.25, rad * 2);
      ctx.restore();
      ellipse(p, rad * .76, rad * .76, "#20332e", c);
      line([offset(rad * .14, -rad * .43), offset(rad * .7, 0), offset(rad * .14, rad * .43)], "#fff5d5", 2);
      if (boss) for (const d of (a.id === "LIMEN" ? [1] : [-1, 1])) line([offset(.12, d * .44), offset(.56, d * .56)], c, 2.5);
      if (scale > 10 || speaking) names.push({id: a.id, sx, sy, r: rad * scale, c});
    }
    const placed: number[][] = [];
    for (const {id, sx, sy, r, c} of names) {
      const fs = width < 600 ? 10 : 12;
      ctx.font = "600 " + fs + "px ui-monospace,monospace";
      const tw = ctx.measureText(id).width + 7, th = fs + 4;
      const slots = [[0, -r - th / 2 - 3], [0, r + th / 2 + 3], [tw / 2 + r + 3, 0], [-tw / 2 - r - 3, 0]];
      let best: number[] | null = null, bestPenalty = Infinity;
      for (const [dx, dy] of slots) {
        const x = Math.max(1, Math.min(width - tw - 1, sx + dx - tw / 2)), y = Math.max(1, Math.min(height - th - 1, sy + dy - th / 2));
        let penalty = 0;
        for (const rect of placed) penalty += Math.max(0, Math.min(x + tw, rect[0] + rect[2]) - Math.max(x, rect[0])) * Math.max(0, Math.min(y + th, rect[1] + rect[3]) - Math.max(y, rect[1]));
        if (penalty < bestPenalty) { bestPenalty = penalty; best = [x, y, tw, th]; }
        if (!penalty) break;
      }
      if (!best) continue;
      placed.push(best);
      const [x, y, bw, bh] = best;
      ctx.strokeStyle = c + "99"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x + bw / 2, y + bh / 2); ctx.stroke();
      ctx.fillStyle = "#15231fee"; ctx.fillRect(x, y, bw, bh);
      ctx.fillStyle = c; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(id, x + bw / 2, y + bh / 2);
    }
  }, [frame, state, world]);

  const lines = world.captions.filter(c => c.presentation_tick <= world.presentation_tick && world.presentation_tick < c.presentation_tick + c.duration_ticks);
  return <div style={{position: "relative", width: "100%", height: "100%"}}>
    <canvas ref={ref} style={{width: "100%", height: "100%", display: "block"}} aria-label="Classic overhead rehearsal"/>
    {captioned && lines.length > 0 && <div style={{position: "absolute", left: 12, bottom: 12, right: 12, display: "grid", gap: 4}}>
      {lines.map(c => <p key={c.event_id} style={{margin: 0, background: "#0d1a17e6", padding: "6px 10px", color: "#e8efe6", fontSize: 13}}>
        <strong style={{color: "#d7bb80"}}>{c.speaker_label}</strong> {c.text}
      </p>)}
    </div>}
  </div>;
}