/** Viewer transport vocabulary. The kernel remains the only time authority. */
export const seekSeconds = 10;
export type Speed = .5 | 1 | 2 | 4;
export type Transport = { paused: boolean; speed: Speed };