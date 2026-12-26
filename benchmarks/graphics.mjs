// Isolated benchmark: one actual canonical world and camera path, no world writes.
import {createPhysicalWorld} from '../packages/world-kernel/physical.js';
import {voxel} from '../packages/world-kernel/index.js';
import {explorer} from '../game/explore.js';
import {gait} from '../game/motion.js';
const width=390,height=664,near=.05,far=12,focal=505*height/544;
const percentile=(values,q)=>[...values].sort((a,b)=>a-b)[Math.ceil(values.length*q)-1]??0;
const summary=values=>({samples:values.length,p50:percentile(values,.5),p95:percentile(values,.95),p99:percentile(values,.99),peak:Math.max(0,...values)});
function fixture(){
 const world=createPhysicalWorld(17),p=world.entities.p1.position,positions=[],normals=[],colors=[];
 const sides=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,1],[0,1,1],[0,1,0],[0,0,0]]],[[0,1,0],[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[1,0,1],[1,1,1],[0,1,1],[0,0,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]];
 for(let x=p.x-12;x<=p.x+12;x++)for(let z=p.z-12;z<=p.z+12;z++)for(let y=p.y-8;y<=p.y+8;y++){
  const m=voxel(world,{x,y,z});if(!m)continue;
  for(const [n,corners] of sides){
   if(voxel(world,{x:x+n[0],y:y+n[1],z:z+n[2]})!==null)continue;
   const grass=m==='dirt'&&n[1]===1,color=grass?[.40,.57,.29]:m==='dirt'?[.52,.35,.24]:[.34,.43,.48];
   for(const i of [0,1,2,0,2,3]){const c=corners[i];positions.push(x+c[0],y+c[1],z+c[2]);normals.push(...n);colors.push(...color);}
  }
 }
 return {world,p,positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Float32Array(colors)};
}
const vertex=`precision highp float;
attribute vec3 position;attribute vec3 normal;attribute vec3 color;
uniform vec3 eye;uniform vec3 right;uniform vec3 up;uniform vec3 forward;uniform vec4 lens;
varying vec3 tint;varying float distanceFromEye;
void main(){vec3 d=position-eye;float depth=dot(d,forward);gl_Position=vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,lens.z*depth+lens.w,depth);tint=color*(0.4+0.6*max(0.0,dot(normal,normalize(vec3(-0.3,0.8,-0.5)))));distanceFromEye=length(d);}`;
const fragment=`precision highp float;varying vec3 tint;varying float distanceFromEye;void main(){float fog=clamp(pow(distanceFromEye/12.0,2.0),0.0,0.85);gl_FragColor=vec4(mix(tint,vec3(0.58,0.70,0.70),fog),1.0);}`;
function view(p,yaw,pitch){const c=Math.cos(pitch),s=Math.sin(pitch),fx=-Math.cos(yaw),fz=-Math.sin(yaw);return {eye:[p.x+.5,p.y+1.62,p.z+.5],right:[-fz,0,fx],up:[fx*s,c,fz*s],forward:[fx*c,-s,fz*c],projection:[2*focal/width,2*focal/height,(far+near)/(far-near),-2*far*near/(far-near)]};}
function rendererInfo(gl){const ext=gl.getExtension('WEBGL_debug_renderer_info');return {version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),vendor:gl.getParameter(ext?ext.UNMASKED_VENDOR_WEBGL:gl.VENDOR)};}
function raw(canvas,f){
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:false});if(!gl)return {unavailable:'WebGL2 context unavailable'};
 const shaders=[];function compile(type,source){const shader=gl.createShader(type);if(!shader)throw Error('Shader unavailable');shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;}
 const vs='#version 300 es\n'+vertex.replaceAll('attribute ','in ').replaceAll('varying ','out '),fs='#version 300 es\n'+fragment.replaceAll('varying ','in ').replace('void main()', 'out vec4 outputColor;void main()').replaceAll('gl_FragColor','outputColor');
 const program=gl.createProgram();if(!program)throw Error('Program unavailable');gl.attachShader(program,compile(gl.VERTEX_SHADER,vs));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);const buffers=[];
 for(const [name,array] of [['position',f.positions],['normal',f.normals],['color',f.colors]]){const buffer=gl.createBuffer();buffers.push(buffer);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW);const attribute=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(attribute);gl.vertexAttribPointer(attribute,3,gl.FLOAT,false,0,0);}
 gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,width,height);gl.clearColor(.58,.70,.70,1);
 const info=rendererInfo(gl),estimatedBufferBytes=f.positions.byteLength+f.normals.byteLength+f.colors.byteLength;
 let disposed=false;
 return {info,estimatedBufferBytes,draw(yaw,pitch){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);const v=view(f.p,yaw,pitch);for(const key of ['eye','right','up','forward'])gl.uniform3fv(gl.getUniformLocation(program,key),v[key]);gl.uniform4fv(gl.getUniformLocation(program,'lens'),v.projection);gl.drawArrays(gl.TRIANGLES,0,f.positions.length/3);},pixels(){const data=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data);return data;},dispose(){gl.useProgram(null);gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);for(const b of buffers)gl.deleteBuffer(b);for(const shader of shaders)gl.deleteShader(shader);gl.deleteVertexArray(vao);gl.deleteProgram(program);disposed=buffers.every(b=>!gl.isBuffer(b))&&!gl.isProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext();canvas.width=0;canvas.height=0;return {disposed,estimatedBufferBytes:0};}};
}
function babylon(canvas,f){
 const B=globalThis.BABYLON;if(!B)return {unavailable:'Pinned Babylon dependency unavailable'};
 const engine=new B.Engine(canvas,false,{preserveDrawingBuffer:false,stencil:false,disableWebGL2Support:false},false);if(engine.webGLVersion!==2){engine.dispose();return {unavailable:'Babylon WebGL2 unavailable'};}
 const scene=new B.Scene(engine);scene.clearColor=new B.Color4(.58,.70,.70,1);scene.autoClear=true;
 const camera=new B.FreeCamera('benchmark',new B.Vector3(f.p.x+.5,f.p.y+1.62,f.p.z+.5),scene);scene.activeCamera=camera;
 const shader=new B.ShaderMaterial('equal-terrain-shader',scene,{vertexSource:vertex,fragmentSource:fragment},{attributes:['position','normal','color'],uniforms:['eye','right','up','forward','lens']});shader.backFaceCulling=false;
 const mesh=new B.Mesh('canonical-terrain',scene),data=new B.VertexData();data.positions=f.positions;data.normals=f.normals;data.indices=Array.from({length:f.positions.length/3},(_,i)=>i);data.applyToMesh(mesh,false);mesh.setVerticesData(B.VertexBuffer.ColorKind,f.colors,false,3);mesh.material=shader;mesh.alwaysSelectAsActiveMesh=true;
 const gl=engine._gl,info=rendererInfo(gl),estimatedBufferBytes=f.positions.byteLength+f.normals.byteLength+f.colors.byteLength+data.indices.length*4;
 return {info,estimatedBufferBytes,draw(yaw,pitch){const v=view(f.p,yaw,pitch);for(const key of ['eye','right','up','forward'])shader.setVector3(key,B.Vector3.FromArray(v[key]));shader.setVector4('lens',B.Vector4.FromArray(v.projection));scene.render();},pixels(){const data=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data);return data;},dispose(){scene.dispose();engine.dispose();canvas.width=0;canvas.height=0;return {disposed:scene.isDisposed&&engine.isDisposed,estimatedBufferBytes:0};}};
}
function cpu(canvas,f){const ctx=canvas.getContext('2d',{alpha:false}),eyes=explorer(),pose=gait().sample(f.p,0,true),other=gait().sample(f.world.entities.p2.position,0,true);return {info:{renderer:'Existing explorer CPU ray pass'},estimatedBufferBytes:0,draw(yaw,pitch){ctx.fillStyle='#94b3b3';ctx.fillRect(0,0,width,height);eyes.render(ctx,f.world,'p1',yaw,pitch,f.p,undefined,0,other,true,pose);this.estimatedBufferBytes=eyes.resourceUsage().bytes;},pixels(){return ctx.getImageData(0,0,width,height).data;},dispose(){eyes.dispose();canvas.width=0;canvas.height=0;return {disposed:eyes.resourceUsage().disposed,estimatedBufferBytes:eyes.resourceUsage().bytes};}};}
function imageEvidence(pixels){const distinct=new Set();for(let i=0;i<pixels.length;i+=4*101)distinct.add(`${pixels[i]},${pixels[i+1]},${pixels[i+2]}`);return {distinctSampledColors:distinct.size,checksum:pixels.reduce((n,v)=>(Math.imul(n,31)+v)>>>0,0)};}
export async function run(kind,samples=120){
 if(!['cpu','webgl2','babylon'].includes(kind)||!Number.isSafeInteger(samples)||samples<30||samples>300)throw Error('Invalid benchmark parameters');
 const old=document.querySelector('#stage'),canvas=document.createElement('canvas');canvas.id='stage';canvas.width=width;canvas.height=height;old.replaceWith(canvas);
 const fixtureStart=performance.now(),f=fixture(),fixtureMs=performance.now()-fixtureStart;
 const authoritativeBefore=JSON.stringify(f.world);
 const started=performance.now(),renderer=({cpu,webgl2:raw,babylon})[kind](canvas,f),initMs=performance.now()-started;
 if(renderer.unavailable)return {kind,unavailable:renderer.unavailable};
 const draws=[],intervals=[];let previous;
 // Include cold compilation/rendering; no warm-up samples discarded.
 for(let i=0;i<samples;i++)await new Promise(resolve=>requestAnimationFrame(now=>{if(previous!==undefined)intervals.push(now-previous);previous=now;const drawStart=performance.now();renderer.draw(Math.sin(i*.035)*.7,.15+Math.sin(i*.023)*.10);draws.push(performance.now()-drawStart);resolve();}));
 const screenshotEvidence=imageEvidence(renderer.pixels());
 if(JSON.stringify(f.world)!==authoritativeBefore)throw Error('Benchmark renderer mutated canonical world');
 const report={kind,fixture:{seed:17,position:f.p,worldRevision:f.world.revision,vertices:f.positions.length/3,triangles:f.positions.length/9,fixtureMs},environment:{userAgent:navigator.userAgent,viewport:{width,height,dpr:devicePixelRatio},...renderer.info},initMs,draw:summary(draws),frame:summary(intervals),estimatedBufferBytes:renderer.estimatedBufferBytes,canvasColorDepthEstimate:width*height*8,screenshotEvidence,geometryFeatures:{canonicalSurfaceFaces:true,readOnlyWorldProjection:true,fog:true,materials:'flat vertex-color, equivalent mesh shader',pbr:false,shadows:false,instancing:false},limits:{frameP95:33.4,frameP99:66.7},caveats:['draw measures synchronous JS submission, not GPU completion','CPU ray raster is adaptive lower resolution; GPU mesh uses viewport resolution','CPU includes existing sprites; mesh comparison does not include sprites','Desktop/CI renderer is not physical iPhone evidence']};
 // Caller captures a screenshot before explicitly disposing the renderer.
 document.querySelector('#result').textContent=JSON.stringify(report,null,2);
 window.graphicsDispose=()=>renderer.dispose();
 return report;
}
