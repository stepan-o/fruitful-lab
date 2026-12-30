"use client";

/** The classic studio shift-view, ported as a PURE PRESENTER of the verified kernel frame.
 * One canonical SVG ground (zones, walls, doorway gaps, galleries, room objects, labels) plus
 * compact conveyor linework, shift desk/ledger, intercom, checkout boom, ID card, truck shutter
 * and live crew/stock art. No simulation, no timers, no interactive console: redraw on frame
 * change only, so switching presentation cannot change the run.
 *
 * Approximations (the public projection carries no sim-internal pose): task grips / boom lift /
 * belt phase are derived from duty, post, operation_ticks and world.phase instead of the old
 * TruckRun snapshot; wash timers use operation_ticks; the desk/ledger/intercom sit at the
 * canonical Security register anchor rather than the authored study desk. */
import {useEffect} from "react";
import type {DaysRender, DaysState} from "@/lib/loopforge/engine/days-profile";
import geom from "@/lib/loopforge/intro/geometry.json";
import canonical from "@/lib/loopforge/spatial/approved-factory.json";
import {GALLERIES, PORTALS, portalRect} from "@/lib/loopforge/spatial/floor";

type Props = {frame: {tick: number; state: DaysState}; render: DaysRender; captioned: boolean; onReady?: () => void};

const conveyor = geom.zones.find(z => z.id === "conveyor")!;
const OX = Math.min(...conveyor.polygon.map(p => p[0])), OY = Math.min(...conveyor.polygon.map(p => p[1]));
const m = (x: number, y: number): [number, number] => [x / 1000 + OX, y / 1000 + OY];
// Generated spatial tiles are relative to the canonical shell origin (zones AND galleries).
const ORIGIN_PTS = geom.zones.flatMap(z => z.polygon)
  .concat(canonical.galleries.flatMap(g => [[g.x, g.y], [g.x + g.w, g.y + g.h]]));
const GOX = Math.min(...ORIGIN_PTS.map(p => p[0]));
const GOY = Math.min(...ORIGIN_PTS.map(p => p[1]));
const BOUNDS = (() => {
  const xs = ORIGIN_PTS.map(p => p[0]), ys = ORIGIN_PTS.map(p => p[1]);
  return {x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)};
})();
const ZONE_FILL: Record<string, string> = {security: "#273d3e", conveyor: "#413a31", lobby: "#36403a"};
const CAST: Record<string, string> = {
  sam: "#d9b373", jo: "#72cabc", kit: "#b3c67b", ed: "#d49b85", gus: "#acadd1",
  mae: "#cf9ca9", ben: "#89bace", lou: "#bca783", bob: "#e0c9a6",
  LIMEN: "#8ecac7", STILETTO: "#e08585",
};
const clock = (tick: number) => {
  const s = tick / 20;
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
};

function viewBounds(frame: Props["frame"]) {
  let {x, y, w, h} = BOUNDS;
  let x1 = x + w, y1 = y + h;
  for (const a of frame.state.agents) {
    const p = m(a.x_mm, a.y_mm);
    x = Math.min(x, p[0] - 2); y = Math.min(y, p[1] - 2);
    x1 = Math.max(x1, p[0] + 2); y1 = Math.max(y1, p[1] + 2);
  }
  return {x, y, w: x1 - x, h: y1 - y};
}

export function StudioPresenter({frame, render, captioned, onReady}: Props) {
  useEffect(() => { onReady?.(); }, [onReady]);
  const b = viewBounds(frame);
  const w = frame.state.world;
  const lines = w.captions.filter(c => c.presentation_tick <= w.presentation_tick && w.presentation_tick < c.presentation_tick + c.duration_ticks);
  const register = canonical.anchors.find(a => a.name === "Register clerk")?.floor ?? [28.2875, 40.4375];
  const hinge = geom.gate.hinge;
  const boomLift = w.phase === "checkout" ? 1 : 0;
  const truck = w.truck;
  return <div style={{position: "relative", width: "100%", height: "100%"}}>
    <svg viewBox={`${b.x - 2} ${b.y - 2} ${b.w + 4} ${b.h + 4}`} style={{width: "100%", height: "100%", display: "block", background: "#142824"}} role="img" aria-label="Studio shift view of the canonical factory">
      <rect x={b.x - 2} y={b.y - 2} width={b.w + 4} height={b.h + 4} fill="#142824"/>
      {geom.zones.map(z => <path key={z.id} d={z.polygon.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ") + "Z"} fill={ZONE_FILL[z.id] ?? "#293633"}/>)}
      {GALLERIES.map((g, i) => <rect key={i} x={g.x / 8 + GOX} y={g.y / 8 + GOY} width={g.w / 8} height={g.h / 8} fill="#465548"/>)}
      {["L2", "L3", "D1", "D2", "D3"].flatMap(id => ((geom.roomObjects as Record<string, {x: number; y: number; w: number; h: number}[]>)[id] ?? []).map((r, i) =>
        <rect key={id + i} x={r.x} y={r.y} width={r.w} height={r.h} fill="#59675c" stroke="#829381" strokeWidth={.06}/>))}
      {geom.walls.map((r, i) => <line key={i} x1={r.x} y1={r.y} x2={r.x + r.w} y2={r.y + r.h} stroke="#a6b2a1" strokeWidth={.18}/>)}
      {PORTALS.map(p => {
        const r = portalRect(p);
        const mx = (r.x + r.w / 2) / 8 + GOX, my = (r.y + r.h / 2) / 8 + GOY;
        if (mx < BOUNDS.x || mx > BOUNDS.x + BOUNDS.w || my < BOUNDS.y || my > BOUNDS.y + BOUNDS.h) return null;
        const locked = canonical.portals.find(q => q.id === p.id)?.initialAccess === "locked";
        return <rect key={p.id} x={r.x / 8 + GOX} y={r.y / 8 + GOY} width={r.w / 8} height={r.h / 8} fill={locked ? "#c3a67a" : "#727766"}/>;
      })}
      {geom.zones.map(z => <text key={z.id} x={z.rect.x + 1.2} y={z.rect.y + 2.2} fill="#b6c6ad" fontSize={1.5} fontFamily="monospace">{(z.short || z.id).toUpperCase()}</text>)}
      {/* compact conveyor linework + fixtures, anchored into the canonical frame */}
      <polyline points={render.geometry.belt.map(p => m(p[0], p[1]).join(",")).join(" ")} fill="none" stroke="#8ecac7" strokeWidth={.14}/>
      {Object.entries(render.geometry.fixtures).map(([id, box]) => {
        const p = m(box.x, box.y);
        return <g key={id}>
          <rect x={p[0]} y={p[1]} width={box.w / 1000} height={box.h / 1000} fill="#6b7a6e" stroke="#829381" strokeWidth={.06}/>
          <text x={p[0]} y={p[1] - .35} fill="#d9c796" fontSize={.8} fontFamily="monospace">{id.toUpperCase()}</text>
        </g>;
      })}
      {/* shift desk + ledger at the canonical register anchor (approximation of the study desk) */}
      <rect x={register[0] - 1.1} y={register[1] + .6} width={2.2} height={1.0} rx={.09} fill="#59675c" stroke="#829381" strokeWidth={.06}/>
      <rect x={register[0] - .21} y={register[1] + 1.4} width={.42} height={.32} rx={.02} fill="#d9c796"/>
      {/* intercom receiver + lamp: lit while a call is live */}
      <rect x={register[0] + 1.3} y={register[1] + .7} width={.65} height={.26} rx={.05} fill="#59675c"/>
      <circle cx={register[0] + 1.5} cy={register[1] + .68} r={.07} fill={w.call.caller ? "#e3bc61" : "#4a5a50"}/>
      {/* checkout boom at the inspection hinge: raised during checkout */}
      <line x1={hinge[0]} y1={hinge[1]} x2={hinge[0] + 2.9 * Math.cos(boomLift * Math.PI / 2)} y2={hinge[1] - 2.9 * Math.sin(boomLift * Math.PI / 2) - .32 * boomLift} stroke="#c3a67a" strokeWidth={.12}/>
      {/* ID card while a caller is at the gate */}
      {w.call.caller && <rect x={hinge[0] - .18} y={hinge[1] - .5} width={.36} height={.25} fill="#e3bc61"/>}
      {/* west truck shutter: closed bar when no truck, open gap + truck bed otherwise */}
      {truck.id
        ? <rect x={hinge[0] - 3.4} y={hinge[1] - 1.55 + (truck.offset_mm / 1000)} width={2.6} height={3.1} rx={.1} fill="#59675c" stroke="#829381" strokeWidth={.08}/>
        : <line x1={hinge[0] - .8} y1={hinge[1] - 1.55} x2={hinge[0] - .8} y2={hinge[1] + 1.55} stroke="#727766" strokeWidth={.2}/>}
      {/* stock trays + wash timers */}
      {frame.state.items.map(it => {
        if (it.x_mm === undefined || it.y_mm === undefined) return null;
        const p = m(it.x_mm, it.y_mm);
        return <g key={String(it.id)}>
          <rect x={p[0] - .35} y={p[1] - .28} width={.7} height={.56} rx={.05} fill={it.kind === "card" ? "#e3bc61" : it.kind === "cortex" ? "#acadd1" : "#e08585"} stroke="#829381" strokeWidth={.05}/>
          {(it.operation_ticks ?? 0) > 0 && <circle cx={p[0]} cy={p[1] - .48} r={.1} fill="#8ecac7"/>}
        </g>;
      })}
      {/* crew robot silhouettes: body + head + facing tick + duty ring, staggered labels */}
      {frame.state.agents.map((a, i) => {
        const p = m(a.x_mm, a.y_mm);
        const f = m(a.facing_mm?.[0] ?? 0, a.facing_mm?.[1] ?? 1);
        const dx = f[0] - OX, dy = f[1] - OY;
        const len = Math.hypot(dx, dy) || 1;
        return <g key={a.id}>
          <rect x={p[0] - .31} y={p[1] - .43} width={.62} height={.86} rx={.08} fill="#3a4a44" stroke={CAST[a.id] ?? "#cfd8cf"} strokeWidth={a.walking ? .1 : .06}/>
          <circle cx={p[0]} cy={p[1] - .21} r={.21} fill={CAST[a.id] ?? "#cfd8cf"}/>
          <line x1={p[0]} y1={p[1] - .21} x2={p[0] + (dx / len) * .3} y2={p[1] - .21 + (dy / len) * .3} stroke="#111b19" strokeWidth={.07}/>
          <text x={p[0] + .45} y={p[1] + (i % 2 ? 1.1 : -.6)} fill="#e8efe6" fontSize={.8} fontFamily="monospace">{a.id}</text>
        </g>;
      })}
    </svg>
    {/* read-only status strip */}
    <div style={{position: "absolute", left: 12, top: 12, display: "flex", gap: 10, background: "#0d1a17e6", padding: "6px 10px", color: "#e8efe6", fontSize: 12, fontFamily: "monospace"}}>
      <span>DAY {w.day} {clock(frame.tick)}</span>
      <span>{truck.id ? `Gate · ${truck.phase}` : "Gate clear"}</span>
      <span>Drive {(w.speed.actual_mm_s / 1000).toFixed(2)} m/s</span>
      <span>{w.quota.clean_total}/{w.quota.target} clean</span>
    </div>
    {captioned && lines.length > 0 && <div style={{position: "absolute", left: 12, bottom: 12, right: 12, display: "grid", gap: 4}}>
      {lines.map(c => <p key={c.event_id} style={{margin: 0, background: "#0d1a17e6", padding: "6px 10px", color: "#e8efe6", fontSize: 13}}>
        <strong style={{color: "#d7bb80"}}>{c.speaker_label}</strong> {c.text}
      </p>)}
    </div>}
  </div>;
}