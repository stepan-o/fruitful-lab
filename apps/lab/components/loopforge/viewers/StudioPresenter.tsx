"use client";

/** The classic studio shift-panel, ported as a PURE PRESENTER of the verified kernel frame.
 * Reproduces the old panel chrome (SYSTEMS REHEARSAL header, status line, REVISED FLOOR banner,
 * shot strip, caption block, tray inventory) around one canonical SVG ground with the old
 * procedural robot sprites (torso/head/legs/arms, duty accents, carry/tool poses).
 * No simulation, no timers, no second transport: the unified PlaybackBar drives play/seek;
 * this component redraws on frame change only, so switching presentation cannot change the run.
 *
 * Approximations (the public projection carries no sim-internal pose): task grips / blade /
 * press pedal / boom lift / belt phase derive from duty, post, holder_id, operation_ticks and
 * world.phase instead of the retired TruckRun snapshot; wash timers use operation_ticks.
 * The static compact `truck` fixture is NOT scenery: the truck is dynamic (world.truck) and
 * anchors at the WEST gate (dispatch-conveyor span), never at the Security inspection hinge. */
import {useEffect, useRef, type CSSProperties} from "react";
import {TICK_HZ, type DaysAgent, type DaysRender, type DaysState} from "@/lib/loopforge/engine/days-profile";
import geom from "@/lib/loopforge/intro/geometry.json";
import canonical from "@/lib/loopforge/spatial/approved-factory.json";
import {GALLERIES, PORTALS, portalRect} from "@/lib/loopforge/spatial/floor";
import {shotCamera} from "./ClassicPresenters";

type Props = {frame: {tick: number; state: DaysState}; render: DaysRender; captioned: boolean; onReady?: () => void};

const conveyor = geom.zones.find(z => z.id === "conveyor")!;
const OX = Math.min(...conveyor.polygon.map(p => p[0])), OY = Math.min(...conveyor.polygon.map(p => p[1]));
const m = (x: number, y: number): [number, number] => [x / 1000 + OX, y / 1000 + OY];
// Generated spatial tiles are relative to the canonical shell origin (zones AND galleries).
const ORIGIN_PTS = geom.zones.flatMap(z => z.polygon)
  .concat(canonical.galleries.flatMap(g => [[g.x, g.y], [g.x + g.w, g.y + g.h]]));
const GOX = Math.min(...ORIGIN_PTS.map(p => p[0]));
const GOY = Math.min(...ORIGIN_PTS.map(p => p[1]));
// Rooms at or before the Security checkpoint: ID cards are still in hand here; past it
// they are imagined left at Security until shift end, so only brains/cortex travel onward.
const PRE_SECURITY = new Set(["outside", "lobby", "dispatch", "security"]);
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
// West truck gate (freight shutter), from the canonical portal span — not the Security hinge.
const westSpan = canonical.portals.find(p => p.id === "dispatch-conveyor")!.span;
const GATE_X = westSpan[0][0], GATE_Y0 = westSpan[0][1], GATE_Y1 = westSpan[1][1];
const GATE_MID = (GATE_Y0 + GATE_Y1) / 2;

const clock = (tick: number) => {
  const tenths = Math.round((tick / TICK_HZ) * 10);
  return `${Math.floor(tenths / 600)}:${String((tenths % 600) / 10).padStart(4, "0")}`;
};
const SHOT_FALLBACK: Record<string, string> = {
  intro: "Front yard · the morning walk",
  morning: "Security · the morning gate",
  working: "Lattice Forge · the line",
  checkout: "Security · checkout",
  complete: "Day 1 · the bell",
};

const SIL: Record<string, {body: number; head: number; top: number; jaw?: boolean; neck?: boolean; eyes?: boolean; cap?: boolean; crest?: boolean; supervisor?: boolean}> = {
  max: {body: .52, head: .37, top: 1.42, jaw: true},
  lou: {body: .35, head: .28, top: 1.31, neck: true},
  bob: {body: .34, head: .29, top: 1.09, eyes: true},
  kit: {body: .39, head: .27, top: 1.15, cap: true},
  sam: {body: .54, head: .32, top: 1.23, cap: true},
  mae: {body: .35, head: .27, top: 1.25, crest: true},
  jo: {body: .36, head: .27, top: 1.14, eyes: true},
  ben: {body: .49, head: .31, top: 1.24, cap: true},
  ed: {body: .39, head: .29, top: 1.15, crest: true},
  gus: {body: .45, head: .31, top: 1.29, jaw: true, crest: true},
  LIMEN: {body: .43, head: .33, top: 1.43, jaw: true, cap: true},
  STILETTO: {body: .52, head: .28, top: 1.62, supervisor: true},
};

/** Procedural robot sprite ported from drawing.mjs robot(): shadow, legs with stride, torso,
 * arms (carry / tool reach), head with jaw/cap/crest/eyes/visor, supervisor shoulders+blade. */
function Robot({a, t, carry, move, labelAt}: {a: DaysAgent; t: number; carry?: string; move: boolean; labelAt: [number, number]}) {
  const profile = SIL[a.id] ?? {body: .4, head: .3, top: 1.2, eyes: true};
  const {body, head} = profile;
  const top = profile.top;
  const heading = a.facing_mm ?? [0, 1];
  const hl = Math.hypot(heading[0], heading[1]) || 1;
  const hx = heading[0] / hl, hy = heading[1] / hl;
  const bias = hx * .11;
  const phase = (a.id.charCodeAt(0) + (a.id.charCodeAt(1) || 0)) % 7;
  // Simplistic walking/interaction motion from the old panel: stride + tool reach when
  // active, idle sway / blink / carry sway when standing, so queued robots still read alive.
  const bob = move ? Math.sin(t * 12) * .04 : Math.sin(t * 2 + phase) * .015;
  const swing = move ? Math.sin(t * 11) : 0;
  const stride = swing * .26;
  const liftL = move ? Math.max(0, swing) * .07 : 0;
  const liftR = move ? Math.max(0, -swing) * .07 : 0;
  const blink = Math.sin(t * 1.3 + phase * 7) > .985;
  const sway = carry ? Math.sin(t * 3 + phase) * .03 : 0;
  const torso = -top * .61;
  const working = a.duty === "working" && a.post !== "";
  const hand: [number, number] = [hx * .53 + sway, torso + .38 + hy * .16];
  const reach = working ? Math.min(1, .35 + (1 + Math.sin(t * 5)) * .4) : 0;
  const arm: [number, number] = working ? [hx * .6 * reach, torso + .2 + hy * .6 * reach] : [body * .95, torso + .32];
  const left: [number, number] = carry ? [hand[0] - .24, hand[1]] : [-body * .95, torso + .34];
  const accent = CAST[a.id] ?? "#cfd8cf";
  const p = m(a.x_mm, a.y_mm);
  return <g transform={`translate(${p[0]},${p[1]})`}>
    <ellipse rx={.47} ry={.18} fill="#00000055"/>
    <g transform={`translate(0,${bob})`}>
      <path d={`M${-body * .33},${torso + .26} L-.25,-.3 L${-.19 + stride},${-.03 - liftL} M${body * .33},${torso + .26} L.25,-.3 L${.19 - stride},${-.03 - liftR}`} stroke="#b1cccd" strokeWidth={.12} strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <path d={`M${-body * .78},${torso - .2} H${body * .78} L${body * .48},${torso + .24} H${-body * .48}Z`} fill={accent} stroke="#111b19" strokeWidth={.05}/>
      {profile.neck && <line x1={bias} y1={torso - .10} x2={bias} y2={-top + .12} stroke="#b1cccd" strokeWidth={.12} strokeLinecap="round"/>}
      <path d={`M${-body * .76},${torso - .09} L${left[0]},${left[1]} M${body * .76},${torso - .09} L${carry ? hand[0] + .24 : arm[0]},${carry ? hand[1] : arm[1]}`} stroke="#b1cccd" strokeWidth={.12} strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <rect x={bias - head * .725} y={-top + .09 - (profile.jaw ? .21 : .155)} width={head * 1.45} height={profile.jaw ? .42 : .31} rx={.08} fill={accent} stroke="#111b19" strokeWidth={.05}/>
      {profile.jaw && <rect x={bias + .08 - head / 2} y={-top - .24 - .075} width={head} height={.15} rx={.04} fill={accent} stroke="#111b19" strokeWidth={.04}/>}
      {profile.cap && <line x1={bias - .29} y1={-top - .02} x2={bias + .29} y2={-top - .02} stroke="#d7bb80" strokeWidth={.06}/>}
      {profile.crest && <line x1={bias} y1={-top - .06} x2={bias + .04} y2={-top - .26} stroke="#d7bb80" strokeWidth={.06}/>}
      {profile.eyes
        ? (blink
          ? [-.08, .08].map(x => <line key={x} x1={bias + x - .04} y1={-top + .10} x2={bias + x + .04} y2={-top + .10} stroke="#111b19" strokeWidth={.03}/>)
          : [-.08, .08].map(x => <circle key={x} cx={bias + x} cy={-top + .10} r={.048} fill="#111b19"/>))
        : <line x1={bias - head * .42} y1={-top + .09} x2={bias + head * .42} y2={-top + .09} stroke="#111b19" strokeWidth={.07}/>}
      {profile.supervisor && <>
        <line x1={0} y1={-1.54} x2={0} y2={-1.41} stroke="#111b19" strokeWidth={.07}/>
        <circle cx={-body * .87} cy={torso - .17} r={.15} fill={accent}/>
        <circle cx={body * .87} cy={torso - .17} r={.15} fill={accent}/>
        <line x1={-.57} y1={torso + .33} x2={-.8} y2={torso + .62} stroke="#e08585" strokeWidth={.07}/>
        <line x1={.57} y1={torso + .33} x2={.8} y2={torso + .62} stroke="#e08585" strokeWidth={.07}/>
      </>}
      {/* Carried item by kind: ID cards are small gold cards, not brain cradles. */}
      {carry && <g transform={`translate(${hand[0]},${hand[1]}) scale(.64)`}>
        {carry === "card"
          ? <rect x={-.3} y={-.22} width={.6} height={.42} rx={.05} fill="#e3bc61" stroke="#111b19" strokeWidth={.05}/>
          : <>
              <path d="M-.68,-.22 H.68 L.50,.46 H-.50Z" fill="#59675c" stroke="#829381" strokeWidth={.06}/>
              <path d="M-.34,.17 L-.42,-.05 L-.21,-.29 H.22 L.43,-.06 L.34,.17Z" fill={carry === "cortex" ? "#acadd1" : "#e08585"}/>
            </>}
      </g>}
    </g>
    <text x={labelAt[0]} y={labelAt[1]} fill="#e8efe6" fontSize={.8} fontFamily="monospace" textAnchor="middle">{a.id}</text>
  </g>;
}

export function StudioPresenter({frame, render, captioned, onReady}: Props) {
  useEffect(() => { onReady?.(); }, [onReady]);
  const w = frame.state.world;
  // Same camera as Classic: kernel shot framing when present, else whole-factory fit.
  const cam = shotCamera(frame.state, w);
  const b = {x: cam.centre[0] - cam.span[0] / 2, y: cam.centre[1] - cam.span[1] / 2, w: cam.span[0], h: cam.span[1]};
  const t = frame.tick / TICK_HZ;
  // Motion from actual frame-to-frame displacement: the intro march moves agents via
  // authored opening frames (empty path, duty not "walking"), so flags alone miss it.
  const prevPos = useRef<Map<string, [number, number]>>(new Map());
  const moved = new Set<string>();
  for (const a of frame.state.agents) {
    const prev = prevPos.current.get(a.id);
    if (prev && Math.abs(prev[0] - a.x_mm) + Math.abs(prev[1] - a.y_mm) > 0.5) moved.add(a.id);
  }
  // Update the reference AFTER commit: writing it during render would make StrictMode's
  // second (committed) pass see prev == cur and drop the motion.
  useEffect(() => {
    for (const a of frame.state.agents) prevPos.current.set(a.id, [a.x_mm, a.y_mm]);
  }, [frame.tick]);
  const lines = w.captions.filter(c => c.presentation_tick <= w.presentation_tick && w.presentation_tick < c.presentation_tick + c.duration_ticks);
  const register = canonical.anchors.find(a => a.name === "Register clerk")?.floor ?? [28.2875, 40.4375];
  const hinge = geom.gate.hinge;
  const boomLift = w.phase === "checkout" ? 1 : 0;
  const truck = w.truck;
  const received = frame.state.items.filter(i => i.delivered).length;
  const atOutput = frame.state.items.filter(i => i.location === "rack" || i.location === "output").length;
  const approach = Math.max(0, Math.min(truck.offset_mm / 1000, 6));
  const bedX = GATE_X - 2.6 - 6 + approach;
  const panel: CSSProperties = {background: "#0d1a17", border: "1px solid #2c3a34", color: "#e8efe6", fontFamily: "monospace"};
  // The stage main pads for the sticky playback/toggle bar; no extra pad here.
  return <div style={{position: "relative", width: "100%", height: "100%", display: "flex", flexDirection: "column", ...panel}}>
    {/* panel header */}
    <div style={{display: "flex", alignItems: "baseline", gap: 12, padding: "10px 14px 4px"}}>
      <div>
        <div style={{color: "#d7bb80", fontSize: 11, letterSpacing: 2}}>SYSTEMS REHEARSAL</div>
        <div style={{fontSize: 20, fontWeight: 700}}>Day {w.day} shift</div>
      </div>
      <a href="?view=studio&mode=playthrough" style={{marginLeft: "auto", color: "#8ecac7", fontSize: 12}}>Open checkpoint ↗</a>
    </div>
    {/* status line */}
    <div style={{display: "flex", gap: 14, padding: "0 14px 8px", color: "#d7bb80", fontSize: 12, flexWrap: "wrap"}}>
      <span>{clock(frame.tick)}</span>
      <span>{truck.id ? `Gate · ${truck.phase}` : "Gate clear"}</span>
      <span>{w.speed.actual_mm_s > 0 ? `Drive running · ${(w.speed.actual_mm_s / 1000).toFixed(2)} m/s` : "Drive stopped"}</span>
      <span>{received} received · {atOutput} at Output</span>
    </div>
    {/* revised floor banner */}
    <div style={{display: "flex", gap: 10, alignItems: "center", padding: "4px 14px", background: "#1a2622", fontSize: 12}}>
      <span style={{background: "#d7bb80", color: "#111b19", padding: "2px 6px", fontWeight: 700, letterSpacing: 1}}>REVISED FLOOR</span>
      <span style={{fontWeight: 700}}>Lattice Forge</span>
      <span style={{color: "#829283"}}>20 × 18 m · North up</span>
    </div>
    <svg viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} style={{flex: 1, minHeight: 0, width: "100%", display: "block", background: "#142824"}} role="img" aria-label="Studio shift view of the canonical factory">
      <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#142824"/>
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
      {/* compact conveyor linework + fixtures (the static `truck` fixture is dynamic, skipped) */}
      <polyline points={render.geometry.belt.map(p => m(p[0], p[1]).join(",")).join(" ")} fill="none" stroke="#8ecac7" strokeWidth={.14}/>
      {Object.entries(render.geometry.fixtures).filter(([id]) => id !== "truck").map(([id, box]) => {
        const p = m(box.x, box.y);
        return <g key={id}>
          <rect x={p[0]} y={p[1]} width={box.w / 1000} height={box.h / 1000} fill="#6b7a6e" stroke="#829381" strokeWidth={.06}/>
          <text x={p[0]} y={p[1] - .35} fill="#d9c796" fontSize={.8} fontFamily="monospace">{id.toUpperCase()}</text>
        </g>;
      })}
      {/* shift desk + ledger at the canonical register anchor */}
      <rect x={register[0] - 1.1} y={register[1] + .6} width={2.2} height={1.0} rx={.09} fill="#59675c" stroke="#829381" strokeWidth={.06}/>
      <rect x={register[0] - .21} y={register[1] + 1.4} width={.42} height={.32} rx={.02} fill="#d9c796"/>
      {/* intercom receiver + lamp: lit while a call is live */}
      <rect x={register[0] + 1.3} y={register[1] + .7} width={.65} height={.26} rx={.05} fill="#59675c"/>
      <circle cx={register[0] + 1.5} cy={register[1] + .68} r={.07} fill={w.call.caller ? "#e3bc61" : "#4a5a50"}/>
      {/* checkout boom at the Security inspection hinge: raised during checkout */}
      <line x1={hinge[0]} y1={hinge[1]} x2={hinge[0] + 2.9 * Math.cos(boomLift * Math.PI / 2)} y2={hinge[1] - 2.9 * Math.sin(boomLift * Math.PI / 2) - .32 * boomLift} stroke="#c3a67a" strokeWidth={.12}/>
      {w.call.caller && <rect x={hinge[0] - .18} y={hinge[1] - .5} width={.36} height={.25} fill="#e3bc61"/>}
      {/* west truck shutter at the freight gate: closed bar when no truck, bed west of the wall otherwise */}
      {truck.id
        ? <g>
            <rect x={bedX} y={GATE_MID - 1.55} width={2.6} height={3.1} rx={.1} fill="#59675c" stroke="#829381" strokeWidth={.08}/>
            <text x={bedX + 1.3} y={GATE_MID + 2.05} fill="#d9c796" fontSize={.8} fontFamily="monospace" textAnchor="middle">TRUCK</text>
          </g>
        : <line x1={GATE_X} y1={GATE_Y0} x2={GATE_X} y2={GATE_Y1} stroke="#727766" strokeWidth={.2}/>}
      {/* stock trays + wash timers */}
      {frame.state.items.map(it => {
        if (it.x_mm === undefined || it.y_mm === undefined) return null;
        const p = m(it.x_mm, it.y_mm);
        return <g key={String(it.id)}>
          <rect x={p[0] - .35} y={p[1] - .28} width={.7} height={.56} rx={.05} fill={it.kind === "card" ? "#e3bc61" : it.kind === "cortex" ? "#acadd1" : "#e08585"} stroke="#829381" strokeWidth={.05}/>
          {(it.operation_ticks ?? 0) > 0 && <circle cx={p[0]} cy={p[1] - .48} r={.1} fill="#8ecac7"/>}
        </g>;
      })}
      {/* crew robot sprites, sorted north-first, staggered labels */}
      {[...frame.state.agents].sort((a, b2) => a.y_mm - b2.y_mm).map((a, i) =>
        <Robot key={a.id} a={a} t={t} move={a.walking || a.duty === "walking" || moved.has(a.id)}
          carry={(() => {
            const held = frame.state.items.find(it => it.holder_id === a.id);
            // ID cards are left at Security once cleared; only brains/cortex travel onward.
            if (!held) return undefined;
            if (held.kind === "card" && !PRE_SECURITY.has(a.room)) return undefined;
            return held.kind;
          })()}
          labelAt={[0, i % 2 ? 1.5 : .95]}/>)}
    </svg>
    {/* shot strip */}
    <div style={{padding: "6px 14px", background: "#1a2622", color: "#b6c6ad", fontSize: 12}}>
      {w.shot?.label || SHOT_FALLBACK[w.phase] || "Lattice Forge"}
    </div>
    {/* caption block */}
    {captioned && lines.length > 0 && <div style={{display: "grid", gap: 4, padding: "8px 14px", background: "#0d1a17"}}>
      {lines.map(c => {
        const [speaker, aside] = c.speaker_label.split(" · ");
        return <p key={c.event_id} style={{margin: 0, fontSize: 13}}>
          <strong style={{color: "#d7bb80"}}>{speaker}</strong>
          {aside ? <span style={{color: "#d7bb80"}}> · in {aside}</span> : null}
          <span> {c.text}</span>
        </p>;
      })}
    </div>}
    {/* tray inventory */}
    <details style={{padding: "6px 14px 10px", fontSize: 12, color: "#b6c6ad"}}>
      <summary style={{cursor: "pointer"}}>Tray inventory</summary>
      <ul style={{margin: "6px 0 0", paddingLeft: 18, display: "grid", gap: 2}}>
        {frame.state.items.map(it => <li key={String(it.id)}>
          #{String(it.id)} · {it.kind} · {it.holder_id ? `carried by ${it.holder_id}` : it.location}{it.quality ? ` · ${it.quality}` : ""}{it.delivered ? " · delivered" : ""}
        </li>)}
      </ul>
    </details>
  </div>;
}