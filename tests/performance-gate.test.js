import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
// Exercise the real browser gate under the exact hosted environment that
// previously converted misses into warnings. Both classifications share raw samples.
const run=(tier,p95,p99,count=120)=>spawnSync(process.execPath,['-e',`
 const {assertFrameGate}=require('./browser-tests/performance-gate.cjs');
 const p95=${p95},p99=${p99},count=${count};
 const b=(observed,limit)=>({observed,limit,samples:count,status:observed<=limit?'pass':'fail'});
 const simulationP95=b(1,4);
 assertFrameGate({performanceGateVersion:'JW354-v1',frame:{p95,p99,windowCount:count},
 budgets:{frameP95:b(p95,33.4),frameP99:b(p99,50),simulationP95},
 previewBudgets:{frameP95:b(p95,40),frameP99:b(p99,83.3),simulationP95}});
`],{env:{...process.env,GITHUB_ACTIONS:'true',JOZEF_PERFORMANCE_GATE:tier},encoding:'utf8'});
test('hosted preview frame limits fail closed, including exact boundaries and inadequate samples',()=>{
 assert.equal(run('preview',40,83.3).status,0);
 for(const args of [[40.00001,83.3],[40,83.30001],[40,83.3,119]])assert.notEqual(run('preview',...args).status,0);
});
test('production gate remains independent and strictly stronger on the same measurement',()=>{
 assert.equal(run('production',33.4,50).status,0);
 assert.notEqual(run('production',33.40001,50).status,0);
 assert.notEqual(run('production',33.4,50.00001).status,0);
 assert.notEqual(run('invalid',20,30).status,0);
});
