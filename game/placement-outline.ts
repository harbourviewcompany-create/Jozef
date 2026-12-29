import type {Position} from '../packages/world-kernel/contracts.js';
type Point=Readonly<{x:number;y:number}>;
export type Edge=Readonly<{from:Point;to:Point}>;
export type PlacementOutline=Readonly<{width:number;height:number;edges:readonly Edge[]}>;
const cubeEdges=[[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]] as const;
const squareEdges=[[0,1],[1,3],[3,2],[2,0]] as const;
function outline(points:readonly (Point|undefined)[],indices:readonly (readonly [number,number])[],width:number,height:number):PlacementOutline|undefined{
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return;
 // Near-plane clipping is deliberately conservative. Fall back to the
 // existing tap marker rather than imply an unverified block silhouette.
 if(points.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x/width-0.5)>2.5||Math.abs(p.y/height-0.5)>2.5))return;
 const edges:Edge[]=[];
 for(const [a,b] of indices){const from=points[a],to=points[b];if(!from||!to)return;edges.push({from,to});}
 return {width,height,edges};
}
export function classicOutline(p:Position,projection:Position,width:number,height:number){
 const x=(p.x-projection.x)*32,y=(projection.y-p.y)*32;
 return outline([{x,y},{x:x+32,y},{x,y:y+32},{x:x+32,y:y+32}],squareEdges,width,height);
}
export function valleyOutline(p:Position,origin:Position,width:number,height:number){
 const x=width/2+(p.x-origin.x-p.z+origin.z)*19,y=height/2-2+(p.x-origin.x+p.z-origin.z)*10-(p.y-origin.y)*20;
 // The existing Valley painter treats iso(p) as the top diamond centre.
 const points=[{x,y:y-10},{x:x+19,y},{x:x-19,y},{x,y:y+10}];
 return outline([...points,...points.map(q=>({x:q.x,y:q.y+20}))],cubeEdges,width,height);
}
export function perspectiveOutline(p:Position,project:(q:Position)=>Point|undefined,width:number,height:number){
 const points:(Point|undefined)[]=[];
 // The submitted lens projects cell centres at integer x/z; exact voxel
 // bounds therefore lie at centre ±.5 horizontally and y..y+1 vertically.
 for(const y of [0,1])for(const z of [-.5,.5])for(const x of [-.5,.5])points.push(project({x:p.x+x,y:p.y+y,z:p.z+z}));
 return outline(points,cubeEdges,width,height);
}
