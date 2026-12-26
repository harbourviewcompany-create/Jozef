import type {Pose} from './motion.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import {camera} from '../packages/presentation/camera.js';
import {terrainDependencies,voxel} from '../packages/world-kernel/index.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import {RenderingDependencies} from '../packages/presentation/dependencies.js';
import {frontierTerrain,frontierApron,mergeTerrainMeshes,type TerrainMesh} from './frontier-terrain.js';
import {createFrontierDecor,buildingMesh,characterMesh} from './frontier-assets.js';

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
type BufferSet={buffers:WebGLBuffer[];vertices:number;bytes:number;lease?:RenderingAllocation};
export function createFrontierGPU(canvas:HTMLCanvasElement,owner=new RenderingResources(MAX_GPU_BYTES)){
 canvas.width=0;canvas.height=0;
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl)return;
 const graphics=gl;
 const backing=owner.reserve(0,'GPU color/depth backing');
 let disposed=false,lost=false,bytes=0,peakBytes=0,rebuilds=0;
 const programs:WebGLProgram[]=[],shaders:WebGLShader[]=[];
 const empty=():BufferSet=>({buffers:[],vertices:0,bytes:0});
 let terrain=empty(),decor=empty(),figure=empty();
 const graph=new RenderingDependencies<'region'|'terrain'>({region:[],terrain:['region']});
 let lens:ReturnType<typeof camera>|undefined;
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
 function release(set:BufferSet){for(const b of set.buffers)graphics.deleteBuffer(b);bytes-=set.bytes;set.lease?.release();delete set.lease;set.buffers=[];set.bytes=0;set.vertices=0;}
 function upload(mesh:TerrainMesh){
  const required=mesh.positions.byteLength+mesh.normals.byteLength+mesh.colors.byteLength;
  if(bytes+required>MAX_GPU_BYTES)throw Error('GPU aggregate buffer budget exceeded');
  const set=empty();
  set.lease=owner.reserve(required,'GPU vertex buffers');
  try{
   for(const data of [mesh.positions,mesh.normals,mesh.colors]){
    const b=graphics.createBuffer();if(!b)throw Error('GPU buffer allocation failed');set.buffers.push(b);
    graphics.bindBuffer(graphics.ARRAY_BUFFER,b);graphics.bufferData(graphics.ARRAY_BUFFER,data,graphics.STATIC_DRAW);
    if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU buffer upload failed');
   }
  }catch(error){for(const b of set.buffers)graphics.deleteBuffer(b);set.lease.release();throw error;}
  set.bytes=required;set.vertices=mesh.positions.length/3;bytes+=required;peakBytes=Math.max(peakBytes,bytes);return set;
 }
 let surface:WebGLProgram,sky:WebGLProgram;
 let attributes:number[]=[];
 try{surface=program(vertex,fragment);sky=program(skyVertex,skyFragment);}catch(error){dispose();throw error;}
 const uniform=(name:string)=>graphics.getUniformLocation(surface,name);
 const locations={eye:uniform('eye'),offset:uniform('offset'),angles:uniform('angles'),aspect:uniform('aspect'),time:uniform('time'),rotation:uniform('rotation')};
 attributes=['position','normal','color'].map(name=>graphics.getAttribLocation(surface,name));
 function paint(set:BufferSet,offset:Position={x:0,y:0,z:0},rotation=0){
  graphics.uniform1f(locations.rotation,rotation);
  graphics.uniform3f(locations.offset,offset.x,offset.y,offset.z);
  for(let i=0;i<3;i++){
   const b=set.buffers[i],attribute=attributes[i];if(!b||attribute===undefined||attribute<0)continue;
   graphics.bindBuffer(graphics.ARRAY_BUFFER,b);graphics.enableVertexAttribArray(attribute);graphics.vertexAttribPointer(attribute,3,graphics.FLOAT,false,0,0);
  }
  graphics.drawArrays(graphics.TRIANGLES,0,set.vertices);
 }
 let thirdPerson=true;
 function render(world:PhysicalWorld,id:ActorId,yaw:number,pitch:number,target:Position,localPose?:Pose,peerPose?:Pose){
  lens=undefined;
  if(disposed||lost)throw Error('Frontier GPU unavailable');
  const authoritative=world.entities[id].position;
  const p=localPose?.visual??authoritative;
  const center={x:Math.floor(authoritative.x/8)*8,y:authoritative.y,z:Math.floor(authoritative.z/8)*8};
  const min={x:center.x-105,y:center.y-11,z:center.z-105},max={x:center.x+105,y:center.y+15,z:center.z+105};
  graph.observe('region',[world.seed,world.generator,world.version,center.x,center.y,center.z,...terrainDependencies(world,min,max)]);
  graph.execute(['terrain'],node=>{
   if(node!=='terrain')return;
   const nextTerrain=upload(frontierTerrain(world,center,24));
   let nextDecor:BufferSet;
   try{
   const ground=(x:number,z:number)=>{
    const a=Math.round(x),b=Math.round(z);
    for(let y=center.y+14;y>=center.y-10;y--)if(voxel(world,{x:a,y,z:b})!==null)return y+1;
    return center.y-10;
   };
   nextDecor=upload(mergeTerrainMeshes(frontierApron(center,ground),createFrontierDecor(world.seed,center,ground)));
   }catch(error){release(nextTerrain);throw error;}
   release(terrain);release(decor);terrain=nextTerrain;decor=nextDecor;rebuilds++;
  });
  const viewYaw=yaw+(thirdPerson?.35:0);
  const pitchView=thirdPerson?Math.max(-.9,Math.min(1.1,pitch+.18)):pitch;
  // Third-person camera stays above local terrain; target remains canonical player.
  const distance=thirdPerson?7.5:0;
  const eye={x:p.x+.5+Math.cos(viewYaw)*distance,y:p.y+1.62+(thirdPerson?2.2:0),z:p.z+.5+Math.sin(viewYaw)*distance};
  const nextLens=camera(world,{x:eye.x-.5,y:eye.y-1.62,z:eye.z-.5},viewYaw,pitchView,canvas.width,canvas.height);
  graphics.viewport(0,0,canvas.width,canvas.height);graphics.clearColor(.53,.68,.69,1);graphics.clear(graphics.COLOR_BUFFER_BIT|graphics.DEPTH_BUFFER_BIT);
  graphics.disable(graphics.DEPTH_TEST);for(const attribute of attributes)if(attribute>=0)graphics.disableVertexAttribArray(attribute);graphics.useProgram(sky);graphics.drawArrays(graphics.TRIANGLES,0,3);
  graphics.enable(graphics.DEPTH_TEST);graphics.depthFunc(graphics.LEQUAL);graphics.useProgram(surface);
  graphics.uniform3f(locations.eye,eye.x,eye.y,eye.z);graphics.uniform2f(locations.angles,viewYaw,pitchView);graphics.uniform1f(locations.aspect,canvas.width/canvas.height);graphics.uniform1f(locations.time,world.clock);
  paint(terrain);paint(decor);
  // Entity figures derive exclusively from canonical identities and positions.
  for(const entity of Object.values(world.entities)){
   if(entity.id===id&&!thirdPerson)continue;
   if(Math.hypot(entity.position.x-p.x,entity.position.z-p.z)>28)continue;
   const pose=entity.id===id?localPose:peerPose;
   const q=entity.kind==='player'?(pose?.visual??entity.position):entity.position;
   if(entity.kind==='player'||entity.kind==='citizen')replaceFigure(characterMesh(entity.id==='p1',entity.kind==='player'?Math.asin(Math.max(-1,Math.min(1,pose?.swing??0))):world.clock*.2));
   else replaceFigure(buildingMesh(entity.id,0,0,0));
   paint(figure,{x:q.x+.5,y:q.y,z:q.z+.5},entity.kind==='player'||entity.kind==='citizen'?-Math.PI/2:0);
  }
  if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU frame submission failed');
  lens=nextLens;
  canvas.dataset['renderedRevision']=String(world.revision);canvas.dataset['gpuBytes']=String(bytes);canvas.dataset['target']=JSON.stringify(target);
 }
 function onLost(event:Event){event.preventDefault();lost=true;lens=undefined;}
 function dispose(){
  if(disposed)return;disposed=true;
  for(const attribute of attributes)if(attribute>=0)graphics.disableVertexAttribArray(attribute);
  graphics.useProgram(null);graphics.bindBuffer(graphics.ARRAY_BUFFER,null);
  release(terrain);release(decor);release(figure);
  for(const p of programs)graphics.deleteProgram(p);for(const s of shaders)graphics.deleteShader(s);
  programs.length=shaders.length=0;lens=undefined;backing.release();
  canvas.removeEventListener('webglcontextlost',onLost);canvas.width=0;canvas.height=0;
 }
 canvas.addEventListener('webglcontextlost',onLost);
 function resize(width:number,height:number){
  if(disposed||lost)throw Error('Frontier GPU unavailable');
  if(canvas.width===width&&canvas.height===height&&backing.bytes>0)return;
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>960||height>960)throw Error('GPU viewport budget exceeded');
  try{backing.resize(width*height*8,()=>{canvas.width=0;canvas.height=0;canvas.width=width;canvas.height=height;});}
  catch(error){canvas.width=0;canvas.height=0;backing.resize(0,()=>{});throw error;}
 }
 function replaceFigure(mesh:TerrainMesh){
  const required=mesh.positions.byteLength+mesh.normals.byteLength+mesh.colors.byteLength;
  if(figure.bytes===required){
   for(const [i,data] of [mesh.positions,mesh.normals,mesh.colors].entries()){
    const b=figure.buffers[i];if(!b)throw Error('Missing figure buffer');
    graphics.bindBuffer(graphics.ARRAY_BUFFER,b);graphics.bufferSubData(graphics.ARRAY_BUFFER,0,data);
   }
  }else{const next=upload(mesh);release(figure);figure=next;}
 }
 return {render,resize,dispose,pick:(x:number,y:number)=>lens?.cast(x,y),setThirdPerson(value:boolean){thirdPerson=value;},
  report(){return {bytes,peakBytes,rebuilds,disposed,lost,limit:MAX_GPU_BYTES,backend:'WebGL2'};}};
}
