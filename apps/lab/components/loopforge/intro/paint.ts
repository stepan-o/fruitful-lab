import type {Skin as FloorSkin} from '../../../lib/loopforge/shifts/skin';

/** Sprite register + decoded sheets for the floor presenters. Asset loading only. */
export type Art = {sheets: Record<string, number[]>; checkpoint: (string | number)[][]; palm: number[]};
export type Bank = {art: Art; images: Record<string, CanvasImageSource>; world: FloorSkin['world']};
export type Camera = {x: number; y: number; scale: number; time: number; station?: [number, number]};