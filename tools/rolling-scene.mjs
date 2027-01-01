// Certification-only: the central, unobstructed initial daylight scene must
// contain actual world colours. A black framebuffer plus colourful HUD cannot
// qualify, nor can a solid GPU clear colour. Do not apply to underground play.
export function rollingSceneStats(pixels){
 if(!pixels.length||pixels.length%3!==0)throw Error('Invalid RGB scene');
 let illuminated=0;const colours=new Set();
 for(let i=0;i<pixels.length;i+=3){
  const [r,g,b]=pixels.slice(i,i+3);
  if(Math.max(r,g,b)>8)illuminated++;
  colours.add((r<<16)|(g<<8)|b);
 }
 return {illuminated:illuminated/(pixels.length/3),colours:colours.size};
}
export function rollingSceneVisible({illuminated,colours}){
 return illuminated>.5&&colours>=32;
}
