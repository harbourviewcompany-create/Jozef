import test from 'node:test';
import assert from 'node:assert/strict';
import {needsPresentation} from '../.typed-build/game/presentation-demand.js';
test('JW353 skips only identical borrowed snapshots, never changed input or animation',()=>{
 const a=Object.freeze({revision:5,clock:90}),b={...a},tick={...a,clock:91};
 assert.equal(needsPresentation(a,a,false,false,false),false);
 for(const flag of [[true,false,false],[false,true,false],[false,false,true]])assert.equal(needsPresentation(a,a,...flag),true);
 assert.equal(needsPresentation(b,a,false,false,false),true);assert.equal(needsPresentation(tick,a,false,false,false),true);
 assert.equal(needsPresentation(a,undefined,false,false,false),true);
});
