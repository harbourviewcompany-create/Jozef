import type {TreePick} from './tree-picking.js';

// Fixed uniform footprint. Fade the outermost shadow before replacing it.
export const shadowCount=6;
export function forestShadows(trees:readonly TreePick[],x:number,z:number,out:Float32Array){
 out.fill(0);
 for(const tree of trees){
  const dx=tree.x-x,dz=tree.z-z,d=dx*dx+dz*dz;
  if(d>=144)continue;
  let i=0;
  while(i<out.length&&out[i+3]!==0&&out[i+3]!<=d+1)i+=4;
  if(i===out.length)continue;
  out.copyWithin(i+4,i,out.length-4);
  out[i]=tree.x;out[i+1]=tree.z;out[i+2]=tree.h;out[i+3]=d+1;
 }
 const limit=out[out.length-1]||145;
 for(let i=3;i<out.length;i+=4)if(out[i])out[i]=Math.min(1,(limit-out[i]!)/25);
}

// Only dedicated meadow blade tips use this material. No pickable mesh moves.
export const wildernessVertex=`
uniform float time;
uniform vec4 canopy[${shadowCount}];
uniform vec4 walker;
vec3 meadow(vec3 position,vec3 paint){
 vec2 q=position.xz;
 vec2 sun=vec2(cos(time*.002618),sin(time*.002618));
 float shade=1.-smoothstep(.04,.86,dot(q-walker.xy,q-walker.xy));
 for(int i=0;i<${shadowCount};i++){
  vec2 delta=q-canopy[i].xy;
  float reach=canopy[i].z*.34;
  delta-=sun*clamp(dot(delta,sun),0.,reach);
  shade=max(shade,canopy[i].w*(1.-smoothstep(.08,.3+reach*reach*.65,dot(delta,delta))));
 }
 float meadowTone=sin(q.x*1.37+q.y*.6)*sin(q.y*1.91-q.x*.8);
 return paint*(1.+meadowTone*.09)*mix(vec3(1.),vec3(.48,.62,.75),shade);
}`;
