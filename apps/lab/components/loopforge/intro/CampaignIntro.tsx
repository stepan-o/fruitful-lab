"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Frame } from "../../../lib/loopforge/engine/wire";
import type { Bell, DaysRender, DaysState, EffectiveTuning, Opportunity } from "../../../lib/loopforge/engine/days-profile";
import type { Room } from "../../../lib/loopforge/shifts/contract";
import RoomCamera from "../first-shift/RoomCamera";
import s from "./campaign.module.css";

const rulings = [
  ["lift_bar", "Lift the bar"],
  ["protocol_important", "Protocol is important"],
  ["protocol_paramount", "Protocol is paramount"],
] as const;
const workPosts = ["intake", "wash", "drive", "press"];
const title = (id: string) => id ? id[0].toUpperCase() + id.slice(1).replaceAll("_", " ") : "";
const tuningFields: [keyof EffectiveTuning, string][] = [
  ["shift_ticks", "Shift length (ticks)"], ["initial_interval", "Initial clearance interval (ticks)"],
  ["prompt_interval", "Prompt clearance interval (ticks)"], ["gradual_interval", "Gradual clearance interval (ticks)"],
  ["pass_ticks", "Pass interval (ticks)"], ["switch_ticks", "Switch work (ticks)"],
  ["medium_mm_s", "Medium speed (mm/s)"], ["high_mm_s", "High speed (mm/s)"],
  ["prep_ticks", "Prep work (ticks)"], ["wash_ticks", "Wash work (ticks)"],
  ["stroke_ticks", "Press stroke (ticks)"], ["good_clean", "Clean stroke threshold"],
  ["dirty_wear", "Wear per dirty strike"],
];

function BellReport({bell}: {bell: Bell}) {
  return <section className={s.bell} aria-label={`Day ${bell.day} bell report`}>
    <h2>Day {bell.day} bell</h2>
    <dl>
      <div><dt>Clean strokes</dt><dd>{bell.clean_daily} today · {bell.clean_total} total</dd></div>
      <div><dt>Logistics deliveries</dt><dd>{bell.delivered_daily} today · {bell.delivered_total} total</dd></div>
      <div><dt>Dirty strikes</dt><dd>{bell.dirty_strikes}</dd></div>
      <div><dt>Wear</dt><dd>{bell.wear}</dd></div>
      <div><dt>Scrap</dt><dd>{Object.entries(bell.scrap_by_cause).map(([reason, count]) => `${count} ${reason.replaceAll("-", " ")}`).join(" · ") || "None"}</dd></div>
    </dl>
    <details><summary>Unfinished at the bell</summary>
      <ul>{Object.entries(bell.unfinished_by_location).map(([place, ids]) =>
        <li key={place}>{title(place)} · {ids.map(id => `#${id}`).join(", ")}</li>)}</ul>
    </details>
  </section>;
}

type Props = {
  view: {frame: Frame<DaysState>; render: DaysRender};
  paused: boolean;
  pending: boolean;
  room: Room;
  chooseRoom: (room: Room) => void;
  intent: (opportunity: Opportunity, extras?: object) => void;
  tuning?: EffectiveTuning;
  slotName: string;
  captioned: boolean;
  onReady: () => void;
  interactive?: boolean;
  controlsOnly?: boolean;
};

export default function CampaignIntro({view, paused, pending, room, chooseRoom, intent, tuning, slotName, captioned, onReady, interactive = true, controlsOnly = false}: Props) {
  const {world: w, items} = view.frame.state;
  const [inspectPost, setInspectPost] = useState("wash");
  const [destination, setDestination] = useState("wash");
  const [nickname, setNickname] = useState("Tortoise");
  const [focusItem, setFocusItem] = useState("8");
  const [edits, setEdits] = useState<Partial<Record<keyof EffectiveTuning, string>>>({});
  const ids = useId();
  const actionPanel = useRef<HTMLDivElement>(null);
  const get = (action: string) => w.opportunities.find(opportunity => opportunity.action === action);
  const inspect = get("inspect"), reassign = get("reassign"), appointment = get("appoint");
  const named = w.nicknames.includes(nickname) ? nickname : w.nicknames[0];
  const value = (key: keyof EffectiveTuning) => edits[key] ?? String(tuning?.[key] ?? "");
  const tuningValid = Object.values(edits).every(x => x.trim() !== "" && Number.isSafeInteger(Number(x)));
  const tuned = tuning && Object.keys(edits).length ? {
    tuning: {...tuning, ...Object.fromEntries(Object.entries(edits).map(([key, text]) => [key, Number(text)]))},
    tuning_label: slotName.slice(0, 64),
  } : {};
  const tray = items.find(item => String(item.id) === focusItem && item.kind !== "card");
  const stock = items.filter(item => item.kind !== "card");
  const latestBell = w.bells.at(-1);
  const report = latestBell && (w.phase === "checkout" || w.phase === "complete");
  const isOpening = w.day === 1;
  const heldAction = w.held && ["pickup", "dispatch", "request_speed", "rule"].find(action => !!get(action));
  useEffect(() => setEdits({}), [w.day]);
  useEffect(() => {
    // At a held input the operator can continue with the keyboard in one step.
    if (heldAction && !paused && !pending && document.activeElement === document.body)
      actionPanel.current?.querySelector("button")?.focus({preventScroll: true});
  }, [heldAction, pending, paused]);

  function choices(action: string, options: readonly (readonly [string, object])[]) {
    const opportunity = get(action);
    return opportunity && options.map(([label, payload]) =>
      <button key={label} type="button" disabled={pending || (action === "appoint" && (!tuning || !tuningValid))}
        onClick={() => intent(opportunity, payload)}>{label}</button>);
  }
  const controls = interactive ? <section aria-label="Operator controls" className={s.orders}>
    {w.call.stage === "ringing" && <p role="status">Incoming call from Conveyor</p>}
    {w.call.stage === "waiting" && <p role="status">Waiting for LIMEN at the Conveyor receiver</p>}
    {w.call.stage === "connected" && !isOpening && <p role="status">Conveyor receiver connected</p>}
    {w.preferences && <p>Yesterday · {w.preferences.clean_daily} clean strokes. STILETTO requests {title(w.preferences.STILETTO)}. LIMEN requests {title(w.preferences.LIMEN)}.</p>}
    {appointment && tuning && <details className={s.tuning} data-tuning={slotName}>
      <summary>Morning tuning</summary>
      <div>{tuningFields.map(([key, label]) => <label key={key}>
        {label}<input type="number" step="1" value={value(key)} onChange={event =>
          setEdits(previous => ({...previous, [key]: event.target.value}))}/>
      </label>)}</div>
      <button type="button" onClick={() => setEdits({})}>Reset to effective values</button>
    </details>}
    <div className={s.actions} ref={actionPanel}>
      {choices("pickup", [["Pick up call", {}]])}
      {choices("dispatch", [[get("dispatch")?.id === "d1.dispatch.1" ? "Dispatch four-brain truck" : "New truck", {load: 4}]])}
      {choices("request_speed", (get("request_speed")?.choices ?? []).map(speed => [`Request ${title(String(speed))}`, {speed}]))}
      {choices("next_morning", [[`Start Day ${w.day + 1}`, {to_day: w.day + 1}]])}
      {choices("ack_quota", [["Acknowledge quota", {}]])}
      {choices("appoint", [["Post LIMEN at Security", {security: "LIMEN", ...tuned}], ["Post STILETTO at Security", {security: "STILETTO", ...tuned}]])}
      {choices("rule", rulings.map(([choice, label]) => [label, {choice}]))}
      {choices("checkout_rule", [["Check supervisor ID", {choice: "check_id"}], ["Accept recognition", {choice: "recognize"}]])}
      {choices("ring", [["Ring LIMEN", {}]])}
    </div>
    {inspect && <div className={s.form}>
      <label htmlFor={ids + "-inspection"}>Inspection post</label>
      <select id={ids + "-inspection"} value={inspectPost} onChange={event => setInspectPost(event.target.value)}>
        {workPosts.map(post => <option key={post} value={post}>{title(post)}</option>)}
      </select>
      <button type="button" disabled={pending} onClick={() => intent(inspect, {post: inspectPost})}>Request inspection</button>
    </div>}
    {reassign && <div className={s.form}>
      <label htmlFor={ids + "-nickname"}>Shift nickname</label>
      <select id={ids + "-nickname"} value={named} onChange={event => setNickname(event.target.value)}>
        {w.nicknames.map(name => <option key={name}>{name}</option>)}
      </select>
      <label htmlFor={ids + "-destination"}>Destination post</label>
      <select id={ids + "-destination"} value={destination} onChange={event => setDestination(event.target.value)}>
        {workPosts.map(post => <option key={post} value={post}>{title(post)}</option>)}
      </select>
      <button type="button" disabled={pending} onClick={() => intent(reassign, {nickname: named, post: destination})}>Send reassignment</button>
    </div>}
    {w.work_order && <p>{title(w.work_order.kind)} · {title(w.work_order.post)} · {title(w.work_order.stage)}{w.work_order.actor_id ? ` · ${w.work_order.actor_id}` : ""}</p>}
  </section> : null;
  // Controls-only mode lets every presentation (not just Art) answer calls in playthrough.
  if (controlsOnly) return <div className={s.console}>{controls}</div>;
  return <main className={s.player} aria-label={`Day ${w.day} factory`} data-opening={isOpening} data-shot={w.shot?.label ?? room}
    data-presentation-tick={w.presentation_tick} data-shift-tick={w.shift_tick}>
    <header className={s.readout}>
      <div><h1>{w.phase === "morning" ? `Day ${w.day} morning` : w.phase === "complete" ? "Shift closed" : `Day ${w.day}`}</h1>
        <p>{w.shot?.label ?? (w.phase === "morning" ? "Operator console" : `${title(room)} camera`)}</p></div>
      <p className={s.quota}>Quota <strong>{w.quota.clean_total}/{w.quota.target}</strong></p>
    </header>
    {!isOpening && <nav className={s.feeds} aria-label="Room cameras">
      {(["security", "conveyor"] as const).map(feed => <button type="button" key={feed} aria-pressed={room === feed}
        onClick={() => chooseRoom(feed)}>{title(feed)}{w.posting[feed] && <span> · {w.posting[feed]}</span>}</button>)}
    </nav>}
    {!(isOpening && w.phase === "checkout") && <RoomCamera
      frame={view.frame} render={view.render} room={room} captioned={captioned} tuning={tuning} onReady={onReady}/>}
    {isOpening && w.phase === "checkout" && <p className={s.blackout}>Day 1 · Shift out</p>}
    {w.phase === "working" && <div className={s.floorReadout}>
      <span>Speed · {title(w.speed.actual)}</span>
      <span>Next tray · {w.next_tray ? `#${w.next_tray.id} · ${w.next_tray.clean ? "Clean" : "Raw"}` : "Rollers empty"}</span>
      <span>Wear · {w.wear}</span>
    </div>}
    <span className={s.sr} aria-live="polite">{captioned && w.captions.map(cue => `${cue.speaker_label} · ${cue.text}`).join("\n")}</span>

    <div className={s.console}>
      {controls}
      {report && <BellReport bell={latestBell}/>}
      {(!isOpening || stock.length > 0) && <details className={s.status}>
        <summary>Floor status</summary>
        <dl>
          <div><dt>West gate</dt><dd>{w.truck.id ? `${title(w.truck.phase)} · ${w.truck.id}` : "Free"}</dd></div>
          <div><dt>Actual speed</dt><dd>{title(w.speed.actual)} · {(w.speed.actual_mm_s / 1000).toFixed(2)} m/s</dd></div>
          <div><dt>Requested speed</dt><dd>{title(w.speed.requested)} · {title(w.speed.stage)}</dd></div>
          <div><dt>Wear</dt><dd>{w.wear}</dd></div>
          <div><dt>Logistics delivered</dt><dd>{w.delivered_total}</dd></div>
          <div><dt>Next tray</dt><dd>{w.next_tray ? `#${w.next_tray.id} · ${w.next_tray.clean ? "clean" : "raw"} · ${title(w.next_tray.location)}` : "Rollers empty"}</dd></div>
          {!isOpening && <>
            <div><dt>Waiting at Security</dt><dd>{w.crew_waiting.join(", ") || "Clear"}</dd></div>
            <div><dt>STILETTO’s ID</dt><dd>{w.checkout.card_holder}{w.checkout.checked ? " · checked" : ""}</dd></div>
          </>}
        </dl>
        {stock.length > 0 && <>
          <label htmlFor={ids+"-tray"}>Track tray</label>
          <select id={ids+"-tray"} value={tray?.id ?? ""} onChange={event => setFocusItem(event.target.value)}>
            {!tray && <option value="">Select tray</option>}
            {stock.map(item => <option key={item.id} value={item.id}>#{item.number}</option>)}
          </select>
          {tray && <p>#{tray.number} · {title(tray.location)}{tray.holder_id ? ` · held by ${tray.holder_id}` : ""}
            {tray.reserved_by ? ` · reserved by ${tray.reserved_by}` : ""}{tray.clean_credited ? " · clean stroke credited" : ""}{tray.loss ? ` · ${tray.loss}` : ""}</p>}
        </>}
      </details>}
      {!isOpening && w.bells.some(bell => bell !== (report ? latestBell : undefined)) && <details className={s.status}>
        <summary>Earlier bell reports</summary>
        {w.bells.filter(bell => !report || bell !== latestBell).map(bell => <BellReport key={bell.day} bell={bell}/>)}
      </details>}
    </div>
  </main>;
}
