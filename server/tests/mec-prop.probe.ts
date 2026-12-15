import { calculateMEC, haversineDistance } from "../src/utils/mec.ts";
type P={lat:number;lng:number};
function worst(pts:P[]){const r=calculateMEC(pts)!;let m=0;for(const p of pts){m=Math.max(m,haversineDistance(r.center,p)-r.radiusMeters)}return {excess:m,r};}
function rnd(a:number,b:number){return a+Math.random()*(b-a)}
for (const [label,spread] of [["city (0.2deg)",0.2],["metro (2deg)",2],["region (20deg)",20]] as const){
  let worstEx=0,worstRel=0;
  for(let t=0;t<3000;t++){const n=3+Math.floor(Math.random()*8);const c={lat:rnd(-60,60),lng:rnd(-170,170)};
    const pts=Array.from({length:n},()=>({lat:c.lat+rnd(-spread,spread),lng:c.lng+rnd(-spread,spread)}));
    const {excess,r}=worst(pts);worstEx=Math.max(worstEx,excess);worstRel=Math.max(worstRel,excess/r.radiusMeters);}
  console.log(label,"max point outside circle (m):",worstEx.toFixed(1),"rel:",(worstRel*100).toFixed(2)+"%");
}
// fixed counterexamples
const am=[{lat:-17.7,lng:178.4},{lat:-18.1,lng:-179.9},{lat:-17.6,lng:179.5}];
const a=calculateMEC(am)!;console.log("antimeridian (Fiji):",a.center, "radius km",(a.radiusMeters/1000).toFixed(0), "true max dist from a good center km", (Math.max(...am.map(p=>haversineDistance({lat:-17.85,lng:179.25},p)))/1000).toFixed(0));
const world=[{lat:40.71,lng:-74.0},{lat:51.5,lng:-0.12},{lat:35.68,lng:139.69}];
console.log("NYC/London/Tokyo:",worst(world).excess.toFixed(0),"m outside");
