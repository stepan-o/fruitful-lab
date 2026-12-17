"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DaysRender, DaysState, EffectiveTuning } from "../../../lib/loopforge/engine/days-profile";
import type { Frame } from "../../../lib/loopforge/engine/wire";
import type { Room } from "../../../lib/loopforge/shifts/contract";
import { paintCompactShift, type CompactCamera } from "../../../lib/loopforge/shifts/compact-painter";
import { loadIntroArt } from "../intro/sprite-bank";
import css from "../intro/campaign.module.css";

type Props = {
  frame: Frame<DaysState>;
  render: DaysRender;
  room: Room;
  captioned: boolean;
  tuning?: EffectiveTuning;
  onReady: () => void;
};
export default function RoomCamera({frame, render, room, captioned, tuning, onReady}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const camera = useRef<CompactCamera>({day: 0, tick: 0, shot: "", x: 0, y: 0, scale: 0});
  const prior = useRef<Frame<DaysState> | null>(null);
  const ready = useRef(false);
  const [assets, setAssets] = useState<Awaited<ReturnType<typeof loadIntroArt>>>();
  const [size, setSize] = useState({w: 0, h: 0});
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    void loadIntroArt().then(result => {
      if (live) setAssets(result);
    }).catch(reason => {
      if (live) setError(String(reason));
    });
    const resize = new ResizeObserver(([entry]) => setSize({
      w: Math.round(entry.contentRect.width), h: Math.round(entry.contentRect.height),
    }));
    resize.observe(canvas.current!);
    return () => {live = false; resize.disconnect();};
  }, []);
  useLayoutEffect(() => {
    camera.current.scale = 0;
  }, [room, size]);
  useLayoutEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext("2d", {alpha: false});
    const {w, h} = size;
    if (!surface || !ctx || !w || !h || !assets) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (surface.width !== Math.round(w * dpr) || surface.height !== Math.round(h * dpr)) {
      surface.width = Math.round(w * dpr);
      surface.height = Math.round(h * dpr);
    }
    ctx.setTransform(surface.width / w, 0, 0, surface.height / h, 0, 0);
    const former = prior.current;
    paintCompactShift(ctx, w, h, frame.state, render.geometry, assets, room, captioned, frame.tick, camera.current,
      tuning, former && former.tick < frame.tick && frame.tick - former.tick < 6 ? former.state : undefined,
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    prior.current = frame;
    if (!ready.current) {
      ready.current = true;
      surface.dataset.painted = "true";
      onReady();
    }
  }, [assets, captioned, frame, onReady, render, room, size, tuning]);

  return <div className={css.camera}>
    <canvas ref={canvas} aria-label={frame.state.world.day === 1 ? "Live factory floor" : `Live ${room} camera`}/>
    {error && <p role="alert">{error}</p>}
  </div>;
}
