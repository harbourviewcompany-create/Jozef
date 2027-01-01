import {createSurvivalProjection} from './survival-projection.js';
import {forestShadows,shadowCount,wildernessVertex} from './wilderness.js';
import {pitchMotion} from './pitch-motion.js';
import {settlementStage} from './settlement-stage.js';
import {pickTree,type TreePick} from './tree-picking.js';
import {pickRock,type RockMesh} from './rock-picking.js';
import {hasHatchet} from '../packages/world-kernel/woodland.js';
import {FrontierRegionPrefetch} from './frontier-region-prefetch.js';
import {predictedRegionCenter} from './frontier-region-job.js';
import type {Pose} from './motion.js';
import {frontierViewYaw} from './steering.js';
import {weather,writeRainClipVertices,MAX_RAIN_SEGMENTS} from './weather.js';
import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import {camera} from '../packages/presentation/camera.js';
import {OwnedRayPool} from './ray-pool.js';
import {terrainDependencies,supportsRootedVegetation} from '../packages/world-kernel/index.js';
import {FrontierGroundCache,FRONTIER_GROUND_BYTES} from './frontier-ground.js';
import type {PhysicalWorld,ActorId,Position} from '../packages/world-kernel/contracts.js';
import {RenderingDependencies} from '../packages/presentation/dependencies.js';
import {frontierApron,mergeTerrainMeshes,type TerrainMesh} from './frontier-terrain.js';
import {FrontierRegions} from './frontier-regions.js';
import {frontierSurfaceRay} from './frontier-surface-ray.js';
import {surfaceFooting} from './frontier-surface-footing.js';
import {adjacentVerticalGeneration,sameFrontierGeneration,frontierCapacityError,type FrontierGenerationKey} from './frontier-generation.js';
import {createFrontierDecor,pitchPiece,buildingMesh,characterMesh,adventureCharacterMesh,survivalMesh} from './frontier-assets.js';
import {FrontierCameraOcclusion,originalFrontierEye,type FrontierArm} from './frontier-camera.js';
import {FrontierOcclusion} from './frontier-occlusion.js';
import {FrontierCompact,type IndexSpan} from './frontier-compact.js';
import {opaqueBounds,separatesClearDepth,safeOpaquePrefix,type OpaqueBounds} from './frontier-depth.js';
import {indexFrontierMesh,indexFrontierDecor,interleaveFrontierMesh,flatTriangleMaterial,frontierFrustum,visibleFrontierRuns,type IndexedFrontierMesh,type MeshRange,type DrawRun,type FrontierFrustum} from './frontier-buffers.js';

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
uniform vec4 feet[4];
uniform float time;uniform float cut;out vec4 pixel;
void main(){
 if(vDepth<cut)discard;
 vec3 n=normalize(vNormal);vec3 sun=normalize(vec3(-.6,.8,.35));
 float phase=time*.002617994;float day=.72+.28*sin(phase);
 float diffuse=max(0.,dot(n,sun));float hemisphere=.60+.16*max(0.,n.y);
 float grain=.985+.015*sin(vWorld.x*.7+vWorld.z*.9+vWorld.y*.3);
 vec3 light=vec3(hemisphere)+vec3(1.,.83,.57)*diffuse*.70;
 vec3 lit=pow(vColor*light*grain*day,vec3(.78));
 float up=abs(normalize(cross(dFdx(vWorld),dFdy(vWorld))).y);
 bool meadow=up>.82&&lit.g>lit.r*1.04&&lit.g>lit.b*1.35;
 if(meadow){
  float broad=.5+.35*sin(vWorld.x*.31)*sin(vWorld.z*.27)+.15*sin((vWorld.x-vWorld.z)*.83);
  lit*=mix(vec3(.86,.99,.96),vec3(1.06,1.04,.90),clamp(broad,0.,1.));
  float near=1.-smoothstep(14.,26.,vDepth);
  vec2 tuft=floor(vWorld.xz*7.);float h=fract(sin(dot(tuft,vec2(12.9898,78.233)))*43758.5453);
  lit*=1.+(h-.5)*.07*near;
  if(h>.982&&near>0.&&length(fract(vWorld.xz*7.)-.5)<.27)
   lit=mix(lit,(fract(h*53.)>.5?vec3(1.,.87,.32):vec3(.97,.94,.98))*max(lit.g*1.5,.35),near);
 }
 // Richer colour, warm highlights, cool shadows.
 float luma=dot(lit,vec3(.299,.587,.114));
 lit=mix(vec3(luma),lit,1.07)*mix(vec3(.88,.95,1.14),vec3(1.07,1.02,.93),smoothstep(.12,.55,luma));
 lit=clamp((lit-.4)*1.04+.41,0.,1.);
 for(int i=0;i<4;i++)if(feet[i].w>0.&&abs(vWorld.y-feet[i].y)<.12)
  lit*=1.-.42*(1.-smoothstep(feet[i].w*.35,feet[i].w,length(vWorld.xz-feet[i].xz)));
 vec3 fog=vec3(.59,.70,.69);fog=vec3(.66,.74,.86);float haze=1.-exp(-max(0.,vDepth-18.)*.014);
 pixel=vec4(mix(lit,fog,haze),1.);
}`;
const alpineSky=`#version 300 es
precision highp float;in vec2 uv;out vec4 pixel;
void main(){
 float t=smoothstep(.35,1.,uv.y);
 vec3 sky=mix(vec3(1.,.80,.62),vec3(.55,.77,.93),smoothstep(0.,.45,t));
 sky=mix(sky,vec3(.22,.48,.76),smoothstep(.4,1.,t));
 vec2 p=(uv-vec2(.69,.685))*vec2(.58,1.);
 float d=dot(p,p);
 sky+=vec3(.54,.31,.10)/ (1.+d*94.);
 pixel=vec4(mix(sky,vec3(1.,.99,.81),1.-smoothstep(.00069,.0008,d)),1.);
}`;
const skyVertex=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;
const rainVertex=`#version 300 es
in vec2 position;uniform bool wash;void main(){
 vec2 p=wash?vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.:position;
 gl_Position=vec4(p,0.,1.);}`;
const rainFragment=`#version 300 es
precision highp float;uniform vec4 tint;out vec4 pixel;
void main(){pixel=tint;}`;
const skyFragment=`#version 300 es
precision highp float;in vec2 uv;out vec4 pixel;void main(){
 vec3 col=mix(vec3(.77,.81,.72),vec3(.23,.43,.53),smoothstep(0.,1.,uv.y));
 float sun=exp(-length((uv-vec2(.73,.74))*vec2(1.6,1.))*11.);
 col+=vec3(.35,.22,.08)*sun;pixel=vec4(col,1.);}`;
export type FrontierShaderMode='reference'|'fog'|'vertex-day'|'fog-day'|'flat-material';
export type FrontierOpaqueMode='reference'|'no-clear'|'stencil-sky'|'depth-prepass'|'bounded-depth-sky'|'extended-depth-sky';
function shadersFor(mode:FrontierShaderMode,prepass:boolean){
 let v=vertex,f=fragment;
 if(mode==='vertex-day'||mode==='fog-day'){
  v=v.replace('out vec3 vNormal;', 'uniform float time;flat out float vDay;out vec3 vNormal;')
     .replace('vNormal=turn*normal;', 'float phase=time*.002617994;vDay=.72+.28*sin(phase);vNormal=turn*normal;');
  f=f.replace('uniform float time;uniform float cut;out vec4 pixel;', 'flat in float vDay;uniform float cut;out vec4 pixel;')
     .replace('float phase=time*.002617994;float day=.72+.28*sin(phase);','float day=vDay;');
 }
 // This opt-in candidate moves only triangle-constant material lighting
 // to the vertex stage, with a flat varying and unchanged fragment grain,
 // day, fog and pow expressions. Upload must prove uniform face attributes.
 if(mode==='flat-material'){
  v=v.replace('out vec3 vNormal;','flat out vec3 vLitBase;').replace('out vec3 vColor;','')
     .replace('vNormal=turn*normal;vColor=color;','vec3 n=normalize(turn*normal);vec3 sun=normalize(vec3(-.6,.8,.35));float diffuse=max(0.,dot(n,sun));float hemisphere=.60+.16*max(0.,n.y);vec3 light=vec3(hemisphere)+vec3(1.,.83,.57)*diffuse*.70;vLitBase=color*light;');
  f=f.replace('in vec3 vNormal;','flat in vec3 vLitBase;').replace('in vec3 vColor;','')
     .replace('vec3 n=normalize(vNormal);vec3 sun=normalize(vec3(-.6,.8,.35));','')
     .replace('float diffuse=max(0.,dot(n,sun));float hemisphere=.60+.16*max(0.,n.y);','')
     .replace('vec3 light=vec3(hemisphere)+vec3(1.,.83,.57)*diffuse*.70;','')
     .replace('pow(vColor*light*grain*day,','pow(vLitBase*grain*day,');
 }
 // exp(0)==1, mix(lit,fog,0)==lit. Avoid the distant fog work on
 // near fragments; preserve the original expression for all distant fragments.
 if(mode==='fog'||mode==='fog-day')f=f.replace('vec3 fog=vec3(.59,.70,.69);','if(vDepth<=18.){pixel=vec4(lit,1.);return;}vec3 fog=vec3(.59,.70,.69);');
 if(prepass)f=f.replace('out vec4 pixel;', 'uniform bool depthOnly;out vec4 pixel;').replace('if(vDepth<cut)discard;','if(vDepth<cut)discard;if(depthOnly){pixel=vec4(0.);return;}');
 return {vertex:v,fragment:f};
}
export const MAX_GPU_BYTES=16*1024*1024;
type BufferSet={buffers:WebGLBuffer[];vertices:number;bytes:number;lease?:RenderingAllocation;vao?:WebGLVertexArrayObject;indexBytes?:number;vertexCapacity?:number;indexCapacity?:number;ranges?:MeshRange[];bounds?:OpaqueBounds;visibility?:{key:readonly number[];runs:DrawRun[]}};
type Figure={mesh:BufferSet;phase:number;kind:string};
const MAX_FIGURES=16;
const SELF_HIDE_DISTANCE=2.8;
const ORIGIN:Position={x:0,y:0,z:0};
export function createFrontierGPU(canvas:HTMLCanvasElement,owner=new RenderingResources(MAX_GPU_BYTES),options:{cull?:boolean;cacheSky?:boolean;shaderMode?:FrontierShaderMode;opaqueMode?:FrontierOpaqueMode;cameraObstruction?:boolean;omitProvedColorClear?:boolean;cacheDrawUniforms?:boolean;staticOcclusion?:boolean;refineStaticOcclusion?:boolean;compactStaticOcclusion?:boolean;cacheVerticalGenerations?:boolean;streamRegionalPacking?:boolean;prewarmRegions?:boolean;terrainGeometry?:'voxel'|'surface';earlyOpaqueDepth?:boolean}={}){
 canvas.width=0;canvas.height=0;
 const requestedOpaque=options.cacheSky?'reference':options.opaqueMode??'reference';
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power',stencil:requestedOpaque==='stencil-sky'});
 if(!gl)return;
 const graphics=gl;
 const stencilBits=graphics.getParameter(graphics.STENCIL_BITS) as number,depthBits=graphics.getParameter(graphics.DEPTH_BITS) as number;
 const shaderMode=options.shaderMode??'reference',opaqueMode=requestedOpaque==='stencil-sky'&&stencilBits===0?'reference':requestedOpaque;
 const prepass=opaqueMode==='depth-prepass',stencilSky=opaqueMode==='stencil-sky',extendedSky=opaqueMode==='extended-depth-sky',boundedSky=opaqueMode==='bounded-depth-sky'||extendedSky;
 const backing=owner.reserve(0,'GPU color/depth backing'),rays=new OwnedRayPool(owner);
 const staticOcclusion=options.staticOcclusion&&boundedSky?new FrontierOcclusion(graphics,owner,options.refineStaticOcclusion===true):undefined;
 const compact=staticOcclusion&&options.compactStaticOcclusion?new FrontierCompact(graphics,owner):undefined;
 let disposed=false,lost=false,bytes=0,peakBytes=0,rebuilds=0;
 const programs:WebGLProgram[]=[],shaders:WebGLShader[]=[];
 const empty=():BufferSet=>({buffers:[],vertices:0,bytes:0});
 let terrain=empty(),decor=empty();
 let skyBacking:{framebuffer:WebGLFramebuffer;color:WebGLRenderbuffer;lease:RenderingAllocation;width:number;height:number}|undefined;
 let skyRebuilds=0,skyReuses=0;
 function releaseSky(){
  if(!skyBacking)return;
  graphics.deleteFramebuffer(skyBacking.framebuffer);graphics.deleteRenderbuffer(skyBacking.color);skyBacking.lease.release();skyBacking=undefined;
 }
 const survivalProjection=createSurvivalProjection();
 const figures=new Map<string,Figure>();
 let figureUploads=0,drawCalls=0,submitted=0,available=0,staticUploads=0,staticReuses=0;
 const groundCache=new FrontierGroundCache(owner);
 const terrainGeometry=options.terrainGeometry??'voxel',surfaceTerrain=terrainGeometry==='surface';
 // Surface mode is opt-in; the ordinary gameplay renderer stays voxel-based.
 // The inactive vertical GPU generation has no matching CPU picking cache.
 const regions=new FrontierRegions(owner,options.prewarmRegions&&options.streamRegionalPacking?new FrontierRegionPrefetch(owner,undefined,undefined,terrainGeometry):undefined,()=>groundCache.trim(),terrainGeometry);
 let priorTravel:Position|undefined,travelX=0,travelZ=0;
 const newCameraOcclusion=()=>options.cameraObstruction===false?undefined:new FrontierCameraOcclusion(owner);
 let cameraOcclusion=newCameraOcclusion();
 type Generation={proof:FrontierGenerationKey;terrain:BufferSet;decor:BufferSet;camera:FrontierCameraOcclusion|undefined};
 let activeProof:FrontierGenerationKey|undefined,cold:Generation|undefined;
 let generationHits=0,generationStores=0,generationEvictions=0,generationRejected=0;
 function releaseCold(){if(!cold)return;const retired=cold;cold=undefined;release(retired.terrain);release(retired.decor);retired.camera?.dispose();generationEvictions++;}
 function makeRoom(required:number){if(required>owner.limit-owner.report().bytes){regions.trimPrefetch();groundCache.trim();}if(compact&&(required>owner.limit-owner.report().bytes||bytes+compact.report().bytes+required>MAX_GPU_BYTES))compact.clear();if(cold&&required>owner.limit-owner.report().bytes)releaseCold();}
 function generationBytes(g:Generation){return g.terrain.bytes+g.decor.bytes+(g.camera?.report().bytes??0);}
 type Dependency='near-region'|'wide-region'|'woodland'|'terrain'|'decor'|'viewport'|'clock'|'weather-source'|'background'|'lighting'|'weather';
 const graph=new RenderingDependencies<Dependency>({'near-region':[],'wide-region':[],woodland:[],terrain:['near-region'],decor:['wide-region','woodland'],viewport:[],clock:[],'weather-source':[],background:['viewport'],lighting:['clock'],weather:['weather-source']});
 const environmentTargets=['lighting','weather'] as const;
 let terrainRebuilds=0,decorRebuilds=0,lastWoodland:PhysicalWorld['woodland'],lastQuarry:PhysicalWorld['quarried'];
 let rockMeshes:RockMesh[]=[],treePicks:TreePick[]=[];
 type Lens=Pick<ReturnType<typeof camera>,'project'>&{cast:(x:number,y:number)=>{position:Position;adjacent:Position;depth:number;rock?:string;tree?:string}|undefined};
 let lens:(()=>Lens|undefined)|undefined;
 let lastRegion:{directory:object;proof:FrontierGenerationKey}|undefined;
 let lastTarget:Position|undefined;
 let viewPlan:{eye:Position;yaw:number;pitch:number;aspect:number;key:readonly number[];frustum:FrontierFrustum}|undefined;
 let lightTick:number|undefined,viewRebuilds=0,lightingUpdates=0,backgroundUpdates=0,weatherUpdates=0,weatherUploads=0,weatherDraws=0;
 let environmentSize:{width:number;height:number}|undefined,weatherKey:{seed:number;tick:number;reduced:boolean}|undefined;
 let rain=0,rainCount=0;
 let rainProgram:WebGLProgram|undefined,rainWash:WebGLUniformLocation|null=null,rainTint:WebGLUniformLocation|null=null;
 let rainStorage:{lease:RenderingAllocation;vertices:Float32Array;vao:WebGLVertexArrayObject;buffer:WebGLBuffer}|undefined;
 function releaseRain(){if(!rainStorage)return;graphics.deleteVertexArray(rainStorage.vao);graphics.deleteBuffer(rainStorage.buffer);rainStorage.lease.release();rainStorage=undefined;}
 function prepareRain(seed:number,tick:number,reduced:boolean){
  const next=weather(seed,tick);rain=next.rain;rainCount=0;
  if(rain<=0)return;
  if(!rainProgram){
   const pStart=programs.length,sStart=shaders.length;
   try{const p=program(rainVertex,rainFragment);rainWash=graphics.getUniformLocation(p,'wash');rainTint=graphics.getUniformLocation(p,'tint');rainProgram=p;}
   catch(error){for(const p of programs.splice(pStart))graphics.deleteProgram(p);for(const shader of shaders.splice(sStart))graphics.deleteShader(shader);throw error;}
  }
  if(reduced)return;
  if(!rainStorage){
   // One bounded CPU upload buffer and GPU vertex buffer; no raw segment staging.
   makeRoom(MAX_RAIN_SEGMENTS*4*(4+4));
   const lease=owner.reserve(MAX_RAIN_SEGMENTS*4*(4+4),'GPU weather segment pool');
   let vao:WebGLVertexArrayObject|null=null,buffer:WebGLBuffer|null=null;
   try{
    vao=graphics.createVertexArray();buffer=graphics.createBuffer();if(!vao||!buffer)throw Error('GPU weather allocation failed');
    const vertices=new Float32Array(MAX_RAIN_SEGMENTS*4);
    graphics.bindVertexArray(vao);graphics.bindBuffer(graphics.ARRAY_BUFFER,buffer);graphics.bufferData(graphics.ARRAY_BUFFER,vertices.byteLength,graphics.DYNAMIC_DRAW);
    const attribute=graphics.getAttribLocation(rainProgram,'position');if(attribute<0)throw Error('GPU weather position missing');
    graphics.enableVertexAttribArray(attribute);graphics.vertexAttribPointer(attribute,2,graphics.FLOAT,false,0,0);
    if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU weather buffer creation failed');
    rainStorage={lease,vertices,vao,buffer};
   }catch(error){if(vao)graphics.deleteVertexArray(vao);if(buffer)graphics.deleteBuffer(buffer);lease.release();throw error;}
   finally{graphics.bindVertexArray(null);graphics.bindBuffer(graphics.ARRAY_BUFFER,null);}
  }
  const {vertices,buffer}=rainStorage,count=writeRainClipVertices(seed,tick,rain,next.wind,vertices);
  try{graphics.bindBuffer(graphics.ARRAY_BUFFER,buffer);graphics.bufferSubData(graphics.ARRAY_BUFFER,0,vertices,0,count*4);
   if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU weather update failed');rainCount=count;weatherUploads++;
  }catch(error){releaseRain();throw error;}finally{graphics.bindBuffer(graphics.ARRAY_BUFFER,null);}
 }
 function paintRain(){
  if(rain<=0||!rainProgram)return;
  graphics.disable(graphics.DEPTH_TEST);graphics.depthMask(false);graphics.enable(graphics.BLEND);
  graphics.blendFuncSeparate(graphics.SRC_ALPHA,graphics.ONE_MINUS_SRC_ALPHA,graphics.ZERO,graphics.ONE);graphics.useProgram(rainProgram);
  try{
   graphics.bindVertexArray(null);graphics.uniform1i(rainWash,1);graphics.uniform4f(rainTint,78/255,99/255,111/255,rain*.12);graphics.drawArrays(graphics.TRIANGLES,0,3);weatherDraws++;
   if(rainCount&&rainStorage){graphics.bindVertexArray(rainStorage.vao);graphics.uniform1i(rainWash,0);graphics.uniform4f(rainTint,205/255,230/255,237/255,rain*.35);graphics.drawArrays(graphics.LINES,0,rainCount*2);weatherDraws++;}
  }finally{graphics.disable(graphics.BLEND);graphics.depthMask(true);graphics.bindVertexArray(null);}
 }
 function compile(type:number,source:string){
  const shader=graphics.createShader(type);if(!shader)throw Error('GPU shader allocation failed');
  shaders.push(shader);graphics.shaderSource(shader,source);graphics.compileShader(shader);
  if(!graphics.getShaderParameter(shader,graphics.COMPILE_STATUS))throw Error('GPU shader compilation failed: '+graphics.getShaderInfoLog(shader));return shader;
 }
 function program(v:string,f:string,bindings?:readonly number[]){
  const p=graphics.createProgram();if(!p)throw Error('GPU program allocation failed');programs.push(p);
  graphics.attachShader(p,compile(graphics.VERTEX_SHADER,v));graphics.attachShader(p,compile(graphics.FRAGMENT_SHADER,f));
  if(bindings)for(const [i,name] of ['position','normal','color'].entries())graphics.bindAttribLocation(p,bindings[i]!,name);
  graphics.linkProgram(p);
  if(!graphics.getProgramParameter(p,graphics.LINK_STATUS))throw Error('GPU program linking failed');return p;
 }
 function release(set:BufferSet){
  if(set.vao)graphics.deleteVertexArray(set.vao);
  for(const b of set.buffers)graphics.deleteBuffer(b);
  bytes-=set.bytes;set.lease?.release();delete set.lease;delete set.vao;delete set.visibility;delete set.ranges;delete set.indexBytes;delete set.vertexCapacity;delete set.indexCapacity;delete set.bounds;
  set.buffers=[];set.bytes=0;set.vertices=0;
 }
 function clearFigures(){for(const {mesh} of figures.values())release(mesh);figures.clear();}
 // Static mesh buffers carry modest, explicitly charged spare capacity, so
 // small terrain revisions can replace their contents without new GL objects.
 // A failed in-place write retires the damaged buffer; no stale frame is picked.
 function upload(mesh:TerrainMesh|undefined,indexed=false,previous?:BufferSet,proof=false,prepared?:IndexedFrontierMesh){
  if(shaderMode==='flat-material'&&(!mesh||!flatTriangleMaterial(mesh)))throw Error('Flat-material shader requires constant triangle attributes');
  const packed=prepared??(indexed&&mesh?indexFrontierMesh(mesh):undefined);
  if(!packed&&!mesh)throw Error('GPU upload missing mesh');
  const data=packed?.vertices??interleaveFrontierMesh(mesh!);
  const indexSize=packed?.indices.byteLength??0,required=data.byteLength+indexSize;
  const bounds=proof?opaqueBounds(data,9):undefined;
  if(packed&&previous?.vao&&previous.indexBytes===packed.indices.BYTES_PER_ELEMENT&&data.byteLength<=(previous.vertexCapacity??0)&&indexSize<=(previous.indexCapacity??0)){
   try{
    const [vertexBuffer,indexBuffer]=previous.buffers;if(!vertexBuffer||!indexBuffer)throw Error('Missing static GPU buffer');
    graphics.bindVertexArray(previous.vao);graphics.bindBuffer(graphics.ARRAY_BUFFER,vertexBuffer);
    graphics.bufferSubData(graphics.ARRAY_BUFFER,0,data);
    graphics.bindBuffer(graphics.ELEMENT_ARRAY_BUFFER,indexBuffer);graphics.bufferSubData(graphics.ELEMENT_ARRAY_BUFFER,0,packed.indices);
    if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU static update failed');
    previous.vertices=packed.indices.length;previous.ranges=packed.ranges;delete previous.visibility;if(bounds)previous.bounds=bounds;else delete previous.bounds;staticReuses++;return previous;
   }catch(error){release(previous);throw error;}
   finally{graphics.bindVertexArray(null);graphics.bindBuffer(graphics.ARRAY_BUFFER,null);}
  }
  const round=(n:number)=>Math.ceil(n/16384)*16384;
  const spare=packed?round(data.byteLength)+round(indexSize):required;
  const capacity=spare<=owner.limit-owner.report().bytes&&spare<=MAX_GPU_BYTES-bytes;
  const vertexCapacity=capacity&&packed?round(data.byteLength):data.byteLength,indexCapacity=capacity&&packed?round(indexSize):indexSize;
  const reserved=vertexCapacity+indexCapacity;
  makeRoom(reserved);
  if(cold&&bytes+reserved>MAX_GPU_BYTES)releaseCold();
  if(reserved>owner.limit-owner.report().bytes){releaseSky();rays.drop();}
  if(bytes+reserved>MAX_GPU_BYTES)throw Error('GPU aggregate buffer budget exceeded');
  const set=empty();set.lease=owner.reserve(reserved,'GPU vertex/index buffers');
  try{
   const vao=graphics.createVertexArray();if(!vao)throw Error('GPU vertex array allocation failed');
   set.vao=vao;graphics.bindVertexArray(vao);
   const vertexBuffer=graphics.createBuffer();if(!vertexBuffer)throw Error('GPU buffer allocation failed');
   set.buffers.push(vertexBuffer);graphics.bindBuffer(graphics.ARRAY_BUFFER,vertexBuffer);
   if(vertexCapacity===data.byteLength)graphics.bufferData(graphics.ARRAY_BUFFER,data,indexed?graphics.STATIC_DRAW:graphics.DYNAMIC_DRAW);
   else{graphics.bufferData(graphics.ARRAY_BUFFER,vertexCapacity,graphics.STATIC_DRAW);graphics.bufferSubData(graphics.ARRAY_BUFFER,0,data);}
   for(let i=0;i<attributes.length;i++){
    const attribute=attributes[i];if(attribute===undefined||attribute<0)continue;
    graphics.enableVertexAttribArray(attribute);graphics.vertexAttribPointer(attribute,3,graphics.FLOAT,false,36,i*12);
   }
   if(packed){
    const buffer=graphics.createBuffer();if(!buffer)throw Error('GPU index allocation failed');set.buffers.push(buffer);
    graphics.bindBuffer(graphics.ELEMENT_ARRAY_BUFFER,buffer);
    if(indexCapacity===indexSize)graphics.bufferData(graphics.ELEMENT_ARRAY_BUFFER,packed.indices,graphics.STATIC_DRAW);
    else{graphics.bufferData(graphics.ELEMENT_ARRAY_BUFFER,indexCapacity,graphics.STATIC_DRAW);graphics.bufferSubData(graphics.ELEMENT_ARRAY_BUFFER,0,packed.indices);}
    set.indexBytes=packed.indices.BYTES_PER_ELEMENT;set.ranges=packed.ranges;
    set.vertexCapacity=vertexCapacity;set.indexCapacity=indexCapacity;
   }
   if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU buffer upload failed');
  }catch(error){if(set.vao)graphics.deleteVertexArray(set.vao);for(const b of set.buffers)graphics.deleteBuffer(b);set.lease.release();throw error;}
  finally{graphics.bindVertexArray(null);graphics.bindBuffer(graphics.ARRAY_BUFFER,null);}
  set.bytes=reserved;set.vertices=packed?.indices.length??data.length/9;if(bounds)set.bounds=bounds;bytes+=reserved;peakBytes=Math.max(peakBytes,bytes);if(packed)staticUploads++;return set;
 }
 type Draw={set:BufferSet;offset:Position;rotation:number;frustum?:FrontierFrustum;key?:readonly number[]};
 const pendingDraws:Draw[]=[];
 let depthDrawCalls=0,boundedSkyFrames=0,boundedSkyFallbacks=0,extendedFrames=0,extendedPrefixIndices=0,deferOpaque=false;
 let drawUniformState:{cut:number;rotation:number;x:number;y:number;z:number}|undefined;
 let drawUniformWrites=0,provedColorClearOmissions=0;
 let prefixPlan:{ranges:MeshRange[];key:readonly number[];end:number}|undefined;
 let surface:WebGLProgram,sky:WebGLProgram,earlySurface:WebGLProgram|undefined;
 let earlyOpaqueFrames=0,cutOpaqueFrames=0,earlyOpaqueSwitches=0;
 let attributes:number[]=[];
 try{const source=shadersFor(shaderMode,prepass);if(surfaceTerrain&&shaderMode==='reference'){
   source.vertex=source.vertex.replace('void main(){',wildernessVertex+'\nvoid main(){')
    .replace('vec3 d=world-eye;',`if(walker.w>0. && abs(color.b-.03125)<.00001)
      world.x+=walker.z*.075*sin(time*.19+world.x*.7+world.z*.45);
     vec3 d=world-eye;`)
    .replace('vColor=color;',`vColor=color;
     if(walker.w>0. && normal.y>.55 && color.g>color.r && color.g>color.b && color.b>.08)
      vColor=meadow(world,color);`);
   source.fragment=source.fragment.replace('vec3(-.6,.8,.35)','vec3(-.58*cos(time*.002618),.86,-.58*sin(time*.002618))');
  }
  surface=program(source.vertex,source.fragment);sky=program(skyVertex,surfaceTerrain?alpineSky:skyFragment);
  attributes=['position','normal','color'].map(name=>graphics.getAttribLocation(surface,name));
  // In an ordinary opaque voxel frame, homogeneous near clipping already
  // requires positive eye depth (z >= -w => depth >= .2000834/2.000834).
  // A zero cut cannot discard any rasterized fragment. Removing that branch
  // entirely permits early hardware depth rejection of overdraw. The exact
  // original cut shader remains authoritative for obstructed camera frames.
  if(options.earlyOpaqueDepth&&!surfaceTerrain&&!prepass){
   const pStart=programs.length,sStart=shaders.length;
   try{
    const candidate=program(source.vertex,source.fragment.replace('if(vDepth<cut)discard;',''),attributes);
    if(['position','normal','color'].some((name,i)=>graphics.getAttribLocation(candidate,name)!==attributes[i]))throw Error('Opaque shader vertex layout mismatch');
    earlySurface=candidate;
   }catch{
    // Optional driver specialization must never disable the original GPU path.
    for(const p of programs.splice(pStart))graphics.deleteProgram(p);
    for(const shader of shaders.splice(sStart))graphics.deleteShader(shader);
    graphics.getError();
   }
  }
 }catch(error){dispose();throw error;}
 const cutSurface=surface;
 const uniform=(p:WebGLProgram,name:string)=>graphics.getUniformLocation(p,name);
 const canopy=uniform(surface,'canopy[0]'),walker=uniform(surface,'walker'),shadows=new Float32Array(shadowCount*4);
 function surfaceLocations(p:WebGLProgram){return {eye:uniform(p,'eye'),offset:uniform(p,'offset'),angles:uniform(p,'angles'),aspect:uniform(p,'aspect'),time:uniform(p,'time'),rotation:uniform(p,'rotation'),cut:uniform(p,'cut'),depthOnly:prepass?uniform(p,'depthOnly'):null};}
 const cutLocations=surfaceLocations(cutSurface),earlyLocations=earlySurface?surfaceLocations(earlySurface):undefined;
 let locations=cutLocations;
 function selectSurface(cut:number){
  const next=cut===0&&earlySurface?earlySurface:cutSurface;
  if(next!==surface){
   surface=next;locations=next===earlySurface?earlyLocations!:cutLocations;earlyOpaqueSwitches++;
   // Uniforms are owned by the linked program, not the shared vertex layout.
   // Re-submit the exact current camera, lighting and per-draw state even
   // when the camera/clock did not otherwise change during the transition.
   drawUniformState=undefined;viewPlan=undefined;lightTick=undefined;graph.invalidate('lighting');
  }
  if(earlySurface){if(next===earlySurface)earlyOpaqueFrames++;else cutOpaqueFrames++;}
 }
 function paint(set:BufferSet,offset:Position=ORIGIN,rotation=0,frustum?:FrontierFrustum,key?:readonly number[],first=0,end=set.vertices){
  if(!set.vao||!set.vertices||end<=first)return;
  const cut=set===decor?decorCut:0,state=options.cacheDrawUniforms?drawUniformState:undefined;
  if(locations.cut!==null&&(!state||!Object.is(state.cut,cut))){graphics.uniform1f(locations.cut,cut);drawUniformWrites++;}
  if(!state||!Object.is(state.rotation,rotation)){graphics.uniform1f(locations.rotation,rotation);drawUniformWrites++;}
  if(!state||!Object.is(state.x,offset.x)||!Object.is(state.y,offset.y)||!Object.is(state.z,offset.z)){graphics.uniform3f(locations.offset,offset.x,offset.y,offset.z);drawUniformWrites++;}
  if(options.cacheDrawUniforms)drawUniformState={cut,rotation,x:offset.x,y:offset.y,z:offset.z};
  graphics.bindVertexArray(set.vao);available+=end-first;
  if(set.indexBytes){
   let runs:DrawRun[];
   if(options.cull!==false&&frustum&&key&&set.ranges){
    if(!set.visibility||!key.every((v,i)=>Object.is(v,set.visibility?.key[i])))set.visibility={key:[...key],runs:visibleFrontierRuns(set.ranges,frustum)};
    runs=set.visibility.runs;
   }else runs=[{first:0,count:set.vertices}];
   // Compact only after every affected range is settled. The original
   // ordered query path remains active during discovery and all motion.
   if(compact&&staticOcclusion?.canCompact&&(set===terrain||set===decor)){
    const source=set.buffers[1],name=(set===terrain?'terrain':'decor')+':'+first+':'+end;
    if(source){
     let entry=compact.lookup(name);
     if(!entry&&bytes+(compact.report().bytes)+192*1024<=MAX_GPU_BYTES){
      const spans:IndexSpan[]=[];let omitted=0,settled=true;
      for(const run of runs){
       const start=Math.max(first,run.first),count=Math.min(end,run.first+run.count)-start;
       if(count<=0)continue;
       const r=staticOcclusion.settled((set===terrain?'terrain':'decor')+':'+start+':'+count,start,count);
       if(!r){settled=false;break;}
       omitted+=r.omitted;for(const span of r.spans){const prior=spans.at(-1);if(prior&&prior.first+prior.count===span.first)prior.count+=span.count;else spans.push({...span});}
      }
      if(settled)entry=compact.build(name,source,set.indexBytes,spans,omitted);
     }else if(entry)compact.hit();
     if(entry){
      peakBytes=Math.max(peakBytes,bytes+compact.report().bytes);
      graphics.bindBuffer(graphics.ELEMENT_ARRAY_BUFFER,entry.buffer);
      try{graphics.drawElements(graphics.TRIANGLES,entry.count,set.indexBytes===2?graphics.UNSIGNED_SHORT:graphics.UNSIGNED_INT,0);drawCalls++;submitted+=entry.count;staticOcclusion.account(entry.omitted);}
      finally{graphics.bindBuffer(graphics.ELEMENT_ARRAY_BUFFER,source);}
      return;
     }
    }
   }
   for(const run of runs){
    const start=Math.max(first,run.first),count=Math.min(end,run.first+run.count)-start;
    if(count<=0)continue;
    const draw=(offset:number,length:number)=>{graphics.drawElements(graphics.TRIANGLES,length,set.indexBytes===2?graphics.UNSIGNED_SHORT:graphics.UNSIGNED_INT,offset*set.indexBytes!);drawCalls++;submitted+=length;};
    if(staticOcclusion&&(set===terrain||set===decor))staticOcclusion.paint((set===terrain?'terrain':'decor')+':'+start+':'+count,start,count,draw);
    else draw(start,count);
   }
  }else{graphics.drawArrays(graphics.TRIANGLES,first,end-first);drawCalls++;submitted+=end-first;}
 }
 function queue(set:BufferSet,offset:Position=ORIGIN,rotation=0,frustum?:FrontierFrustum,key?:readonly number[]){
  if(deferOpaque){const item:Draw={set,offset,rotation};if(frustum)item.frustum=frustum;if(key)item.key=key;pendingDraws.push(item);}
  else paint(set,offset,rotation,frustum,key);
 }
 function beginOpaque(){
  if(boundedSky)return;
  if(!stencilSky){paintSky();return;}
  graphics.bindVertexArray(null);
  graphics.stencilMask(0xff);graphics.clearStencil(0);graphics.clearColor(.53,.68,.69,1);
  graphics.clear(graphics.COLOR_BUFFER_BIT|graphics.DEPTH_BUFFER_BIT|graphics.STENCIL_BUFFER_BIT);
  graphics.enable(graphics.STENCIL_TEST);graphics.stencilFunc(graphics.ALWAYS,1,0xff);graphics.stencilOp(graphics.KEEP,graphics.KEEP,graphics.REPLACE);
 }
 // The near terrain is an ordered prefix of the original opaque stream.
 // Draw that prefix first, then sky only at depth=1; all later geometry
 // (including distant mountain vertices that can reach the far plane)
 // retains the original order and depth behavior. This needs neither a new
 // attachment nor a repeated geometry pass.
 function paintSpatialPrefix(frustum:FrontierFrustum,key:readonly number[]){
  const v=viewPlan;
  const safe=!!v&&!!terrain.vao&&terrain.vertices>0&&separatesClearDepth(terrain.bounds,v.eye,ORIGIN,0,depthBits,v.yaw,v.pitch);
  if(!safe){
   staticOcclusion?.invalidate();compact?.clear();prefixPlan=undefined;paintSky();graphics.enable(graphics.DEPTH_TEST);graphics.useProgram(surface);graphics.depthFunc(graphics.LEQUAL);
   paint(terrain,ORIGIN,0,frustum,key);boundedSkyFallbacks++;return 0;
  }
  staticOcclusion?.begin([v!.key,terrain.ranges,decor.ranges,rebuilds,canvas.width,canvas.height,decorCut,thirdPerson]);
  if(staticOcclusion)compact?.begin(staticOcclusion.epoch);
  // Safe prefix writes alpha=1 to every non-clear depth sample; the full
  // sky triangle then writes every remaining sample at depth=1. A color clear
  // has no observable contribution in this proved path. Fallback stays intact.
  graphics.clearDepth(1);
  if(options.omitProvedColorClear){graphics.clear(graphics.DEPTH_BUFFER_BIT);provedColorClearOmissions++;}
  else{graphics.clearColor(.53,.68,.69,1);graphics.clear(graphics.COLOR_BUFFER_BIT|graphics.DEPTH_BUFFER_BIT);}
  paint(terrain,ORIGIN,0,frustum,key);
  let prefix=0;
  if(extendedSky&&v&&decor.ranges&&decor.indexBytes){
   if(!prefixPlan||prefixPlan.ranges!==decor.ranges||prefixPlan.key!==key)prefixPlan={ranges:decor.ranges,key,end:safeOpaquePrefix(decor.ranges,v.eye,depthBits,v.yaw,v.pitch)};
   prefix=prefixPlan.end;
   if(prefix>0){paint(decor,ORIGIN,0,frustum,key,0,prefix);extendedFrames++;extendedPrefixIndices+=prefix;}
  }
  try{
   graphics.depthRange(1,1);graphics.depthFunc(graphics.EQUAL);graphics.depthMask(false);
   graphics.useProgram(sky);graphics.bindVertexArray(null);graphics.drawArrays(graphics.TRIANGLES,0,3);boundedSkyFrames++;
  }finally{
   graphics.depthRange(0,1);graphics.depthFunc(graphics.LEQUAL);graphics.depthMask(true);graphics.useProgram(surface);
  }
  return prefix;
 }
 function endOpaque(){
  if(prepass&&deferOpaque){
   try{
    graphics.colorMask(false,false,false,false);graphics.depthMask(true);graphics.depthFunc(graphics.LEQUAL);graphics.uniform1i(locations.depthOnly,1);
    for(const d of pendingDraws)paint(d.set,d.offset,d.rotation,d.frustum,d.key);
    depthDrawCalls=drawCalls;drawCalls=submitted=available=0;
    graphics.colorMask(true,true,true,true);graphics.depthMask(false);graphics.depthFunc(graphics.EQUAL);graphics.uniform1i(locations.depthOnly,0);
    for(const d of pendingDraws)paint(d.set,d.offset,d.rotation,d.frustum,d.key);
   }finally{graphics.colorMask(true,true,true,true);graphics.depthMask(true);graphics.depthFunc(graphics.LEQUAL);graphics.uniform1i(locations.depthOnly,0);pendingDraws.length=0;}
  }
  if(stencilSky){
   // Only uncovered pixels receive the original sky shader. Mark successful
   // opaque depth fragments with stencil, not a rounded depth sentinel.
   try{graphics.stencilMask(0);graphics.stencilFunc(graphics.EQUAL,0,0xff);graphics.stencilOp(graphics.KEEP,graphics.KEEP,graphics.KEEP);
    graphics.disable(graphics.DEPTH_TEST);graphics.useProgram(sky);graphics.bindVertexArray(null);graphics.drawArrays(graphics.TRIANGLES,0,3);
   }finally{graphics.disable(graphics.STENCIL_TEST);graphics.stencilMask(0xff);}
  }
 }
 // Diagnostic-only candidate, deliberately not enabled by default.
 // The original sky shader depends only on viewport UVs, never on camera or
 // world time. Cache its exact RGBA8 output in one owner-accounted renderbuffer.
 // The default framebuffer is still presented on every required gameplay draw.
 function paintSky(){
  const width=canvas.width,height=canvas.height;
  graphics.disable(graphics.DEPTH_TEST);graphics.bindVertexArray(null);
  if(options.cacheSky===true&&width>0&&height>0){
   if(skyBacking&&(skyBacking.width!==width||skyBacking.height!==height))releaseSky();
   if(!skyBacking&&width*height*4<=owner.limit-owner.report().bytes){
    makeRoom(width*height*4);
    const lease=owner.reserve(width*height*4,'GPU sky color pool');let framebuffer:WebGLFramebuffer|null=null,color:WebGLRenderbuffer|null=null;
    try{
     framebuffer=graphics.createFramebuffer();color=graphics.createRenderbuffer();
     if(!framebuffer||!color)throw Error('Sky backing unavailable');
     graphics.bindRenderbuffer(graphics.RENDERBUFFER,color);graphics.renderbufferStorage(graphics.RENDERBUFFER,graphics.RGBA8,width,height);
     graphics.bindFramebuffer(graphics.FRAMEBUFFER,framebuffer);
     graphics.framebufferRenderbuffer(graphics.FRAMEBUFFER,graphics.COLOR_ATTACHMENT0,graphics.RENDERBUFFER,color);
     if(graphics.checkFramebufferStatus(graphics.FRAMEBUFFER)!==graphics.FRAMEBUFFER_COMPLETE)throw Error('Sky backing incomplete');
     graphics.useProgram(sky);graphics.drawArrays(graphics.TRIANGLES,0,3);
     if(graphics.getError()!==graphics.NO_ERROR)throw Error('Sky backing draw failed');
     skyBacking={framebuffer,color,lease,width,height};skyRebuilds++;
    }catch{
     if(framebuffer)graphics.deleteFramebuffer(framebuffer);if(color)graphics.deleteRenderbuffer(color);lease.release();
     // An optional backing failure reverts to the exact original shader path.
     graphics.getError();
    }finally{graphics.bindFramebuffer(graphics.FRAMEBUFFER,null);graphics.bindRenderbuffer(graphics.RENDERBUFFER,null);}
   }
   if(skyBacking){
    graphics.bindFramebuffer(graphics.READ_FRAMEBUFFER,skyBacking.framebuffer);
    graphics.bindFramebuffer(graphics.DRAW_FRAMEBUFFER,null);
    graphics.blitFramebuffer(0,0,width,height,0,0,width,height,graphics.COLOR_BUFFER_BIT,graphics.NEAREST);
    graphics.bindFramebuffer(graphics.READ_FRAMEBUFFER,null);
    if(graphics.getError()===graphics.NO_ERROR){graphics.clear(graphics.DEPTH_BUFFER_BIT);skyReuses++;return;}
    releaseSky();
   }
  }
  // The opaque sky triangle covers the entire viewport with alpha 1 before
  // geometry. A color clear would only write pixels immediately overwritten.
  // Preserve the original path for controlled exact-image comparisons.
  if(opaqueMode==='no-clear')graphics.clear(graphics.DEPTH_BUFFER_BIT);
  else{graphics.clearColor(.53,.68,.69,1);graphics.clear(graphics.COLOR_BUFFER_BIT|graphics.DEPTH_BUFFER_BIT);}
  graphics.useProgram(sky);graphics.drawArrays(graphics.TRIANGLES,0,3);
 }
 let thirdPerson=true,selfHidden=false,decorCut=0,surfaceFootingAdjustments=0;
 let armStyle:FrontierArm='standard',adventureFigures=false;
 function render(world:PhysicalWorld,id:ActorId,yaw:number,pitch:number,target:Position,localPose?:Pose,peerPose?:Pose,reduced=false,chop=0){
  surfaceFootingAdjustments=0;let adjustedFeet=0;
  lens=undefined;rays.invalidate();drawCalls=submitted=available=depthDrawCalls=0;pendingDraws.length=0;
  if(disposed||lost)throw Error('Frontier GPU unavailable');
  const authoritative=world.entities[id].position;
  const p=localPose?.visual??authoritative;
  const center={x:Math.floor(authoritative.x/8)*8,y:authoritative.y,z:Math.floor(authoritative.z/8)*8};
  const min={x:center.x-105,y:center.y-11,z:center.z-105},max={x:center.x+105,y:center.y+15,z:center.z+105};
  const directory=world.version===2?world.chunks:world.edits;
  const regionKey=[world.seed,world.generator??0,world.version,center.x,center.y,center.z];
  // Immutable terrain directory identity survives ordinary simulation ticks.
  // Regional token evaluation is needed only on a world or center change.
  if(!lastRegion||lastRegion.directory!==directory||!regionKey.every((v,i)=>Object.is(v,lastRegion?.proof.key[i]))){
   const near=[...regionKey,...terrainDependencies(world,{x:center.x-25,y:center.y-11,z:center.z-25},{x:center.x+25,y:center.y+15,z:center.z+25})];
   const wide=[...regionKey,...terrainDependencies(world,min,max)];
   graph.observe('near-region',near);graph.observe('wide-region',wide);
   lastRegion={directory,proof:{key:regionKey,near,wide}};
  }
  if(lastWoodland!==world.woodland||lastQuarry!==world.quarried){lastWoodland=world.woodland;lastQuarry=world.quarried;graph.observe('woodland',[world.woodland?.harvested,world.quarried]);}
  const proof=lastRegion.proof;
  let rebuilt=false;
  if(graph.isDirty('terrain')||graph.isDirty('decor')){
  function rebuildGeometry(){
   graph.execute(['terrain','decor'],node=>{
    if(node==='terrain'){
     const next=options.streamRegionalPacking&&shaderMode!=='flat-material'?regions.withPackedMesh(world,center,24,packed=>upload(undefined,true,terrain,boundedSky,packed)):regions.withMesh(world,center,24,mesh=>upload(mesh,true,terrain,boundedSky));
     if(next!==terrain)release(terrain);terrain=next;terrainRebuilds++;rebuilt=true;
    }else if(node==='decor'){
     regions.trimPrefetch();
     // Publish bounds only after the exact corresponding mesh upload succeeds.
     const occlusion=cameraOcclusion;occlusion?.begin();
     try{
      if(!groundCache.report().bytes)makeRoom(FRONTIER_GROUND_BYTES);
      const nextRocks:RockMesh[]=[],nextTrees:TreePick[]=[];
      const next=groundCache.withGround(world,center,ground=>{
       const apron=frontierApron(center,ground),vegetation=createFrontierDecor(world.seed,center,ground,occlusion?(...box)=>occlusion.append(...box):undefined,(x,z,y)=>supportsRootedVegetation(world,x,z,y-1),world.generator===2?id=>!Object.hasOwn(world.woodland?.harvested??{},id):undefined,surfaceTerrain&&world.generator===2?id=>!Object.hasOwn(world.quarried??{},id):undefined,surfaceTerrain&&world.generator===2?rock=>nextRocks.push(rock):undefined,surfaceTerrain&&world.generator===2?tree=>nextTrees.push(tree):undefined,surfaceTerrain&&world.generator===2);
       // The diagnostic flat-material path still validates its contiguous
       // source. Ordinary rendering packs the two ordered spans directly.
       if(shaderMode==='flat-material')return upload(mergeTerrainMeshes(apron,vegetation),true,decor);
       return upload(undefined,true,decor,false,indexFrontierDecor(apron,vegetation));
      });
      prefixPlan=undefined;if(next!==decor)release(decor);decor=next;rockMeshes=nextRocks;treePicks=nextTrees;occlusion?.commit();decorRebuilds++;rebuilt=true;
     }catch(error){groundCache.trim();occlusion?.abort();throw error;}
    }
   });
  }
   releaseSky();rays.drop();staticOcclusion?.invalidate();compact?.clear();prefixPlan=undefined;
   if(cold&&activeProof&&sameFrontierGeneration(cold.proof,proof)){
    // Both complete exact geometry generations already own their GPU stores
    // and obstruction bounds. Swap ownership, not buffers or terrain data.
    const cached=cold;
    cold={proof:activeProof,terrain,decor,camera:cameraOcclusion};
    terrain=cached.terrain;decor=cached.decor;cameraOcclusion=cached.camera;cameraOcclusion?.invalidate();
    graph.execute(['terrain','decor'],()=>{});generationHits++;
   }else{
    releaseCold();
    const prior=activeProof&&!surfaceTerrain&&options.cacheVerticalGenerations&&adjacentVerticalGeneration(activeProof,proof)&&
      graph.isDirty('terrain')&&graph.isDirty('decor')?{proof:activeProof,terrain,decor,camera:cameraOcclusion}:undefined;
    // Optional caching always yields to the existing aggregate resource budget.
    // Keep at most one inactive pair and require its estimated footprint to fit
    // before trying exact reconstruction. Actual allocations remain admitted.
    if(prior&&generationBytes(prior)<=owner.limit-owner.report().bytes){
     terrain=empty();decor=empty();cameraOcclusion=newCameraOcclusion();
     try{
      rebuildGeometry();
      cold=prior;generationStores++;
     }catch(error){
      release(terrain);release(decor);cameraOcclusion?.dispose();
      terrain=prior.terrain;decor=prior.decor;cameraOcclusion=prior.camera;
      graph.invalidate('terrain');graph.invalidate('decor');
      if(!frontierCapacityError(error))throw error;
      generationRejected++;
      // Retry original single-generation ownership; no damaged or partly
      // constructed generation can be published or picked.
      rebuildGeometry();
     }
    }else{if(prior)generationRejected++;rebuildGeometry();}
   }
   activeProof=proof;
  }
  if(rebuilt)rebuilds++;
  const viewYaw=frontierViewYaw(yaw,thirdPerson);
  const pitchView=thirdPerson?Math.max(-.9,Math.min(1.1,pitch+(armStyle==='explore'?.3:armStyle==='overlook'?.43:.18))):pitch;
  // Presentation-only spring arm. First-person eye and pick projection stay exact.
  const adjusted=thirdPerson&&cameraOcclusion?cameraOcclusion.resolve(world,p,viewYaw,armStyle).eye:undefined;
  const desiredEye=originalFrontierEye(p,viewYaw,thirdPerson,armStyle);
  // Retraction cannot escape a canopy that surrounds the player, so see
  // through decoration between the eye and just beyond the body instead.
  // A retracted arm can end inside the player's own head. Stop drawing that
  // one figure when the eye is this close to the arm's focus on the body.
  selfHidden=!!adjusted&&Math.hypot(adjusted.x-p.x-.5,adjusted.y-p.y-1.45,adjusted.z-p.z-.5)<SELF_HIDE_DISTANCE;
  const arm=adjusted?cameraOcclusion?.report().last:undefined;
  decorCut=adjusted&&(arm?.anchorObstructed||(selfHidden&&arm?.decorBlocked))?Math.max(3,Math.hypot(adjusted.x-p.x-.5,adjusted.y-p.y-1.45,adjusted.z-p.z-.5)+.6):0;
  selectSurface(decorCut);
  const ex=adjusted?.x??desiredEye.x,ey=adjusted?.y??desiredEye.y,ez=adjusted?.z??desiredEye.z;
  const width=canvas.width,height=canvas.height,aspect=width/height;
  if(!environmentSize||environmentSize.width!==width||environmentSize.height!==height){
   graph.observe('viewport',[width,height]);environmentSize={width,height};
  }
  if(lightTick!==world.clock)graph.observe('clock',[world.clock]);
  if(!weatherKey||weatherKey.seed!==world.seed||weatherKey.tick!==world.clock||weatherKey.reduced!==reduced){
   graph.observe('weather-source',[world.seed,world.clock,reduced]);weatherKey={seed:world.seed,tick:world.clock,reduced};
  }
  // Bound deferred commands: a visible list above the figure pool limit
  // must use immediate original composition, never retain evicted buffers.
  const visible=Object.values(world.entities).filter(entity=>(entity.id!==id||thirdPerson)&&Math.hypot(entity.position.x-p.x,entity.position.z-p.z)<=28);
  const pitchScore=visible.some(e=>e.id==='pitch')?world.settlement?.mill?.pitch?.scores[id]:undefined;
  const peerScore=pitchScore?world.settlement?.mill?.pitch?.scores[id==='p1'?'p2':'p1']:undefined;
  const peerShot=peerScore?.last!==undefined&&world.clock>=peerScore.last&&world.clock-peerScore.last<20;
  const survivalFigures=world.generator===2?survivalProjection(world,id).slice(0,Math.max(0,MAX_FIGURES-visible.length-(pitchScore?2:0))):[];
  deferOpaque=prepass&&visible.length+survivalFigures.length+(pitchScore?2:0)<=MAX_FIGURES;
  try{
  if(graph.isDirty('background'))graph.execute(['background'],node=>{if(node==='background'){graphics.viewport(0,0,width,height);backgroundUpdates++;}});
  beginOpaque();
  graphics.enable(graphics.DEPTH_TEST);graphics.depthFunc(graphics.LEQUAL);graphics.useProgram(surface);
  if(surfaceTerrain&&walker&&canopy){
   graphics.uniform4f(walker,p.x+.5,p.z+.5,reduced?0:1,world.generator===2?1:0);
   forestShadows(treePicks,p.x+.5,p.z+.5,shadows);
   graphics.uniform4fv(canopy,shadows);
  }
  // Program uniforms and conservative frustum are persistent. A time-only
  // lighting update never rebuilds the camera/range plan, and a camera-only
  // motion never uploads another clock value.
  if(!viewPlan||viewPlan.eye.x!==ex||viewPlan.eye.y!==ey||viewPlan.eye.z!==ez||viewPlan.yaw!==viewYaw||viewPlan.pitch!==pitchView||viewPlan.aspect!==aspect){
   const eye={x:ex,y:ey,z:ez},key=[ex,ey,ez,viewYaw,pitchView,aspect];
   viewPlan={eye,yaw:viewYaw,pitch:pitchView,aspect,key,frustum:frontierFrustum([ex,ey,ez],viewYaw,pitchView,aspect)};
   graphics.uniform3f(locations.eye,ex,ey,ez);graphics.uniform2f(locations.angles,viewYaw,pitchView);graphics.uniform1f(locations.aspect,aspect);viewRebuilds++;
  }
  if(graph.isDirty('lighting')||graph.isDirty('weather'))graph.execute(environmentTargets,node=>{
   if(node==='lighting'){graphics.uniform1f(locations.time,world.clock);lightTick=world.clock;lightingUpdates++;}
   else if(node==='weather') {prepareRain(world.seed,world.clock,reduced);weatherUpdates++;}
  });
  const {key:visibilityKey,frustum}=viewPlan;
  if(boundedSky){const prefix=paintSpatialPrefix(frustum,visibilityKey);paint(decor,ORIGIN,0,frustum,visibilityKey,prefix);}
  else{queue(terrain,undefined,0,frustum,visibilityKey);queue(decor,undefined,0,frustum,visibilityKey);}
  // Surface footing is draw-only and borrows the same consumed generation.
  const groundRay=surfaceTerrain?regions.surfacePicker(world,center,24):undefined;
  const contactFeet=new Float32Array(16);let contacts=0;
  for(const e of visible){
   if(contacts===4||(e.kind!=='player'&&e.kind!=='citizen')||(e.id===id&&selfHidden))continue;
   const at=e.kind==='player'?((e.id===id?localPose:peerPose)?.visual??e.position):e.position;
   const q=groundRay&&e.kind==='player'&&(e.id==='p1'||e.id==='p2')?surfaceFooting(world,e.id==='p1'?'p1':'p2',at,groundRay):at;
   contactFeet.set([q.x+.5,q.y,q.z+.5,.6],contacts++*4);
  }
  graphics.useProgram(surface);graphics.uniform4fv(graphics.getUniformLocation(surface,'feet[0]'),contactFeet);
  // Entity figures derive exclusively from canonical identities and positions.
  const visibleIds=new Set(visible.map(e=>String(e.id)));
  for(const f of survivalFigures)visibleIds.add('survival:mesh:'+f.kind);
  if(pitchScore){visibleIds.add('pitch:keeper');visibleIds.add('pitch:ball');}
  for(const [key,entry] of figures)if(!visibleIds.has(key)){release(entry.mesh);figures.delete(key);}
  for(const entity of visible){
   // Do not generate or upload an unseen local silhouette during camera
   // retraction. Keep any existing owned figure for a later visible frame.
   if(entity.id===id&&selfHidden)continue;
   const pose=entity.id===id?localPose:peerPose;
   const original=entity.kind==='player'?(pose?.visual??entity.position):entity.position;
   const q=groundRay&&entity.kind==='player'&&(entity.id==='p1'||entity.id==='p2')?surfaceFooting(world,entity.id==='p1'?'p1':'p2',original,groundRay):original;
   if(q!==original)adjustedFeet++;
   const character=entity.kind==='player'||entity.kind==='citizen';
   const rawPhase=character?(entity.kind==='player'?Math.asin(Math.max(-1,Math.min(1,pose?.swing??0))):world.clock*.2):0;
   // Discrete silhouette phases avoid rebuilding/uploading geometry for every
   // subpixel pose update; position and heading still submit continuously.
   const phase=entity.kind==='building'?settlementStage(world,entity.id,reduced):adventureFigures&&entity.kind==='player'?Math.round(rawPhase*12)/12:rawPhase;
   const hatchet=adventureFigures&&entity.kind==='player'&&(entity.id==='p1'||entity.id==='p2')&&hasHatchet(world,entity.id==='p1'?'p1':'p2');
   const strike=adventureFigures&&entity.id===id?chop:0;
   const kind=adventureFigures&&entity.kind==='player'?((hatchet?'adventure-player-hatchet':'adventure-player')+(strike?'-chop-'+strike:'')):entity.kind;
   const figure=figureFor(entity.id,kind,phase,()=>character?(adventureFigures&&entity.kind==='player'?adventureCharacterMesh(entity.id==='p1',phase,hatchet,strike):characterMesh(entity.id==='p1',phase)):buildingMesh(entity.id,0,0,0,entity.kind==='building'?phase:4));
   queue(figure,{x:q.x+.5,y:q.y,z:q.z+.5},character?(entity.kind==='player'?(pose?.heading??-Math.PI/2):-Math.PI/2):0);
   if(entity.id==='pitch'&&pitchScore){
    const {ball,keeperZ}=pitchMotion(world.clock,pitchScore,reduced);
    queue(figureFor('pitch:keeper','keeper',0,()=>pitchPiece('keeper')),{x:q.x+.5-1.80,y:q.y+.07,z:q.z+.5+keeperZ});
    const ballMesh=figureFor('pitch:ball','ball',0,()=>pitchPiece('ball'));
    if(!peerShot||(pitchScore.last!==undefined&&world.clock-pitchScore.last<20))
     queue(ballMesh,{x:q.x+.5+ball.x,y:q.y+ball.y,z:q.z+.5+ball.z});
    if(peerShot&&peerScore){
     const other=pitchMotion(world.clock,peerScore,reduced).ball;
     queue(ballMesh,{x:q.x+.5+other.x,y:q.y+other.y,z:q.z+.5-other.z+.22*Math.max(0,(other.x+1.86)/1.21)});
    }
   }
  }
  for(const f of survivalFigures)queue(figureFor('survival:mesh:'+f.kind,f.kind,0,()=>survivalMesh(f.kind)),{x:f.position.x+.5,y:f.position.y,z:f.position.z+.5});
  endOpaque();paintRain();
  graphics.bindVertexArray(null);
  if(graphics.getError()!==graphics.NO_ERROR)throw Error('GPU frame submission failed');
  surfaceFootingAdjustments=adjustedFeet;
  }catch(error){
   graphics.disable(graphics.STENCIL_TEST);graphics.disable(graphics.BLEND);graphics.stencilMask(0xff);graphics.colorMask(true,true,true,true);graphics.depthMask(true);graphics.depthFunc(graphics.LEQUAL);if(boundedSky)graphics.depthRange(0,1);
   if(prepass){graphics.useProgram(surface);graphics.uniform1i(locations.depthOnly,0);}
   pendingDraws.length=0;staticOcclusion?.invalidate();compact?.clear();drawUniformState=undefined;viewPlan=undefined;lightTick=undefined;graph.invalidate('lighting');graph.invalidate('weather');throw error;
  }
  const presentedEye=viewPlan.eye;
  // The 32^3 ray sample cache is needed only if the player actually picks.
  // Capture exactly the successfully presented terrain and camera.
  let nextLens:Lens|undefined;
  lens=()=>{
   if(nextLens)return nextLens;
   const samples=rays.tryGet();if(!samples)return;
   const original=camera(world,{x:presentedEye.x-.5,y:presentedEye.y-1.62,z:presentedEye.z-.5},viewYaw,pitchView,width,height,samples);
   if(!surfaceTerrain)return nextLens=original;
   const pick=regions.surfacePicker(world,center,24);
   if(!pick)return;
   return nextLens={project:original.project,cast:(x,y)=>{
    const ray=frontierSurfaceRay(viewYaw,pitchView,width,height,x,y);if(!ray)return;
    const hit=pick(presentedEye,ray);
    const length=Math.hypot(ray.x,ray.y,ray.z);
    const limit=hit?hit.distance/length:12/length,near=Math.max(.1,decorCut);
    const rock=pickRock(rockMeshes,presentedEye,ray,limit,near);
    const tree=pickTree(treePicks,presentedEye,ray,rock?.depth??limit,near);if(tree)return tree;if(rock)return rock;
    if(!hit)return;
    const {solid,outward}=hit;
    return {position:solid,adjacent:{x:solid.x+outward.x,y:solid.y+outward.y,z:solid.z+outward.z},depth:hit.distance/Math.hypot(ray.x,ray.y,ray.z)};
   }};
  };
  const revision=String(world.revision),size=String(bytes+(compact?.report().bytes??0));
  if(canvas.dataset['renderedRevision']!==revision)canvas.dataset['renderedRevision']=revision;
  if(canvas.dataset['gpuBytes']!==size)canvas.dataset['gpuBytes']=size;
  if(!lastTarget||lastTarget.x!==target.x||lastTarget.y!==target.y||lastTarget.z!==target.z){canvas.dataset['target']=JSON.stringify(target);lastTarget={...target};}
  if(options.prewarmRegions){
   const velocity=world.locomotion?.[id]?.velocity;
   if(velocity&&(velocity.x||velocity.z)){travelX=velocity.x;travelZ=velocity.z;}
   else if(priorTravel&&(authoritative.x!==priorTravel.x||authoritative.z!==priorTravel.z)){travelX=authoritative.x-priorTravel.x;travelZ=authoritative.z-priorTravel.z;}
   priorTravel=authoritative;
   regions.prepareNext(world,predictedRegionCenter(center,travelX,travelZ));
  }
 }
 function onLost(event:Event){groundCache.trim();regions.trimPrefetch();compact?.clear();prefixPlan=undefined;event.preventDefault();lost=true;lens=undefined;rays.invalidate();cameraOcclusion?.abort();}
 function dispose(){prefixPlan=undefined;
  if(disposed)return;disposed=true;rockMeshes=[];treePicks=[];
  graphics.bindVertexArray(null);graphics.useProgram(null);graphics.bindBuffer(graphics.ARRAY_BUFFER,null);
  compact?.dispose();staticOcclusion?.dispose();releaseCold();release(terrain);release(decor);clearFigures();releaseSky();releaseRain();rays.dispose();regions.dispose();groundCache.trim();cameraOcclusion?.dispose();graph.dispose();
  for(const p of programs)graphics.deleteProgram(p);for(const s of shaders)graphics.deleteShader(s);
  programs.length=shaders.length=0;pendingDraws.length=0;lens=undefined;lastRegion=undefined;activeProof=undefined;lastTarget=undefined;viewPlan=undefined;lightTick=undefined;backing.release();
  canvas.removeEventListener('webglcontextlost',onLost);canvas.width=0;canvas.height=0;
 }
 canvas.addEventListener('webglcontextlost',onLost);
 function resize(width:number,height:number){
  if(disposed||lost)throw Error('Frontier GPU unavailable');
  if(canvas.width===width&&canvas.height===height&&backing.bytes>0)return;
  lens=undefined;rays.drop();staticOcclusion?.invalidate();compact?.clear();
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>960||height>960)throw Error('GPU viewport budget exceeded');
  regions.trimPrefetch();groundCache.trim();releaseCold();releaseSky();
  try{backing.resize(width*height*(stencilSky?12:8),()=>{canvas.width=0;canvas.height=0;canvas.width=width;canvas.height=height;});}
  catch(error){canvas.width=0;canvas.height=0;backing.resize(0,()=>{});throw error;}
 }
 function figureFor(id:string,kind:string,phase:number,build:()=>TerrainMesh):BufferSet{
  const existing=figures.get(id);
  if(existing&&existing.kind===kind&&Object.is(existing.phase,phase))return existing.mesh;
  const mesh=build();
  const required=mesh.positions.byteLength+mesh.normals.byteLength+mesh.colors.byteLength;
  if(existing&&existing.mesh.bytes===required){
   const b=existing.mesh.buffers[0];if(!b)throw Error('Missing figure buffer');
   graphics.bindBuffer(graphics.ARRAY_BUFFER,b);
   const data=interleaveFrontierMesh(mesh);graphics.bufferSubData(graphics.ARRAY_BUFFER,0,data);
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
 return {render,resize,dispose,isLost:()=>lost||graphics.isContextLost(),pick:(x:number,y:number)=>disposed||lost||graphics.isContextLost()?undefined:lens?.()?.cast(x,y),project:(q:Position)=>disposed||lost||graphics.isContextLost()?undefined:lens?.()?.project(q),setThirdPerson(value:boolean){if(thirdPerson!==value){thirdPerson=value;staticOcclusion?.invalidate();compact?.clear();lens=undefined;rays.invalidate();cameraOcclusion?.invalidate();}},
  setAdventureFigures(value:boolean){if(adventureFigures!==value){adventureFigures=value;clearFigures();}},
  setArmStyle(value:FrontierArm){if(armStyle!==value){armStyle=value;staticOcclusion?.invalidate();compact?.clear();lens=undefined;rays.invalidate();cameraOcclusion?.invalidate();}},
  report(){return {earlyOpaqueDepth:!!earlySurface,earlyOpaqueFrames,cutOpaqueFrames,earlyOpaqueSwitches,surfaceFootingAdjustments,compactOcclusion:compact?.report(),staticOcclusion:staticOcclusion?.report(),verticalGenerations:{hits:generationHits,stores:generationStores,evictions:generationEvictions,rejected:generationRejected,retained:cold?1:0,bytes:cold?generationBytes(cold):0},drawUniformWrites,provedColorClearOmissions,selfHidden,decorCut,bytes:bytes+(compact?.report().bytes??0),peakBytes,rebuilds,disposed,lost,limit:MAX_GPU_BYTES,backend:'WebGL2',shaderMode,opaqueMode,stencilBits,depthBits,depthDrawCalls,boundedSkyFrames,boundedSkyFallbacks,extendedFrames,extendedPrefixIndices,figureUploads,figureCount:figures.size,drawCalls,submitted,available,terrainRebuilds,decorRebuilds,staticUploads,staticReuses,viewRebuilds,lightingUpdates,backgroundUpdates,weatherUpdates,weatherUploads,weatherDraws,rainCount,weatherBytes:rainStorage?.lease.bytes??0,skyRebuilds,skyReuses,skyBytes:skyBacking?.lease.bytes??0,rayPool:rays.report(),regions:regions.report(),groundColumns:groundCache.report(),cameraOcclusion:cameraOcclusion?.report()??null};}};
}
