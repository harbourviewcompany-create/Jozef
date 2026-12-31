import {flight,keeper,shotScores} from '../packages/world-kernel/valley.js';
import type {Score} from '../packages/world-kernel/contracts.js';

// Local coordinates on the existing 4 x 2.6 pitch. The negative X goal
// faces the player at the centre. The keeper spans the canonical save zone.
export function pitchMotion(clock:number,score:Score,reduced:boolean){
 const last=score.last,age=last===undefined?Infinity:clock-last;
 const active=last!==undefined&&age>=0&&age<20;
 const arrival=active&&age>=flight;
 const goal=arrival&&shotScores(last!);
 const t=active?(reduced?Number(arrival):Math.min(1,age/flight)):0;
 const after=arrival?(reduced?1:(age-flight)/(20-flight)):0;
 const ball={x:-.65-1.21*t+after*(goal?-.10:.72),
  y:.15+.25*t+.9*t*(1-t)-after*.25,z:after*(goal?0:.32)};
 return {ball,keeperZ:keeper(clock)*.018,arrival,goal};
}
