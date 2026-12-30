// Presentation-only movement intent. Canonical movement remains a unit
// cardinal command, with the existing collision, revision and receipt checks.
export const MOVE_INTERVAL=190;
export const STICK_RADIUS=24, STICK_DEAD_ZONE=10;
export function frontierViewYaw(yaw:number,thirdPerson:boolean){return yaw+(thirdPerson ? .35 : 0);}
export function radialIntent(x:number,y:number,radius=STICK_RADIUS,deadZone=STICK_DEAD_ZONE){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(radius)||!Number.isFinite(deadZone)||radius<=0||deadZone<0||deadZone>=radius)return {x:0,y:0,strength:0,thumbX:0,thumbY:0};
 const length=Math.hypot(x,y),scale=Math.min(1,radius/Math.max(1,length));
 const strength=Math.max(0,Math.min(1,(length-deadZone)/(radius-deadZone)));
 return {x:strength?x/length:0,y:strength?y/length:0,strength,thumbX:x*scale,thumbY:y*scale};
}
export function repeatInterval(strength:number){
 const bounded=Number.isFinite(strength)?Math.max(0,Math.min(1,strength)):0;
 return MOVE_INTERVAL+Math.round(350*(1-bounded));
}
// Same horizontal basis as the shader and ray camera. Pitch cannot affect
// ground movement; an orbit changes the basis, not the canonical world axes.
export function screenToGround(x:number,y:number,yaw:number){
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 return {x:x*sin+y*cos,z:-x*cos+y*sin};
}
// Invert the valley's screen projection [(dx-dz)*19,(dx+dz)*10].
// Only ground axes are transformed; elevation still belongs to collision.
export function valleyToGround(x:number,y:number){
 return {x:x/38+y/20,z:-x/38+y/20};
}
// Bounded-error directional quantization. Keep fractional intent as a
// remainder rather than silently dropping a diagonal or inventing a move.
export function movementSteps(){
 let remainder=0,lastX=0,lastZ=0;
 function reset(){remainder=0;lastX=lastZ=0;}
 function next(x:number,z:number):{dx:number;dz:number}|undefined{
  if(!Number.isFinite(x)||!Number.isFinite(z)){reset();return;}
  const ax=Math.abs(x)<1e-9?0:Math.abs(x),az=Math.abs(z)<1e-9?0:Math.abs(z);
  if(!ax&&!az){reset();return;}
  const sx=ax?Math.sign(x):0,sz=az?Math.sign(z):0;
  if(sx!==lastX||sz!==lastZ){remainder=0;lastX=sx;lastZ=sz;}
  if(!ax)return {dx:0,dz:sz};
  if(!az)return {dx:sx,dz:0};
  const ratio=ax/(ax+az);
  remainder+=ratio;
  if(remainder>=.5){remainder-=1;return {dx:sx,dz:0};}
  return {dx:0,dz:sz};
 }
 return {next,reset};
}
