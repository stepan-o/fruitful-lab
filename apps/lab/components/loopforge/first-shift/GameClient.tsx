"use client";

import Link from "next/link";
import { redirect } from "next/navigation";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { ConveyorPresenter, OverheadPresenter, PlanPresenter } from "../viewers/SchematicPresenters";
import { ClassicOverheadPresenter } from "../viewers/ClassicPresenters";
import { StudioPresenter } from "../viewers/StudioPresenter";
import type { Frame } from "../../../lib/loopforge/engine/wire";
import { daysSave, daysSchema, TICK_HZ, type DaysRender, type DaysState, type EffectiveTuning, type Opportunity } from "../../../lib/loopforge/engine/days-profile";
import { readSlots, replayPoints, savesKey, trimSlot, type ReplayPoint, type Slot } from "../../../lib/loopforge/engine/campaign-saves";
import { CampaignMusicPlayer, type PlaybackStatus } from "../../../lib/loopforge/engine/music-player";
import { compactMusic, menuMusic } from "../../../lib/loopforge/engine/music-score";
import type { Room } from "../../../lib/loopforge/shifts/contract";
import type { Speed } from "../../../lib/loopforge/shifts/playback";
import GraphicsSettings from "../graphics/GraphicsSettings";
import PlaybackBar from "./PlaybackBar";
import ThemeProvider, { useConsoleTheme } from "./ThemeProvider";
import ThemeSettings from "./ThemeSettings";
import { ConsoleBeacon, ConsoleSignals } from "./ConsoleSignals";
import { Art, Control, Kicker, materialStyle, type Media } from "./ConsoleParts";
import s from "./themes.module.css";

const CampaignIntro = dynamic(() => import("../intro/CampaignIntro"), {ssr: false});

type Props = { media: Media; design?: boolean };
type Presentation = "art" | "overhead" | "plan" | "conveyor" | "classic" | "studio";
const PRESENTATIONS: readonly Presentation[] = ["art", "overhead", "plan", "conveyor", "classic", "studio"];
type VerifiedView = { frame: Frame<DaysState>; render: DaysRender };
type Command = { id: string; action: string; day: number; nextDay?: number; resume: boolean };

// Decision actions that accept a choice and continue the shift. "inspect" stays paused so the
// player can inspect before choosing; an explicit manual pause also suppresses auto-resume.
const RESUME_ACTIONS = ["appoint", "rule", "request_speed", "reassign", "checkout_rule"];

function shiftTime(ticks: number) {
  const seconds = Math.floor(ticks / TICK_HZ);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function GameSession({media, design = false}: Props) {
  const [presentation, setPresentation] = useState<Presentation>(design ? "overhead" : "art");
  const [interactive, setInteractive] = useState(!design);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const view = params.get("view");
    if (PRESENTATIONS.includes(view as Presentation)) setPresentation(view as Presentation);
    const mode = params.get("mode");
    if (mode) setInteractive(mode === "playthrough");
  }, []);
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<VerifiedView | null>(null);
  const [menu, setMenu] = useState(true);
  const [settings, setSettings] = useState(false);
  const [dev, setDev] = useState(false);
  const [starting, setStarting] = useState(false);
  const [seeking, setSeeking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saveNote, setSaveNote] = useState("");
  const [paused, setPaused] = useState(true);
  const [speed, setSpeed] = useState<Speed>(1);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selected, setSelected] = useState("");
  const [branchName, setBranchName] = useState("");
  const [replayPoint, setReplayPoint] = useState<ReplayPoint>("morning2");
  const [tuning, setTuning] = useState<EffectiveTuning>();
  const [command, setCommand] = useState<Command | null>(null);
  const [camera, setCamera] = useState<{day: number; room: Room} | null>(null);
  const [captioned, setCaptioned] = useState(true);
  const [musicStatus, setMusicStatus] = useState<PlaybackStatus>("ready");

  const worker = useRef<Worker | null>(null);
  const slotList = useRef<Slot[]>([]);
  const storageKey = useRef<string | null>(savesKey);
  const active = useRef<Slot | null>(null);
  const inFlight = useRef<Command | null>(null);
  const playOnPaint = useRef(false);
  const protectSource = useRef(false);
  const manualPause = useRef(false);
  const music = useRef<CampaignMusicPlayer | null>(null);
  const shell = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const playbackMenu = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);
  const theme = useConsoleTheme()!;

  const w = view?.frame.state.world;
  const changingDay = command?.nextDay !== undefined && w?.day !== command.nextDay;
  const room = camera && camera.day === w?.day ? camera.room : w?.phase === "working" ? "conveyor" : "security";
  const selectedSlot = slots.find(slot => slot.slot_id === selected);
  const points = (Object.keys(replayPoints) as ReplayPoint[]).filter(point => selectedSlot?.bookmarks[point]);
  const point = points.includes(replayPoint) ? replayPoint : points[0];
  const hasResume = !!selectedSlot || !!view;
  const busy = starting || seeking || saving;
  const autoEntered = useRef(false);
  useEffect(() => {
    // One-shot deep link: re-entering on every menu open would trap the player in playback.
    if (!autoEntered.current && hydrated && !busy && menu && new URLSearchParams(window.location.search).get("enter") === "1") {
      autoEntered.current = true;
      enter();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, busy, menu]);


  function send(type: string, data: object = {}) {
    worker.current?.postMessage({type, ...data});
  }

  function write(slot: Slot) {
    const updated = [...slotList.current.filter(other => other.slot_id !== slot.slot_id), slot];
    try {
      if (storageKey.current) sessionStorage.setItem(storageKey.current, JSON.stringify(updated));
    } catch {
      setError("This tab could not save the shift.");
    }
    slotList.current = updated;
    setSlots(updated);
    setSelected(slot.slot_id);
  }

  function fail(message: string) {
    inFlight.current = null;
    playOnPaint.current = false;
    setCommand(null);
    setStarting(false);
    setSeeking(false);
    setSaving(false);
    setPaused(true);
    setError(message);
  }

  function boot(source?: Slot, replay?: {point: ReplayPoint; label: string}) {
    worker.current?.terminate();
    const mark = replay && source?.bookmarks[replay.point];
    active.current = source && !mark ? source : {
      ...(source && mark ? trimSlot(source, mark.tick) : {journal: null, bookmarks: {}, trucks: []}),
      slot_id: crypto.randomUUID(),
      label: replay?.label ?? (slotList.current.length ? `Shift ${slotList.current.length + 1}` : "Baseline"),
    };
    protectSource.current = !!mark;
    let awaitingMark = !!mark;
    inFlight.current = null;
    playOnPaint.current = !dev && !mark;
    setCommand(null);
    setError("");
    setView(null);
    setTuning(undefined);
    setCamera(null);
    setStarting(true);
    setSeeking(!!mark);
    setPaused(true);
    music.current?.reset(!source);
    const engine = new Worker(new URL("../../../lib/loopforge/engine/campaign.worker.ts", import.meta.url), {type: "module"});
    worker.current = engine;
    engine.onerror = event => {
      if (worker.current === engine) fail(event.message || "The factory engine could not start.");
    };
    engine.onmessage = ({data: message}) => {
      if (worker.current !== engine) return;
      if (message.type === "view") {
        if (awaitingMark && !message.seeked) return;
        if (message.seeked) awaitingMark = false;
        if (message.seeked || message.recovered) music.current?.reset();
        setView({frame: message.frame, render: message.render});
        setPaused(message.paused);
        setSpeed(message.rate);
        setStarting(false);
        if (message.seeked) {
          setSeeking(false);
          requestAnimationFrame(() => playbackMenu.current?.querySelector<HTMLButtonElement>("button[aria-label='Forward 10 seconds']")?.focus({preventScroll: true}));
        }
      }
      const input = inFlight.current;
      if (message.type === "receipt" && input && message.id === input.id) {
        inFlight.current = null;
        setCommand(null);
        if (message.rejection) {
          setError(message.rejection);
          return;
        }
        if (message.before && active.current) {
          const {tick, hash} = message.before;
          if (!protectSource.current && active.current.journal && tick < active.current.journal.head) {
            active.current = {...trimSlot(active.current, tick), slot_id: crypto.randomUUID(), label: `Comparison ${slotList.current.length}`};
          }
          protectSource.current = false;
          const bookmarks = {...active.current.bookmarks};
          if (input.action === "ack_quota") bookmarks[input.day === 2 ? "morning2" : "morning3"] ??= {tick, hash};
          if (input.day > 1 && ["appoint", "rule", "request_speed", "inspect", "reassign", "checkout_rule"].includes(input.action)) {
            bookmarks.last = {tick, hash};
            if (input.action === "rule" && input.day === 2) bookmarks.ruling = {tick, hash};
          }
          const trucks = input.day > 1 && input.action === "dispatch"
            ? [...active.current.trucks, {tick: tick + 1, day: input.day, shiftTick: message.before.shiftTick}]
            : active.current.trucks;
          active.current = {...active.current, bookmarks, trucks};
        }
        if (input.resume) { manualPause.current = false; send("play"); }
      }
      if (message.type === "planned-truck" && active.current) {
        const {tick, day, shiftTick} = message.before;
        active.current = {...active.current, trucks: [...active.current.trucks, {tick: tick + 1, day, shiftTick}]};
      }
      if (message.type === "save" && active.current && daysSave(message.journal)) {
        setTuning(message.journal.tuning.values);
        if (!awaitingMark || message.journal.cursor === mark?.tick) {
          active.current = {...active.current, journal: message.journal};
          write(active.current);
        }
        setSaving(false);
      }
      if (message.type === "plan-notice") setError(message.message);
      if (message.type === "notice") {
        setSeeking(false);
        setSaving(false);
        setError(message.message);
      }
      if (message.type === "error") fail(message.message);
    };
    send("boot", {run: source?.journal?.run_id ?? crypto.randomUUID(), save: source?.journal});
    send("visibility", {hidden: document.hidden});
    send("rate", {rate: speed});
    if (mark) send("seek", {bookmark: mark, truckPlan: source?.trucks.filter(truck => truck.tick > mark.tick)});
  }

  function intent(opportunity: Opportunity, data: object = {}) {
    if (inFlight.current || !worker.current || busy) return;
    const {action, day, room, id: opportunityId} = opportunity;
    const input = {
      id: crypto.randomUUID(), action, day,
      nextDay: action === "next_morning" ? day + 1 : undefined,
      resume: RESUME_ACTIONS.includes(action) && paused && !dev && !manualPause.current,
    };
    inFlight.current = input;
    setCommand(input);
    setError("");
    send("intent", {id: input.id, intent: {action, day, room, opportunity_id: opportunityId, ...data}});
  }

  function present(full: boolean) {
    const root = shell.current;
    if (full && document.fullscreenEnabled && !document.fullscreenElement)
      void root?.requestFullscreen().catch(() => {});
    if (!full && document.fullscreenElement === root) void document.exitFullscreen().catch(() => {});
  }

  function enter(fresh = false, replay?: {point: ReplayPoint; label: string}) {
    manualPause.current = false;
    present(!dev);
    if (worker.current && !fresh && !replay && active.current?.slot_id === selected && view) {
      if (!dev && w?.phase !== "complete") send("play");
    } else {
      boot(fresh ? undefined : selectedSlot, replay);
    }
    setMenu(false);
  }

  function openMenu() {
    playOnPaint.current = false;
    if (worker.current && view) {
      setSaving(true);
      send("pause");
    }
    setMenu(true);
  }

  function seek(seconds: number) {
    setSeeking(true);
    setError("");
    music.current?.reset();
    send("seek", {seconds});
  }

  function firstPaint() {
    if (playOnPaint.current) {
      playOnPaint.current = false;
      send("play");
    }
  }

  useEffect(() => {
    setHydrated(true);
    try {
      setDev(localStorage.getItem("loopforge.display") === "dev");
      const {slots, message, writableKey} = readSlots(sessionStorage);
      storageKey.current = writableKey;
      slotList.current = slots;
      setSlots(slots);
      setSelected(slots.at(-1)?.slot_id ?? "");
      setSaveNote(message);
      setCaptioned(localStorage.getItem("loopforge.captions") !== "off");
    } catch {
      setSaveNote("This tab’s saved shifts or settings could not be read.");
    }
    music.current = new CampaignMusicPlayer(setMusicStatus);
    if (localStorage.getItem("loopforge.music.muted") === "yes") music.current.mute();
    else if (navigator.userActivation?.hasBeenActive) void music.current.enable();

    const visibility = () => {
      music.current?.visibility(!document.hidden);
      send("visibility", {hidden: document.hidden});
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      worker.current?.terminate();
      worker.current = null;
      music.current?.dispose();
      music.current = null;
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (menu) music.current?.update(menuMusic(settings), false);
    else if (view && !seeking && !changingDay) music.current?.update(compactMusic(view.frame.state, room), paused);
  }, [menu, settings, view, room, paused, seeking, changingDay]);

  useEffect(() => {
    if (settings) dialog.current?.showModal();
    else dialog.current?.close();
  }, [settings]);
  useEffect(() => {
    if (menu && shell.current) shell.current.scrollTop = 0;
    if (menu && hydrated && !busy) start.current?.focus();
    if (!menu && !busy && document.activeElement === document.body)
      playbackMenu.current?.querySelector<HTMLButtonElement>('[aria-label="Factory playback"] > button')?.focus({preventScroll: true});
  }, [menu, hydrated, busy]);

  function closeSettings() {
    setSettings(false);
    settingsButton.current?.focus();
  }

  function toggleMusic() {
    if (musicStatus === "playing") music.current?.mute();
    else void music.current?.enable();
    try {
      if (musicStatus === "playing") localStorage.setItem("loopforge.music.muted", "yes");
      else localStorage.removeItem("loopforge.music.muted");
    } catch {}
  }

  const episode = menu ? "LOOPFORGE" : changingDay ? `OPENING DAY ${command?.nextDay}` : w && !seeking ? `DAY ${w.day}` : "FACTORY";
  const toolbar = <PlaybackBar clock={menu || changingDay || seeking || !w ? "—" : shiftTime(w.day === 1 ? w.presentation_tick : w.shift_tick)}
    episode={episode} disabled={!hydrated || busy || changingDay} paused={menu || paused} speed={speed}
    canSeek={!!view && !command && !menu} ended={w?.phase === "complete" && !menu}
    onPlay={() => {
      manualPause.current = false;
      if (settings) closeSettings();
      if (menu) enter();
      else send("play");
    }} onPause={() => { manualPause.current = true; send("pause"); }}
    onSpeed={rate => {setSpeed(rate); if (worker.current) send("rate", {rate});}}
    onSeek={seek} onMenu={menu ? undefined : openMenu}/>;
  const musicButton = <button type="button" data-music-control className={s.musicControl}
    disabled={!hydrated} onClick={toggleMusic}>
    {musicStatus === "playing" ? "Mute music" : musicStatus === "unavailable" ? "Retry music" : "Play music"}
  </button>;
  const visible = !menu && !seeking && !changingDay ? view : null;
  return <div ref={shell} className={s.game} style={{...materialStyle(media), ...theme.style}}
    data-display={dev ? "dev" : "normal"} data-theme={theme.recipe.shell}
    data-presentation={presentation} data-interactive={interactive}
    data-schema={visible ? daysSchema : undefined} data-step-hash={visible?.frame.hash}
    data-tick={visible?.frame.tick} data-day={visible?.frame.state.world.day} data-phase={visible?.frame.state.world.phase}
    data-pending-day={changingDay ? command?.nextDay : undefined}
    onClickCapture={event => {
      if ((musicStatus === "ready" || musicStatus === "playing") && !(event.target as Element).closest("[data-music-control]"))
        void music.current?.enable();
    }}>
    {!settings && <div ref={playbackMenu} className={s.playback}>{toolbar}
      {design && <div role="group" aria-label="Presentation and mode" style={{display: "flex", gap: 12, flexWrap: "wrap", padding: "6px 10px", alignItems: "center"}}>
        <span style={{display: "flex", gap: 4}} role="group" aria-label="Floor presentation">
          {PRESENTATIONS.map(v => <button key={v} type="button" aria-pressed={presentation === v}
            style={{padding: "6px 10px", minHeight: 32, background: presentation === v ? "#d7bb80" : "transparent", color: presentation === v ? "#111b19" : "#e8efe6", border: "1px solid #d7bb80", borderRadius: 6, textTransform: "capitalize"}}
            onClick={() => {
              setPresentation(v);
              try { localStorage.setItem("loopforge.view", v); } catch {}
              const url = new URL(location.href); url.searchParams.set("view", v); history.replaceState(null, "", url);
            }}>{v}</button>)}
        </span>
        <span style={{display: "flex", gap: 4}} role="group" aria-label="Playback mode">
          {([["rehearsal", false], ["playthrough", true]] as const).map(([label, value]) => <button key={label} type="button" aria-pressed={interactive === value}
            style={{padding: "6px 10px", minHeight: 32, background: interactive === value ? "#8ecac7" : "transparent", color: interactive === value ? "#111b19" : "#e8efe6", border: "1px solid #8ecac7", borderRadius: 6, textTransform: "capitalize"}}
            onClick={() => {
              setInteractive(value);
              const url = new URL(location.href); url.searchParams.set("mode", label); history.replaceState(null, "", url);
            }}>{label}</button>)}
        </span>
      </div>}
    </div>}
    {menu && <main className={s.menu} aria-label="Loopforge start menu">
      <ConsoleBeacon active={!settings}/>
      <div className={s.menuScene}><Art media={media} id="lobby-room" sizes="100vw" priority/></div>
      <div className={s.menuGlass} aria-hidden="true"/>
      <section className={s.menuPanel} data-light-frame>
        <Kicker>DIRECTOR ACCESS / LOOPFORGE</Kicker>
        <Art media={media} id="logo" className={s.menuLogo} sizes="320px" priority/>
        <h1>First shift</h1>
        <p className={s.menuMotto}>Truth stays clean.<br/>Story gets messy.</p>
        <button ref={start} className={s.startControl} disabled={!hydrated || busy}
          onClick={() => enter()}>{hasResume ? "Resume shift" : "Enter factory"}
          <span>01 / TAKE CHARGE OF THE FACTORY</span>
        </button>
          {slots.length > 0 && <details className={s.saves}>
            <summary>Saved shifts and comparisons</summary>
            <label htmlFor="campaign-slot">Saved shift</label>
            <select id="campaign-slot" value={selected} onChange={e => setSelected(e.target.value)}>
              {slots.map(slot => <option key={slot.slot_id} value={slot.slot_id}>{slot.label} · tick {slot.journal?.cursor}</option>)}
            </select>
            {points.length > 0 && <form onSubmit={e => {
              e.preventDefault();
              const label = branchName.trim();
              if (point && label) enter(false, {point, label});
            }}>
              <label htmlFor="campaign-replay">Replay from</label>
              <select id="campaign-replay" value={point} onChange={e => setReplayPoint(e.target.value as ReplayPoint)}>
                {points.map(key => <option key={key} value={key}>{replayPoints[key]}</option>)}
              </select>
              <label htmlFor="campaign-branch">Comparison name</label>
              <input id="campaign-branch" value={branchName} onChange={e => setBranchName(e.target.value)} maxLength={64} required/>
              <button type="submit" disabled={busy || !branchName.trim()}>Open comparison</button>
            </form>}
            <button type="button" disabled={busy} onClick={() => enter(true)}>New shift</button>
          </details>}
          <label className={s.displaySwitch}><span>Full screen</span><input type="checkbox" role="switch" aria-label="Dev mode"
            disabled={!hydrated} checked={dev} onChange={e => {
              const value = e.target.checked;
              if (value) send("pause");
              present(!value);
              setDev(value);
              try { localStorage.setItem("loopforge.display", value ? "dev" : "normal"); } catch {}
            }}/><span>Dev mode</span></label>
          {saveNote && <p className={s.sessionNote}>{saveNote}</p>}
        {error && <p role="alert">{error}</p>}
        <div className={s.menuPreferences}>
          <button ref={settingsButton} className={s.menuSetting} disabled={!hydrated} onClick={() => setSettings(true)}>Settings <span>Graphics / presentation</span></button>
          {musicButton}
        </div>
        <Link href="/stepanoskin/loopforge" prefetch={false}>← Back to Loopforge</Link>
        <small className={s.sessionNote}>Days 1–3 · Saves stay in this tab</small>
        {theme.error && <p role="alert">{theme.message}</p>}
      </section>
    </main>}
    {!menu && error && <p className={s.commandError} role="alert">{error}</p>}
    {!menu && !visible && <main className={s.loading}>
      <p role="status">{changingDay ? `Opening Day ${command?.nextDay}…` : seeking ? "Verifying recording…" : starting ? "Opening the factory…" : "The factory is paused."}</p>
      {!busy && !changingDay && <Control onClick={openMenu}>Return to menu</Control>}
    </main>}
    {visible && presentation === "art" && <CampaignIntro view={visible} paused={paused} pending={!!command} room={room}
      chooseRoom={room => {if (w) setCamera({day: w.day, room});}} intent={intent}
      tuning={tuning} slotName={active.current?.label ?? "Baseline"} captioned={captioned} onReady={firstPaint} interactive={interactive}/>}
    {visible && presentation !== "art" && <main style={{position: "absolute", inset: 0, paddingTop: 84, minHeight: 0, display: "flex", flexDirection: "column"}} aria-label={`${presentation} presentation`}>
      <div style={{flex: 1, minHeight: 0, position: "relative"}}>
        {presentation === "overhead" && <OverheadPresenter frame={visible.frame} render={visible.render} captioned={captioned} onReady={firstPaint}/>}
        {presentation === "plan" && <PlanPresenter frame={visible.frame} render={visible.render} captioned={captioned} onReady={firstPaint}/>}
        {presentation === "conveyor" && <ConveyorPresenter frame={visible.frame} render={visible.render} captioned={captioned} onReady={firstPaint}/>}
        {presentation === "classic" && <ClassicOverheadPresenter frame={visible.frame} render={visible.render} captioned={captioned} onReady={firstPaint}/>}
        {presentation === "studio" && <StudioPresenter frame={visible.frame} render={visible.render} captioned={captioned} onReady={firstPaint}/>}
      </div>
      {/* Operator call controls in every presentation during playthrough, not just Art. */}
      {interactive && <div style={{padding: "0 12px 8px", flexShrink: 0}}>
        <CampaignIntro controlsOnly view={visible} paused={paused} pending={!!command} room={room}
          chooseRoom={room => {if (w) setCamera({day: w.day, room});}} intent={intent}
          tuning={tuning} slotName={active.current?.label ?? "Baseline"} captioned={captioned} onReady={() => {}}/>
      </div>}
    </main>}
    <dialog ref={dialog} className={s.menuDialog} onClose={closeSettings} aria-labelledby="menu-settings-title"
      onClick={e => {if (e.target === dialog.current) closeSettings();}}>
      {settings && toolbar}
      <ConsoleBeacon active={settings}/>
      <header><Kicker>Loopforge / Settings</Kicker><h2 id="menu-settings-title">Game settings.</h2></header>
      <button className={s.closeSettings} onClick={closeSettings} aria-label="Close settings">Close ×</button>
      {settings && <>{musicButton}<label className={s.voiceSetting}>
        <input type="checkbox" checked={captioned} onChange={e => {
          setCaptioned(e.target.checked);
          try { localStorage.setItem("loopforge.captions", e.target.checked ? "on" : "off"); } catch {}
        }}/>Show captions</label><GraphicsSettings expanded/><ThemeSettings onPreview={closeSettings}/></>}
      <Control onClick={closeSettings}>Return to menu</Control>
    </dialog>
  </div>;
}

export default function GameClient(props: Props & { initialIntro?: boolean }) {
  if (props.initialIntro) redirect("/stepanoskin/loopforge/play");
  return <ThemeProvider><ConsoleSignals><GameSession {...props}/></ConsoleSignals></ThemeProvider>;
}
