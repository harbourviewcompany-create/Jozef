// Turns a joystick offset (x right, y down on screen) into one cardinal world
// step. The world contract accepts cardinal steps only.
export type Step=readonly [number,number];
// How much better another axis must be before a held direction changes.
const STICKINESS=.12;

export function steer(x:number,y:number,yaw:number|undefined,held:Step=[0,0]):Step{
 const length=Math.hypot(x,y);
 if(!length)return [0,0];
 // Flat views: screen axes are world axes.
 if(yaw===undefined)return Math.abs(x)>=Math.abs(y)?[Math.sign(x),0]:[0,Math.sign(y)];
 // 3D views: forward is (-cos,-sin) and right is (sin,-cos), as in the camera.
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 const wx=(x*sin+y*cos)/length,wz=(-x*cos+y*sin)/length;
 const best=Math.max(Math.abs(wx),Math.abs(wz));
 if((held[0]||held[1])&&wx*held[0]+wz*held[1]>=best-STICKINESS)return held;
 return Math.abs(wx)>=Math.abs(wz)?[Math.sign(wx),0]:[0,Math.sign(wz)];
}
