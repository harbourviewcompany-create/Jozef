// No runtime flag can turn a production measurement into a preview pass.
// The test runner explicitly chooses which labeled classification is required.
const {expect}=require('@playwright/test');
const tier=process.env.JOZEF_PERFORMANCE_GATE??'preview';
if(!['preview','production'].includes(tier))throw Error('Invalid JOZEF_PERFORMANCE_GATE');
// Owner decision (2027-01-01): shared GitHub runners vary too much to fail a
// build on frame time, so preview limits only warn there. Local runs and the
// production tier still enforce them. Judge speed on a real iPhone.
const advisory=process.env.GITHUB_ACTIONS==='true'&&tier==='preview';
function frameBudget(within,message){
 if(advisory){if(!within)console.log('::warning title=Frame budget::'+message);return;}
 expect(within,message).toBe(true);
}
function assertFrameGate(report){
 expect(report.performanceGateVersion).toBe('JW354-v1');
 const production=report.budgets,preview=report.previewBudgets;
 for(const [key,metric,productionLimit,previewLimit] of [['frameP95','p95',33.4,40],['frameP99','p99',50,83.3]]){
  for(const [b,limit] of [[production,productionLimit],[preview,previewLimit]]){
   expect(b[key].limit).toBe(limit);
   expect(b[key].samples).toBe(report.frame.windowCount);
   expect(b[key].samples).toBeGreaterThanOrEqual(120);
   expect(b[key].observed).toBe(report.frame[metric]);
   expect(b[key].status).toBe(b[key].observed<=limit?'pass':'fail');
  }
  frameBudget((tier==='preview'?preview:production)[key].status==='pass',JSON.stringify({tier,production:production[key],preview:preview[key]}));
 }
 expect(preview.simulationP95).toEqual(production.simulationP95);
 expect(production.simulationP95.limit).toBe(4);
 expect(production.simulationP95.samples).toBeGreaterThanOrEqual(120);
 expect(production.simulationP95.status).toBe('pass');
}
module.exports={assertFrameGate,frameBudget,tier};
