/** Presentation contract for the live floor viewer: names, duties and command vocabulary.
 * Simulation state lives only in the Rust kernel; nothing here admits or advances a run. */
export type Point = [number, number];
export type Room = 'security' | 'conveyor';
export type Lead = 'LIMEN' | 'STILETTO';
export type Phase = 'briefing' | 'shift' | 'close';
export type Duty = 'waiting' | 'approaching' | 'cleared' | 'working' | 'detained' | 'clerk' | 'supervising' | 'standing' | 'seeking' | 'walking' | 'departing' | 'outside';
export type Rule = 'appoint' | 'issue-pass' | 'accelerate' | 'slow' | 'rush' | 'endorse' | 'assign' | 'clear' | 'post' | 'reject-pass';
export type Command = { id: string; day: number; action: Rule; room: Room; target: string; incident: string; tick: number };
export type ApproachZone = 'outside' | 'lobby' | 'dispatch';
export function approachZone(room: string): room is ApproachZone { return room === 'outside' || room === 'lobby' || room === 'dispatch'; }
export type Mark = { seq: number; tick: number; day: number; kind: string; room: Room | ApproachZone; anchor: string; at: Point; actor: string; subject: string; text: string; audience: string[] };
export type Task = { duty: Duty; facing?: string; path: Point[]; destination: Point; walked: number; moving: boolean; station: number; choice: string };
export type Piece = { id: string; stage: number; status: 'process' | 'travel' | 'rack'; ready: number; at: Point };
export type Pressure = 'quiet' | 'approach' | 'demand' | 'refusal' | 'clash' | 'settled';
export type Case = { id: string; subject: string; opened: number; deadline: number; status: 'open' | 'pass' | 'detention' };
export const Hz = 20;
export const shiftTicks = 1800;
export const stations = ['intake', 'wash', 'belt', 'forge'] as const;
export const candidates = ['sam', 'max', 'bob', 'jo', 'lou', 'mae', 'kit', 'ben'];
export const stationOwners = ['sam', 'bob', 'jo', 'max'];
export const otherLead = (lead: Lead): Lead => lead === 'LIMEN' ? 'STILETTO' : 'LIMEN';