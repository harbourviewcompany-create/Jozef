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
 private readonly graph=new RenderingDependencies<'source'|'surface'>({source:[],surface:['source']});
 constructor(private readonly createCanvas=()=>document.createElement('canvas')){}
 paint(target:CanvasRenderingContext2D,tokens:readonly unknown[],rebuild:(brush:CanvasRenderingContext2D)=>void){
  if(this.disposed)throw Error('Rendering surface disposed');
  if(this.painting)throw Error('Reentrant surface paint');
  this.painting=true;
  try{
  const {width,height}=target.canvas;
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>MAX_SURFACE_PIXELS)throw Error('Rendering surface budget exceeded');
  if(!this.layer){
   const layer=this.createCanvas();
   try{
    const brush=layer.getContext('2d');
    if(!brush)throw Error('Rendering surface unavailable');
    this.layer=layer;this.brush=brush;
   }catch(error){layer.width=0;layer.height=0;throw error;}
  }
  const layer=this.layer,brush=this.brush;
  if(!brush)throw Error('Missing rendering surface context');
  if(layer.width!==width||layer.height!==height){
   // Zero both dimensions before resizing, avoiding a transient oversized buffer.
   layer.width=0;layer.height=0;layer.width=width;layer.height=height;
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
  target.drawImage(layer,0,0);this.composites++;
  }finally{this.painting=false;}
 }
 report(){return {bytes:(this.layer?.width??0)*(this.layer?.height??0)*4,peakBytes:this.peakBytes,rebuilds:this.rebuilds,composites:this.composites,disposed:this.disposed};}
 dispose(){
  if(this.disposed)return;
  if(this.painting)throw Error('Cannot dispose rendering surface during paint');
  this.disposed=true;
  if(this.layer){this.layer.width=0;this.layer.height=0;}
  this.layer=undefined;this.brush=undefined;
 }
}
