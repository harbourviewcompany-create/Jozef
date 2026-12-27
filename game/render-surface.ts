import {RenderingResources,type RenderingAllocation} from './render-resources.js';
import {RenderingDependencies} from '../packages/presentation/dependencies.js';

// Stage-owned cache: a single bounded allocation; failed rebuilds never publish.
// Backing estimates count RGBA surface bytes, not platform GPU/heap overhead.
export const MAX_SURFACE_PIXELS=960*960;
export class RenderingSurface {
 private layer:HTMLCanvasElement|undefined;
 private brush:CanvasRenderingContext2D|undefined;
 private disposed=false;
 private painting=false;
 private rebuilds=0;
 private composites=0;
 private peakBytes=0;
 private allocation:RenderingAllocation|undefined;
 private readonly graph=new RenderingDependencies<'source'|'surface'>({source:[],surface:['source']});
 constructor(private readonly createCanvas=()=>document.createElement('canvas'),private readonly resources=new RenderingResources(),private readonly options:{opaque?:boolean}={}){}
 paint(target:CanvasRenderingContext2D,tokens:readonly unknown[],rebuild:(brush:CanvasRenderingContext2D)=>void,rows=target.canvas.height){
  if(this.disposed)throw Error('Rendering surface disposed');
  if(this.painting)throw Error('Reentrant surface paint');
  this.painting=true;
  try{
  const {width,height}=target.canvas;
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>MAX_SURFACE_PIXELS)throw Error('Rendering surface budget exceeded');
  if(!Number.isSafeInteger(rows)||rows<1||rows>height)throw Error('Invalid rendering surface rows');
  if(!this.layer){
   const allocation=this.resources.reserve(width*height*4,'surface');
   let layer:HTMLCanvasElement|undefined;
   try{
    layer=this.createCanvas();
    layer.width=0;layer.height=0;layer.width=width;layer.height=height;
    const brush=layer.getContext('2d',this.options.opaque?{alpha:false}:undefined);
    if(!brush)throw Error('Rendering surface unavailable');
    this.layer=layer;this.brush=brush;this.allocation=allocation;
    this.graph.invalidate('surface');
   }catch(error){if(layer){layer.width=0;layer.height=0;}allocation.release();throw error;}
  }
  const layer=this.layer,brush=this.brush;
  if(!brush)throw Error('Missing rendering surface context');
  if(layer.width!==width||layer.height!==height){
   const allocation=this.allocation;if(!allocation)throw Error('Missing rendering allocation');
   let changed=false;
   try{
    allocation.resize(width*height*4,()=>{
     changed=true;
     // Drop old backing before replacement, avoiding a transient oversized buffer.
     layer.width=0;layer.height=0;layer.width=width;layer.height=height;
    });
   }catch(error){
    // Budget rejection happens before mutation. Failed browser allocation can
    // damage backing, so discard it rather than publishing an uncertain surface.
    if(changed){
     layer.width=0;layer.height=0;allocation.release();
     this.layer=undefined;this.brush=undefined;this.allocation=undefined;
    }
    throw error;
   }
   this.graph.invalidate('surface');
  }
  this.peakBytes=Math.max(this.peakBytes,width*height*4);
  this.graph.observe('source',[width,height,...tokens]);
  this.graph.execute(['surface'],id=>{
   if(id!=='surface')return;
   brush.save();
   try{
    brush.setTransform(1,0,0,1,0,0);brush.clearRect(0,0,width,height);
    rebuild(brush);this.rebuilds++;
   }finally{brush.restore();}
  });
  if(this.disposed)throw Error('Rendering surface disposed during paint');
  if(rows===height)target.drawImage(layer,0,0);
  else target.drawImage(layer,0,0,width,rows,0,0,width,rows);
  this.composites++;
  }finally{this.painting=false;}
 }
 report(){return {bytes:(this.layer?.width??0)*(this.layer?.height??0)*4,peakBytes:this.peakBytes,rebuilds:this.rebuilds,composites:this.composites,disposed:this.disposed};}
 dispose(){
  if(this.disposed)return;
  if(this.painting)throw Error('Cannot dispose rendering surface during paint');
  this.disposed=true;this.graph.dispose();
  if(this.layer){this.layer.width=0;this.layer.height=0;}
  this.layer=undefined;this.brush=undefined;
  this.allocation?.release();this.allocation=undefined;
 }
}
