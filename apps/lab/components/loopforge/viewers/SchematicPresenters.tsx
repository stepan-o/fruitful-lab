"use client";

/** Pure presenters of the verified kernel frame. No simulation, no commands: every view
 * paints the same public state, so switching presentation cannot change the run. */
import {useEffect, useRef, useState} from "react";
import type {DaysRender, DaysState} from "@/lib/loopforge/engine/days-profile";
import type {Frame} from "@/lib/loopforge/engine/wire";
import geom from "@/lib/loopforge/intro/geometry.json";
import {GALLERIES, PORTALS, ZONES, portalRect} from "@/lib/loopforge/spatial/floor";

type Props = {frame: Frame<DaysState>; render: DaysRender; captioned: boolean};
const conveyor = geom.zones.find(z => z.id === "conveyor")!;
const OX = Math.min(...conveyor.polygon.map(p => p[0])), OY = Math.min(...conveyor.polygon.map(p => p[1]));
const m = (x: number, y: number): [number, number] => [x / 1000 + OX, y / 1000 + OY];
const BOUNDS = (() => {
  const rects = [...ZONES.map(z => z.rect), ...GALLERIES];
  const x = Math.min(...rects.map(r => r.x)) / 8, y = Math.min(...rects.map(r => r.y)) / 8;
  return {
    x, y,
    w: Math.max(...rects.map(r => r.x + r.w)) / 8 - x,
    h: Math.max(...rects.map(r => r.y + r.h)) / 8 - y,
  };
})();
const ROOM_FILL: Record<string, string> = {security: "#273d3e", conveyor: "#413a31", lobby: "#36403a"};
const CAST: Record<string, string> = {
  sam: "#d9b373", jo: "#72cabc", kit: "#b3c67b", ed: "#d49b85", gus: "#acadd1",
  mae: "#cf9ca9", ben: "#89bace", lou: "#bca783", bob: "#e0c9a6",
  LIMEN: "#8ecac7", STILETTO: "#e08585",
};
const captions = (frame: Frame<DaysState>) => {
  const w = frame.state.world;
  return w.captions.filter(c => c.presentation_tick <= w.presentation_tick && w.presentation_tick < c.presentation_tick + c.duration_ticks);
};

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

function fit(w: number, h: number, b: {x: number; y: number; w: number; h: number}) {
  const s = Math.min(w / b.w, h / b.h) * .94;
  return {s, ox: (w - b.w * s) / 2 - b.x * s, oy: (h - b.h * s) / 2 - b.y * s};
}

/** Overhead schematic: the whole canonical floor, live cast and captions. */
export function OverheadPresenter({frame, render, captioned}: Props) {
  const ref = useCanvas((ctx, w, h) => {
    const {s, ox, oy} = fit(w, h, BOUNDS);
    const X = (x: number) => ox + x * s, Y = (y: number) => oy + y * s;
    ctx.fillStyle = "#142824"; ctx.fillRect(0, 0, w, h);
    for (const z of ZONES) {
      const r = {x: z.rect.x / 8, y: z.rect.y / 8, w: z.rect.w / 8, h: z.rect.h / 8};
      ctx.fillStyle = ROOM_FILL[z.id] ?? "#293633";
      ctx.fillRect(X(r.x), Y(r.y), r.w * s, r.h * s);
      ctx.fillStyle = "#b6c6ad"; ctx.font = `${Math.max(9, 1.1 * s)}px sans-serif`;
      ctx.fillText(z.short.toUpperCase(), X(r.x) + .6 * s, Y(r.y) + 1.6 * s);
    }
    for (const g of GALLERIES) {
      ctx.fillStyle = "#465548";
      ctx.fillRect(X(g.x / 8), Y(g.y / 8), g.w / 8 * s, g.h / 8 * s);
    }
    for (const p of PORTALS) {
      const r = portalRect(p);
      ctx.fillStyle = "#727766";
      ctx.fillRect(X(r.x / 8), Y(r.y / 8), r.w / 8 * s, r.h / 8 * s);
    }
    for (const {id, kind, rect: box} of geom.fixtures) {
      ctx.fillStyle = "#59675c"; ctx.strokeStyle = "#829381"; ctx.lineWidth = 1;
      ctx.fillRect(X(box.x), Y(box.y), box.w * s, box.h * s);
      ctx.strokeRect(X(box.x), Y(box.y), box.w * s, box.h * s);
      if (kind !== "machine") continue;
      ctx.fillStyle = "#d9c796"; ctx.font = `${Math.max(8, .8 * s)}px monospace`;
      ctx.fillText(id.toUpperCase(), X(box.x), Y(box.y) + box.h * s + .9 * s);
    }
    for (const item of frame.state.items) {
      if (item.x_mm === undefined || item.y_mm === undefined) continue;
      const p = m(item.x_mm, item.y_mm);
      ctx.fillStyle = item.kind === "card" ? "#e3bc61" : "#e08585";
      ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), Math.max(2, .22 * s), 0, Math.PI * 2); ctx.fill();
    }
    for (const a of frame.state.agents) {
      const p = m(a.x_mm, a.y_mm);
      ctx.fillStyle = CAST[a.id] ?? "#cfd8cf";
      ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), Math.max(3, .34 * s), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e8efe6"; ctx.font = `${Math.max(8, .8 * s)}px monospace`;
      ctx.fillText(a.id, X(p[0]) + .5 * s, Y(p[1]) - .4 * s);
    }
  }, [frame, render]);
  const lines = captions(frame);
  return <div style={{position: "relative", width: "100%", height: "100%"}}>
    <canvas ref={ref} style={{width: "100%", height: "100%", display: "block"}} aria-label="Overhead schematic of the canonical factory"/>
    {captioned && lines.length > 0 && <div style={{position: "absolute", left: 12, bottom: 12, right: 12, display: "grid", gap: 4}}>
      {lines.map(c => <p key={c.event_id} style={{margin: 0, background: "#0d1a17e6", padding: "6px 10px", color: "#e8efe6", fontSize: 13}}>
        <strong style={{color: "#d7bb80"}}>{c.speaker_label}</strong> {c.text}
      </p>)}
    </div>}
  </div>;
}

/** Measured plan: canonical rooms, thresholds and dimensions with the live cast overlaid. */
export function PlanPresenter({frame, captioned}: Props) {
  const b = BOUNDS;
  const lines = captions(frame);
  return <div style={{position: "relative", width: "100%", height: "100%"}}>
    <svg viewBox={`${b.x - 2} ${b.y - 2} ${b.w + 4} ${b.h + 4}`} style={{width: "100%", height: "100%", display: "block", background: "#142824"}} role="img" aria-label="Measured canonical floor plan">
      {GALLERIES.map((g, i) => <rect key={i} x={g.x / 8} y={g.y / 8} width={g.w / 8} height={g.h / 8} fill="#465548"/>)}
      {ZONES.map(z => {
        const r = {x: z.rect.x / 8, y: z.rect.y / 8, w: z.rect.w / 8, h: z.rect.h / 8};
        return <g key={z.id}>
          <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={ROOM_FILL[z.id] ?? "#293633"} stroke="#8aab89" strokeWidth={.12}/>
          <text x={r.x + .8} y={r.y + 2} fill="#d9c796" fontSize={1.5} fontFamily="monospace">{z.short.toUpperCase()}</text>
          <text x={r.x + .8} y={r.y + 3.6} fill="#829283" fontSize={1.1} fontFamily="monospace">{r.w.toFixed(1)} × {r.h.toFixed(1)} m</text>
        </g>;
      })}
      {PORTALS.map(p => {
        const r = portalRect(p);
        return <rect key={p.id} x={r.x / 8} y={r.y / 8} width={r.w / 8} height={r.h / 8} fill="#c3a67a"/>;
      })}
      {frame.state.agents.map(a => {
        const p = m(a.x_mm, a.y_mm);
        return <g key={a.id}>
          <circle cx={p[0]} cy={p[1]} r={.4} fill={CAST[a.id] ?? "#cfd8cf"}/>
          <text x={p[0] + .6} y={p[1] - .5} fill="#e8efe6" fontSize={1.1} fontFamily="monospace">{a.id}</text>
        </g>;
      })}
    </svg>
    {captioned && lines.length > 0 && <div style={{position: "absolute", left: 12, bottom: 12, right: 12, display: "grid", gap: 4}}>
      {lines.map(c => <p key={c.event_id} style={{margin: 0, background: "#0d1a17e6", padding: "6px 10px", color: "#e8efe6", fontSize: 13}}>
        <strong style={{color: "#d7bb80"}}>{c.speaker_label}</strong> {c.text}
      </p>)}
    </div>}
  </div>;
}

/** Conveyor study schematic: the compact line, its crew posts, drive order and truck. */
export function ConveyorPresenter({frame, render, captioned}: Props) {
  // The conveyor study lives in the compact choreography frame; no canonical anchor here.
  const boxes = Object.entries(render.geometry.fixtures);
  const xs = boxes.flatMap(([, b]) => [b.x, b.x + b.w]), ys = boxes.flatMap(([, b]) => [b.y, b.y + b.h]);
  const b = {x: Math.min(...xs) - 1500, y: Math.min(...ys) - 1500, w: Math.max(...xs) - Math.min(...xs) + 3000, h: Math.max(...ys) - Math.min(...ys) + 3000};
  const w = frame.state.world;
  const ref = useCanvas((ctx, cw, ch) => {
    const {s, ox, oy} = fit(cw, ch, {x: b.x / 1000, y: b.y / 1000, w: b.w / 1000, h: b.h / 1000});
    const X = (x: number) => ox + x / 1000 * s, Y = (y: number) => oy + y / 1000 * s;
    ctx.fillStyle = "#142824"; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = "#413a31"; ctx.fillRect(X(b.x), Y(b.y), b.w / 1000 * s, b.h / 1000 * s);
    ctx.strokeStyle = "#8ecac7"; ctx.lineWidth = Math.max(1, .1 * s);
    ctx.beginPath();
    render.geometry.belt.forEach((p, i) => { if (i) ctx.lineTo(X(p[0]), Y(p[1])); else ctx.moveTo(X(p[0]), Y(p[1])); });
    ctx.stroke();
    for (const [id, box] of boxes) {
      ctx.fillStyle = "#59675c"; ctx.strokeStyle = "#829381";
      ctx.fillRect(X(box.x), Y(box.y), box.w / 1000 * s, box.h / 1000 * s);
      ctx.strokeRect(X(box.x), Y(box.y), box.w / 1000 * s, box.h / 1000 * s);
      ctx.fillStyle = "#d9c796"; ctx.font = `${Math.max(9, .9 * s)}px monospace`;
      ctx.fillText(id.toUpperCase(), X(box.x), Y(box.y) - .4 * s);
    }
    for (const a of frame.state.agents) {
      ctx.fillStyle = CAST[a.id] ?? "#cfd8cf";
      ctx.beginPath(); ctx.arc(X(a.x_mm), Y(a.y_mm), Math.max(3, .35 * s), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#e8efe6"; ctx.font = `${Math.max(9, .9 * s)}px monospace`;
      ctx.fillText(a.id + (a.post ? " · " + a.post : ""), X(a.x_mm) + .6 * s, Y(a.y_mm) - .5 * s);
    }
    ctx.fillStyle = "#8ecac7"; ctx.font = `${Math.max(10, 1.1 * s)}px monospace`;
    ctx.fillText(`DRIVE ${w.speed.actual} · ${w.speed.actual_mm_s} mm/s`, X(b.x) + .5 * s, Y(b.y) + 1.4 * s);
    ctx.fillText(w.truck.id ? `TRUCK ${w.truck.phase}` : "GATE CLEAR", X(b.x) + .5 * s, Y(b.y) + 2.8 * s);
  }, [frame, render]);
  const lines = captions(frame);
  return <div style={{position: "relative", width: "100%", height: "100%"}}>
    <canvas ref={ref} style={{width: "100%", height: "100%", display: "block"}} aria-label="Conveyor study schematic"/>
    {captioned && lines.length > 0 && <div style={{position: "absolute", left: 12, bottom: 12, right: 12, display: "grid", gap: 4}}>
      {lines.map(c => <p key={c.event_id} style={{margin: 0, background: "#0d1a17e6", padding: "6px 10px", color: "#e8efe6", fontSize: 13}}>
        <strong style={{color: "#d7bb80"}}>{c.speaker_label}</strong> {c.text}
      </p>)}
    </div>}
  </div>;
}