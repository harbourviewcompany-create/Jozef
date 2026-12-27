import type {Pose} from './motion.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import {camera} from '../packages/presentation/camera.js';
import {terrainDependencies,voxel} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import {RenderingDependencies} from '../packages/presentation/dependencies.js';
import {frontierTerrain,frontierApron,mergeTerrainMeshes,type TerrainMesh} from './frontier-terrain.js';
import {createFrontierDecor,buildingMesh,characterMesh} from './frontier-assets.js';
import {indexFrontierMesh,interleaveFrontierMesh,frontierFrustum,visibleFrontierRuns,type MeshRange,type DrawRun,type FrontierFrustum} from './frontier-buffers.js';

const vertex=`#version 300 es
precision highp float;
in vec3 position;in vec3 normal;in vec3 color;
uniform vec3 eye;uniform vec3 offset;uniform float rotation;uniform vec2 angles;uniform float aspect;
out vec3 vNormal;out vec3 vColor;out vec3 vWorld;out float vDepth;
void main(){
 mat3 turn=mat3(cos(rotation),0.,-sin(rotation),0.,1.,0.,sin(rotation),0.,cos(rotation));
 vec3 world=turn*position+offset;vec3 d=world-eye;
 float along=-d.x*cos(angles.x)-d.z*sin(angles.x);
 float depth=along*cos(angles.y)-d.y*sin(angles.y);
 float up=along*sin(angles.y)+d.y*cos(angles.y);
 float right=d.x*sin(angles.x)-d.z*cos(angles.x);
 gl_Position=vec4(right*1.856617647/aspect,up*1.856617647,1.000834*depth-.2000834,depth);
 vNormal=turn*normal;vColor=color;vDepth=depth;vWorld=world;
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 vNormal;in vec3 vColor;in vec3 vWorld;in float vDepth;
uniform float time;out vec4 pixel;
void main(){
 vec3 n=normalize(vNormal);vec3 sun=normalize(vec3(-.6,.8,.35));
 float phase=time*.002617994;float day=.72+.28*sin(phase);
 float diffuse=max(0.,dot(n,sun));float hemisphere=.60+.16*max(0.,n.y);
 float grain=.985+.015*sin(vWorld.x*.7+vWorld.z*.9+vWorld.y*.3);
 vec3 light=vec3(hemisphere)+vec3(1.,.83,.57)*diffuse*.70;
 vec3 lit=pow(vColor*light*grain*day,vec3(.78));
 vec3 fog=vec3(.59,.70,.69);float haze=1.-exp(-max(0.,vDepth-18.)*.014);
 pixel=vec4(mix(lit,fog,haze),1.);
}`;
const skyVertex=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;
const skyFragment=`#version 300 es
precision highp float;in vec2 uv;out vec4 pixel;void main(){
 vec3 col=mix(vec3(.77,.81,.72),vec3(.23,.43,.53),smoothstep(0.,1.,uv.y));
 float sun=exp(-length((uv-vec2(.73,.74))*vec2(1.6,1.))*11.);
 col+=vec3(.35,.22,.08)*sun;pixel=vec4(col,1.);}`;
export const MAX_GPU_BYTES=16*1024*1024;
type BufferSet={buffers:WebGLBuffer[];vertices:number;bytes:number;lease?:RenderingAllocation;vao?:WebGLVertexArrayObject;indexBytes?:number;ranges?:MeshRange[];visibility?:{key:readonly number[];runs:DrawRun[]}};
type Figure={mesh:BufferSet;phase:number;kind:string};
const MAX_FIGURES=16;
export function createFrontierGPU(canvas:HTMLCanvasElement,owner=new RenderingResources(MAX_GPU_BYTES),options:{cull?:boolean}={}){
 canvas.width=0;canvas.height=0;
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)return;
 const graphics=gl;
 const backing=owner.reserve(0,'GPU color/depth backing');
 let disposed=false,lost=false,bytes=0,peakBytes=0,rebuilds=0;
 const programs:WebGLProgram[]=[],shaders:WebGLShader[]=[];
 const empty=():BufferSet=>({buffers:[],vertices:0,bytes:0});
 let terrain=empty(),decor=empty();
 const figures=new Map<string,Figure>();
 let figureUploads=0,drawCalls=0,submitted=0,available=0;
 const graph=new RenderingDependencies<'region'|'terrain'>({region:[],terrain:['region']});
 let lens:(()=>ReturnType<typeof camera>)|undefined;
 let lastRegion:{directory:object;key:readonly number[]}|undefined;
 let lastTarget:Position|undefined;
 function compile(type:number,source:string){
  const shader=graphics.createShader(type);if(!shader)throw Error('GPU shader allocation failed');
  shaders.push(shader);graphics.shaderSource(shader,source);graphics.compileShader(shader);
  if(!graphics.getShaderParameter(shader,graphics.COMPILE_STATUS))throw Error('GPU shader compilation failed: '+graphics.getShaderInfoLog(shader));return shader;
 }
 function program(v:string,f:string){
  const p=graphics.createProgram();if(!p)throw Error('GPU program allocation failed');programs.push(p);
  graphics.attachShader(p,compile(graphics.VERTEX_SHADER,v));graphics.attachShader(p,compile(graphics.FRAGMENT_SHADER,f));graphics.linkProgram(p);
  if(!graphics.getProgramParameter(p,graphics.LINK_STATUS))throw Error('GPU program linking failed');return p;
 }
 function release(set:BufferSet){
  if(set.vao)graphics.deleteVertexArray(set.vao);
  for(const b of set.buffers)graphics.deleteBuffer(b);
  bytes-=set.bytes;set.lease?.release();delete set.lease;delete set.vao;delete set.visibility;delete set.ranges;delete set.indexBytes;
  set.buffers=[];set.bytes=0;set.vertices=0;
 }
 function clearFigures(){for(const {mesh} of figures.values())release(mesh);figures.clear();}
 function upload(mesh:TerrainMesh,indexed=false){
  const packed=indexed?indexFrontierMesh(mesh):undefined,data=packed?.vertices??interleaveFrontierMesh(mesh);
  const required=data.byteLength+(packed?.indices.byteLength??0);
  if(bytes+required>MAX_GPU_BYTES)throw Error('GPU aggregate buffer budget exceeded');
  const set=empty();set.lease=owner.reserve(required,'GPU vertex/index buffers');
  try{
   const vao=graphics.createVertexArray();if(!vao)throw Error('GPU vertex array allocation failed');
   set.vao=vao;graphics.bindVertexArray(vao);
   const vertexBuffer=graphics.createBuffer();if(!vertexBuffer)throw Error('GPU buffer allocation failed');
   set.buffers.push(vertexBuffer);graphics.bindBuffer(graphics.ARRAY_BUFFER,vertexBuffer);
   graphics.bufferData(graphics.ARRAY_BUFFER,data,indexed?graphics.STATIC_DRAW:graphics.DYNAMIC_DRAW);
   for(let i=0;i<attributes.length;i++){
    const attribute=attributes[i];if(attribute===undefined||attribute<0)continue;
    graphics.enableVertexAttribArray(attribute);graphics.vertexAttribPointer(attribute,3,graphics.FLOAT,false,36,i*12);
   }
   if(packed){
    const buffer=graphics.createBuffer();if(!buffer)throw Error('GPU index allocation failed');set.buffers.push(buffer);
    graphics.bindBuffer(graphics.ELEMENT_ARRAY_BUFFER,buffer);graphics.bufferData(graphics.ELEMENT_ARRAY_BUFFER,packed.indices,graphics.STATIC_DRAW);
    set.indexBytes=packed.indices.BYTES_PER_ELEMENT;set.ranges=packed.ranges;
   }
   if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU buffer upload failed');
  }catch(error){if(set.vao)graphics.deleteVertexArray(set.vao);for(const b of set.buffers)graphics.deleteBuffer(b);set.lease.release();throw error;}
  finally{graphics.bindVertexArray(null);graphics.bindBuffer(graphics.ARRAY_BUFFER,null);}
  set.bytes=required;set.vertices=packed?.indices.length??mesh.positions.length/3;bytes+=required;peakBytes=Math.max(peakBytes,bytes);return set;
 }
 let surface:WebGLProgram,sky:WebGLProgram;
 let attributes:number[]=[];
 try{surface=program(vertex,fragment);sky=program(skyVertex,skyFragment);}catch(error){dispose();throw error;}
 const uniform=(name:string)=>graphics.getUniformLocation(surface,name);
 const locations={eye:uniform('eye'),offset:uniform('offset'),angles:uniform('angles'),aspect:uniform('aspect'),time:uniform('time'),rotation:uniform('rotation')};
 attributes=['position','normal','color'].map(name=>graphics.getAttribLocation(surface,name));
 function paint(set:BufferSet,offset:Position={x:0,y:0,z:0},rotation=0,frustum?:FrontierFrustum,key?:readonly number[]){
  if(!set.vao||!set.vertices)return;
  graphics.uniform1f(locations.rotation,rotation);graphics.uniform3f(locations.offset,offset.x,offset.y,offset.z);
  graphics.bindVertexArray(set.vao);available+=set.vertices;
  if(set.indexBytes){
   let runs:DrawRun[];
   if(options.cull!==false&&frustum&&key&&set.ranges){
    if(!set.visibility||!key.every((v,i)=>Object.is(v,set.visibility?.key[i])))set.visibility={key:[...key],runs:visibleFrontierRuns(set.ranges,frustum)};
    runs=set.visibility.runs;
   }else runs=[{first:0,count:set.vertices}];
   for(const run of runs){
    graphics.drawElements(graphics.TRIANGLES,run.count,set.indexBytes===2?graphics.UNSIGNED_SHORT:graphics.UNSIGNED_INT,run.first*set.indexBytes);
    drawCalls++;submitted+=run.count;
   }
  }else{graphics.drawArrays(graphics.TRIANGLES,0,set.vertices);drawCalls++;submitted+=set.vertices;}
 }
 let thirdPerson=true;
 function render(world:PhysicalWorld,id:ActorId,yaw:number,pitch:number,target:Position,localPose?:Pose,peerPose?:Pose){
  lens=undefined;drawCalls=submitted=available=0;
  if(disposed||lost)throw Error('Frontier GPU unavailable');
  const authoritative=world.entities[id].position;
  const p=localPose?.visual??authoritative;
  const center={x:Math.floor(authoritative.x/8)*8,y:authoritative.y,z:Math.floor(authoritative.z/8)*8};
  const min={x:center.x-105,y:center.y-11,z:center.z-105},max={x:center.x+105,y:center.y+15,z:center.z+105};
  const directory=world.version===2?world.chunks:world.edits;
  const regionKey=[world.seed,world.generator??0,world.version,center.x,center.y,center.z];
  // Immutable terrain directory identity survives ordinary simulation ticks.
  // Regional token evaluation is needed only on a world or center change.
  if(!lastRegion||lastRegion.directory!==directory||!regionKey.every((v,i)=>Object.is(v,lastRegion?.key[i]))){
   graph.observe('region',[...regionKey,...terrainDependencies(world,min,max)]);
   lastRegion={directory,key:regionKey};
  }
  graph.execute(['terrain'],node=>{
   if(node!=='terrain')return;
   // Reclaim cosmetic caches before a transactional terrain replacement.
   clearFigures();
   const nextTerrain=upload(frontierTerrain(world,center,24),true);
   let nextDecor:BufferSet;
   try{
   const heights=new Map<number,number>();
   const ground=(x:number,z:number)=>{
    const a=Math.round(x),b=Math.round(z),dx=a-center.x,dz=b-center.z;
    if(Math.abs(dx)>105||Math.abs(dz)>105)throw Error('Frontier ground outside reconstruction region');
    const key=(dx+105)*211+dz+105,known=heights.get(key);if(known!==undefined)return known;
    let height=center.y-10;
    for(let y=center.y+14;y>=center.y-10;y--)if(voxel(world,{x:a,y,z:b})!==null){height=y+1;break;}
    heights.set(key,height);return height;
   };
   nextDecor=upload(mergeTerrainMeshes(frontierApron(center,ground),createFrontierDecor(world.seed,center,ground)),true);
   }catch(error){release(nextTerrain);throw error;}
   release(terrain);release(decor);terrain=nextTerrain;decor=nextDecor;rebuilds++;
  });
  const viewYaw=yaw+(thirdPerson?.35:0);
  const pitchView=thirdPerson?Math.max(-.9,Math.min(1.1,pitch+.18)):pitch;
  // Third-person camera stays above local terrain; target remains canonical player.
  const distance=thirdPerson?7.5:0;
  const eye={x:p.x+.5+Math.cos(viewYaw)*distance,y:p.y+1.62+(thirdPerson?2.2:0),z:p.z+.5+Math.sin(viewYaw)*distance};
  const width=canvas.width,height=canvas.height;
  graphics.viewport(0,0,canvas.width,canvas.height);graphics.clearColor(.53,.68,.69,1);graphics.clear(graphics.COLOR_BUFFER_BIT|graphics.DEPTH_BUFFER_BIT);
  graphics.disable(graphics.DEPTH_TEST);graphics.bindVertexArray(null);graphics.useProgram(sky);graphics.drawArrays(graphics.TRIANGLES,0,3);
  graphics.enable(graphics.DEPTH_TEST);graphics.depthFunc(graphics.LEQUAL);graphics.useProgram(surface);
  graphics.uniform3f(locations.eye,eye.x,eye.y,eye.z);graphics.uniform2f(locations.angles,viewYaw,pitchView);graphics.uniform1f(locations.aspect,canvas.width/canvas.height);graphics.uniform1f(locations.time,world.clock);
  const aspect=canvas.width/canvas.height,frustum=frontierFrustum([eye.x,eye.y,eye.z],viewYaw,pitchView,aspect);
  const visibilityKey=[eye.x,eye.y,eye.z,viewYaw,pitchView,aspect];
  paint(terrain,undefined,0,frustum,visibilityKey);paint(decor,undefined,0,frustum,visibilityKey);
  // Entity figures derive exclusively from canonical identities and positions.
  const visible=Object.values(world.entities).filter(entity=>(entity.id!==id||thirdPerson)&&Math.hypot(entity.position.x-p.x,entity.position.z-p.z)<=28);
  const visibleIds=new Set(visible.map(e=>String(e.id)));
  for(const [key,entry] of figures)if(!visibleIds.has(key)){release(entry.mesh);figures.delete(key);}
  for(const entity of visible){
   const pose=entity.id===id?localPose:peerPose;
   const q=entity.kind==='player'?(pose?.visual??entity.position):entity.position;
   const character=entity.kind==='player'||entity.kind==='citizen';
   const phase=character?(entity.kind==='player'?Math.asin(Math.max(-1,Math.min(1,pose?.swing??0))):world.clock*.2):0;
   const figure=figureFor(entity.id,entity.kind,phase,()=>character?characterMesh(entity.id==='p1',phase):buildingMesh(entity.id,0,0,0));
   paint(figure,{x:q.x+.5,y:q.y,z:q.z+.5},character?-Math.PI/2:0);
  }
  graphics.bindVertexArray(null);
  if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU frame submission failed');
  // The 32^3 ray sample cache is needed only if the player actually picks.
  // Capture exactly the successfully presented terrain and camera.
  let nextLens:ReturnType<typeof camera>|undefined;
  lens=()=>nextLens??=camera(world,{x:eye.x-.5,y:eye.y-1.62,z:eye.z-.5},viewYaw,pitchView,width,height);
  const revision=String(world.revision),size=String(bytes);
  if(canvas.dataset['renderedRevision']!==revision)canvas.dataset['renderedRevision']=revision;
  if(canvas.dataset['gpuBytes']!==size)canvas.dataset['gpuBytes']=size;
  if(!lastTarget||lastTarget.x!==target.x||lastTarget.y!==target.y||lastTarget.z!==target.z){canvas.dataset['target']=JSON.stringify(target);lastTarget={...target};}
 }
 function onLost(event:Event){event.preventDefault();lost=true;lens=undefined;}
 function dispose(){
  if(disposed)return;disposed=true;
  graphics.bindVertexArray(null);graphics.useProgram(null);graphics.bindBuffer(graphics.ARRAY_BUFFER,null);
  release(terrain);release(decor);clearFigures();
  for(const p of programs)graphics.deleteProgram(p);for(const s of shaders)graphics.deleteShader(s);
  programs.length=shaders.length=0;lens=undefined;lastRegion=undefined;lastTarget=undefined;backing.release();
  canvas.removeEventListener('webglcontextlost',onLost);canvas.width=0;canvas.height=0;
 }
 canvas.addEventListener('webglcontextlost',onLost);
 function resize(width:number,height:number){
  if(disposed||lost)throw Error('Frontier GPU unavailable');
  if(canvas.width===width&&canvas.height===height&&backing.bytes>0)return;
  lens=undefined;
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>960||height>960)throw Error('GPU viewport budget exceeded');
  try{backing.resize(width*height*8,()=>{canvas.width=0;canvas.height=0;canvas.width=width;canvas.height=height;});}
  catch(error){canvas.width=0;canvas.height=0;backing.resize(0,()=>{});throw error;}
 }
 function figureFor(id:string,kind:string,phase:number,build:()=>TerrainMesh):BufferSet{
  const existing=figures.get(id);
  if(existing&&existing.kind===kind&&Object.is(existing.phase,phase))return existing.mesh;
  const mesh=build();
  const required=mesh.positions.byteLength+mesh.normals.byteLength+mesh.colors.byteLength;
  if(existing&&existing.mesh.bytes===required){
   const b=existing.mesh.buffers[0];if(!b)throw Error('Missing figure buffer');
   graphics.bindBuffer(graphics.ARRAY_BUFFER,b);graphics.bufferSubData(graphics.ARRAY_BUFFER,0,interleaveFrontierMesh(mesh));
   if(graphics.getError()!==graphics.NO_ERROR){release(existing.mesh);figures.delete(id);throw Error('GPU figure update failed');}
   existing.phase=phase;existing.kind=kind;figureUploads++;return existing.mesh;
  }
  if(!existing&&figures.size>=MAX_FIGURES){
   const oldest=figures.entries().next().value;if(oldest){release(oldest[1].mesh);figures.delete(oldest[0]);}
  }
  // Appearance is unchanged; each visible figure owns its storage instead of
  // repeatedly overwriting one buffer still consumed by the preceding draw.
  const next=upload(mesh);
  if(existing)release(existing.mesh);
  figures.set(id,{mesh:next,kind,phase});figureUploads++;return next;
 }
 return {render,resize,dispose,pick:(x:number,y:number)=>lens?.().cast(x,y),setThirdPerson(value:boolean){if(thirdPerson!==value){thirdPerson=value;lens=undefined;}},
  report(){return {bytes,peakBytes,rebuilds,disposed,lost,limit:MAX_GPU_BYTES,backend:'WebGL2',figureUploads,figureCount:figures.size,drawCalls,submitted,available};}};
}
