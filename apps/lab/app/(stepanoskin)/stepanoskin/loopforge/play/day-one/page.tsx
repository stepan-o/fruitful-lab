import type {Metadata} from 'next';
import GameClient from '@/components/loopforge/first-shift/GameClient';
import {firstShiftMedia} from '@/lib/loopforge/first-shift/media';
export const metadata:Metadata={title:'Day One · Loopforge',description:'The first shift, running live on the approved factory floor.'};
export default function Page(){
  return <GameClient media={firstShiftMedia()} initialIntro/>;
}
