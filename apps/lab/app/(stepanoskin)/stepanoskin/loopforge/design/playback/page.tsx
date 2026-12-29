import type {Metadata} from 'next';
import GameClient from '@/components/loopforge/first-shift/GameClient';
import {firstShiftMedia} from '@/lib/loopforge/first-shift/media';
export const metadata: Metadata = {
  title: 'Canonical playback · Loopforge',
  description: 'One kernel-driven Day One playback: floor plan, overhead rehearsal, playthrough and conveyor schematics from the same verified frames.',
};
export default function Page() {
  return <GameClient media={firstShiftMedia()} design/>;
}