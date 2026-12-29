// Static GPU geometry identity. Exact immutable regional dependencies, never
// the global world revision or a serialized approximation. Adjacent vertical
// generations are distinct: even a one-block change can move distant art.
export type FrontierGenerationKey={
 readonly key:readonly number[];
 readonly near:readonly unknown[];
 readonly wide:readonly unknown[];
};
function equal(a:readonly unknown[],b:readonly unknown[]){
 return a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
}
export function sameFrontierGeneration(a:FrontierGenerationKey,b:FrontierGenerationKey){
 return equal(a.key,b.key)&&equal(a.near,b.near)&&equal(a.wide,b.wide);
}
export function adjacentVerticalGeneration(a:FrontierGenerationKey,b:FrontierGenerationKey){
 // [seed,generator,version,x,y,z]; never retain for horizontal travel,
 // world identity changes, or non-adjacent elevation jumps.
 return a.key.length===6&&b.key.length===6&&a.key.every((v,i)=>i===4?Math.abs(v-b.key[i]!)===1:Object.is(v,b.key[i]));
}
export function frontierCapacityError(error:unknown){
 return error instanceof Error&&(error.message.startsWith('Rendering resource budget exceeded: ')||error.message==='GPU aggregate buffer budget exceeded');
}
