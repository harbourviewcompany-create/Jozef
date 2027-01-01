import type {TerrainMesh} from './frontier-terrain.js';

export type MeshRange={first:number;count:number;center:readonly [number,number,number];half:readonly [number,number,number]};
export type IndexedFrontierMesh={vertices:Float32Array;indices:Uint16Array|Uint32Array;ranges:MeshRange[]};
const STRIDE=9,RANGE_VERTICES=384;

/** Preserve every triangle's exact vertex attributes and winding. The short
 * reuse window captures adjacent quad triangles without global hashing or
 * welding across materials, normals, or signed zero. */
export type MeshSpan=Readonly<{mesh:TerrainMesh;start:number;end:number}>;
// The input spans are borrowed synchronous views of immutable regional rows.
// Keep the exact original global vertex order, short reuse window, index width
// and 384-index visibility grouping across every region/row boundary.
export function indexFrontierSpans(spans:readonly MeshSpan[],count:number,borrowed=false):IndexedFrontierMesh{
 if(!Number.isSafeInteger(count)||count<0||count%3)throw Error('Invalid frontier vertex count');
 let total=0;
 for(const {mesh,start,end} of spans){
  if(mesh.normals.length!==mesh.positions.length||mesh.colors.length!==mesh.positions.length||
     !Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||end>mesh.positions.length||start%9||end%9)throw Error('Invalid frontier mesh span');
  total+=(end-start)/3;
 }
 if(total!==count)throw Error('Frontier mesh span length mismatch');
 const vertices=new Float32Array(count*STRIDE),indices=count<=65536?new Uint16Array(count):new Uint32Array(count),ranges:MeshRange[]=[];
 let unique=0,i=0,minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
 function finish(first:number,end:number){
  ranges.push({first,count:end-first,center:[(minX+maxX)/2,(minY+maxY)/2,(minZ+maxZ)/2],half:[(maxX-minX)/2,(maxY-minY)/2,(maxZ-minZ)/2]});
  minX=minY=minZ=Infinity;maxX=maxY=maxZ=-Infinity;
 }
 for(const {mesh,start,end} of spans)for(let j=start;j<end;j+=3,i++){
  const x=mesh.positions[j]!,y=mesh.positions[j+1]!,z=mesh.positions[j+2]!;
  minX=Math.min(minX,x);minY=Math.min(minY,y);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);maxZ=Math.max(maxZ,z);
  let found=-1;
  for(let k=unique-1;k>=Math.max(0,unique-3);k--){
   const p=k*STRIDE;
   if(Object.is(vertices[p],x)&&Object.is(vertices[p+1],y)&&Object.is(vertices[p+2],z)&&
    Object.is(vertices[p+3],mesh.normals[j])&&Object.is(vertices[p+4],mesh.normals[j+1])&&Object.is(vertices[p+5],mesh.normals[j+2])&&
    Object.is(vertices[p+6],mesh.colors[j])&&Object.is(vertices[p+7],mesh.colors[j+1])&&Object.is(vertices[p+8],mesh.colors[j+2])){found=k;break;}
  }
  if(found<0){found=unique++;const p=found*STRIDE;
   vertices[p]=x;vertices[p+1]=y;vertices[p+2]=z;
   for(let k=0;k<3;k++){vertices[p+3+k]=mesh.normals[j+k]!;vertices[p+6+k]=mesh.colors[j+k]!;}
  }
  indices[i]=found;
  if((i+1)%RANGE_VERTICES===0||i+1===count)finish(Math.floor(i/RANGE_VERTICES)*RANGE_VERTICES,i+1);
 }
 // The streamed path borrows the oversize backing until synchronous GPU
 // consumption ends. Never allocate a redundant tight vertex-array copy.
 return {vertices:borrowed?vertices.subarray(0,unique*STRIDE):vertices.slice(0,unique*STRIDE),indices:unique<=65536&&indices instanceof Uint32Array?new Uint16Array(indices):indices,ranges};
}
export function indexFrontierMesh(mesh:TerrainMesh):IndexedFrontierMesh{
 return indexFrontierSpans([{mesh,start:0,end:mesh.positions.length}],mesh.positions.length/3);
}

// Synchronous GPU consumption of exact ordered mesh spans. Avoid the
// extra merged SoA arrays and tight-buffer copy; range/index reuse continues
// across the seam exactly as it does for the contiguous reference.
export function indexFrontierDecor(apron:TerrainMesh,decor:TerrainMesh):IndexedFrontierMesh{
 return indexFrontierSpans([{mesh:apron,start:0,end:apron.positions.length},{mesh:decor,start:0,end:decor.positions.length}],(apron.positions.length+decor.positions.length)/3,true);
}

export function interleaveFrontierMesh(mesh:TerrainMesh){
 const count=mesh.positions.length/3;if(!Number.isSafeInteger(count)||mesh.normals.length!==mesh.positions.length||mesh.colors.length!==mesh.positions.length)throw Error('Invalid frontier mesh');
 const data=new Float32Array(count*STRIDE);
 for(let i=0;i<count;i++)for(let k=0;k<3;k++){data[i*STRIDE+k]=mesh.positions[i*3+k]!;data[i*STRIDE+3+k]=mesh.normals[i*3+k]!;data[i*STRIDE+6+k]=mesh.colors[i*3+k]!;}
 return data;
}

type Plane=readonly [number,number,number,number];
export type FrontierFrustum={eye:readonly [number,number,number];planes:Plane[]};
/** Same clip-space equations as the shader. Bounds are rejected only when an
 * entire range lies outside one plane, with a float32 safety margin. */
export function frontierFrustum(eye:readonly [number,number,number],yaw:number,pitch:number,aspect:number):FrontierFrustum{
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),f=1.856617647;
 const depth=[-cy*cp,-sp,-sy*cp] as const,up=[-cy*sp,cp,-sy*sp] as const,right=[sy,0,-cy] as const;
 const plane=(axis:readonly [number,number,number],scale:number):Plane=>[depth[0]+axis[0]*scale,depth[1]+axis[1]*scale,depth[2]+axis[2]*scale,0];
 return {eye,planes:[plane(right,f/aspect),plane(right,-f/aspect),plane(up,f),plane(up,-f),[...depth,-.099],[-depth[0],-depth[1],-depth[2],241]]};
}
export type DrawRun={first:number;count:number};
export function visibleFrontierRuns(ranges:readonly MeshRange[],frustum:FrontierFrustum):DrawRun[]{
 const runs:DrawRun[]=[];const [ex,ey,ez]=frustum.eye;
 // Camera-invariant plane magnitudes and eye extent belong to the query,
 // not to each range. Preserve the exact original arithmetic/order for the
 // signed distance and safety margin, including boundary comparisons.
 const extent=Math.max(Math.abs(ex),Math.abs(ey),Math.abs(ez));
 const planes=frustum.planes.map(([x,y,z,w])=>({x,y,z,w,ax:Math.abs(x),ay:Math.abs(y),az:Math.abs(z),margin:Math.max(1,Math.abs(x)+Math.abs(y)+Math.abs(z))}));
 rangesLoop:for(const range of ranges){
  const [cx,cy,cz]=range.center,[hx,hy,hz]=range.half,dx=cx-ex,dy=cy-ey,dz=cz-ez;
  const margin=.1+Math.max(Math.abs(cx),Math.abs(cy),Math.abs(cz),extent)*0.00002;
  for(const {x,y,z,w,ax,ay,az,margin:scale} of planes){
   if(x*dx+y*dy+z*dz+w+ax*hx+ay*hy+az*hz < -margin*scale)continue rangesLoop;
  }
  const previous=runs.at(-1);
  // Submit at most one intervening small range to avoid excess native calls.
  if(previous&&range.first-(previous.first+previous.count)<=RANGE_VERTICES){previous.count=range.first+range.count-previous.first;}
  else runs.push({first:range.first,count:range.count});
 }
 return runs;
}


// A flat-lit shader may use one provoking vertex only when all three vertices
// carry the same finite normal and material. Check the actual Float32 payload
// before admitting that diagnostic shader, not assumptions about asset roles.
export function flatTriangleMaterial(mesh:TerrainMesh):boolean{
 const {positions,normals,colors}=mesh;
 if(positions.length%9||normals.length!==positions.length||colors.length!==positions.length)return false;
 for(let i=0;i<positions.length;i+=9)for(let j=0;j<3;j++){
  const a=normals[i+j]!,b=colors[i+j]!;
  if(!Number.isFinite(a)||!Number.isFinite(b)||!Object.is(a,normals[i+j+3])||!Object.is(a,normals[i+j+6])||!Object.is(b,colors[i+j+3])||!Object.is(b,colors[i+j+6]))return false;
 }
 return true;
}
