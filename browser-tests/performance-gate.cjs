// No runtime flag can turn a production measurement into a preview pass.
// The test runner explicitly chooses which labeled classification is required.
const {expect}=require('@playwright/test');
const tier=process.env.JOZEF_PERFORMANCE_GATE??'preview';
if(!['preview','production'].includes(tier))throw Error('Invalid JOZEF_PERFORMANCE_GATE');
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
  expect((tier==='preview'?preview:production)[key].status,JSON.stringify({tier,production:production[key],preview:preview[key]})).toBe('pass');
 }
 expect(preview.simulationP95).toEqual(production.simulationP95);
 expect(production.simulationP95.limit).toBe(4);
 expect(production.simulationP95.samples).toBeGreaterThanOrEqual(120);
 expect(production.simulationP95.status).toBe('pass');
}
module.exports={assertFrameGate,tier};
