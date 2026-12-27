import { daysSave, type DaysJournal } from "./days-profile";

export const savesKey = "loopforge.campaign.slots.1";
const recoveryKey = "loopforge.campaign.slots.recovery.1";
const carriedKey = "loopforge.playtest.days-1-3.slots.1";
const earlierKeys = ["loopforge.kernel.journal.1", "loopforge.kernel.day-one.1", "loopforge.playthrough.1"];

export type Bookmark = { tick: number; hash: string };
export const replayPoints = {
  morning2: "Day 2 morning",
  morning3: "Day 3 morning",
  ruling: "Day 2 ruling",
  last: "Last decision",
} as const;
export type ReplayPoint = keyof typeof replayPoints;
export type Bookmarks = Partial<Record<ReplayPoint, Bookmark>>;
export type PlannedTruck = { day: number; shiftTick: number };
type CarriedDecision = {before?: {world?: {day: number; shift_tick: number}}; input?: {
  tick_target: number; cmd?: {payload?: {action?: string}};
}};
export type Slot = {
  slot_id: string;
  label: string;
  journal: DaysJournal | null;
  bookmarks: Bookmarks;
  trucks: (PlannedTruck & { tick: number })[];
};

function slotsAt(storage: Storage, key: string): Slot[] {
  const raw: unknown = JSON.parse(storage.getItem(key) ?? "[]");
  if (!Array.isArray(raw)) throw Error("Saved shift list could not be read.");
  return raw.map(slot => {
    if (!slot || typeof slot.slot_id !== "string" || typeof slot.label !== "string" || !daysSave(slot.journal))
      throw Error("Some saved shifts could not be read.");
    const bookmarks: Bookmarks = {};
    for (const key of Object.keys(replayPoints) as ReplayPoint[]) {
      const mark = slot.bookmarks?.[key];
      if (mark && Number.isSafeInteger(mark.tick) && mark.tick >= 0 && mark.tick <= slot.journal.head &&
          typeof mark.hash === "string" && /^[a-f0-9]{64}$/.test(mark.hash)) bookmarks[key] = mark;
    }
    const carriedTrucks = Array.isArray(slot.decisions) ? slot.decisions.flatMap((decision: CarriedDecision) => {
      const w = decision?.before?.world;
      return decision?.input?.cmd?.payload?.action === "dispatch" && w
        ? [{tick: decision.input!.tick_target, day: w.day, shiftTick: w.shift_tick}] : [];
    }) : [];
    const trucks = (Array.isArray(slot.trucks) ? slot.trucks : carriedTrucks).filter((truck: Slot["trucks"][number]) =>
      truck && [2, 3].includes(truck.day) && Number.isSafeInteger(truck.tick) &&
      Number.isSafeInteger(truck.shiftTick) && truck.shiftTick >= 0);
    return {slot_id: slot.slot_id, label: slot.label, journal: slot.journal, bookmarks, trucks};
  });
}

export function readSlots(storage: Storage) {
  const slots = new Map<string, Slot>();
  const messages: string[] = [];
  let writableKey: string | null = savesKey;
  for (const key of [carriedKey, savesKey, recoveryKey]) {
    if (key === recoveryKey && writableKey !== recoveryKey) continue;
    try {
      for (const slot of slotsAt(storage, key)) slots.set(slot.slot_id, slot);
    } catch (error) {
      messages.push(String((error as Error).message));
      if (key === savesKey) writableKey = recoveryKey;
      if (key === recoveryKey && writableKey === recoveryKey) writableKey = null;
    }
  }
  if (writableKey !== savesKey)
    messages.push(writableKey ? "The unreadable save record stays in this tab. New progress uses a separate record."
      : "The unreadable save records stay in this tab. Progress lasts while this page stays open.");
  if (earlierKeys.some(key => storage.getItem(key) !== null))
    messages.push("This tab has progress from the previous factory layout. It stays in this tab. Enter factory starts a separate run of the revised shift.");
  return {slots: [...slots.values()], message: messages.join(" "), writableKey};
}

export function trimSlot(slot: Slot, tick: number) {
  return {
    ...slot,
    bookmarks: Object.fromEntries(Object.entries(slot.bookmarks).filter(([, mark]) => mark.tick <= tick)),
    trucks: slot.trucks.filter((truck: Slot["trucks"][number]) => truck.tick <= tick),
  };
}
