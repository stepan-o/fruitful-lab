import fs from 'node:fs';
const read = path => fs.readFileSync(new URL(path,import.meta.url),'utf8');
const floor = JSON.parse(read('../../../docs/loopforge/game-design/day-one-geometry.json'));
// intro/score.json retired: no runtime consumer; the kernel replays days-one-score.json.
// Runtime consumers live inside the app deployment root.
const keys=['version','zones','walls','portals','fixtures','forgeHall','stations','gate','contact','roomObjects','aisles'];
const geometry=JSON.stringify(Object.fromEntries(keys.map(k=>[k,floor[k]])))+'\n';
const floorPath=new URL('../lib/loopforge/intro/geometry.json',import.meta.url);
if(process.argv.includes('--check')) {
  if(fs.readFileSync(floorPath,'utf8')!==geometry)throw Error('Stale runtime geometry');
} else fs.writeFileSync(floorPath,geometry);