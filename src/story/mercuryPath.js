import { MathUtils } from "three";

// Four beads per side, ordered top to bottom. Coordinates are fractions
// of the viewport, radii are in units of the shorter screen dimension.
const poses = [
  // Reef
  [[.17,.16,.022],[.07,.29,.046],[.16,.38,.016],[.055,.46,.025],
   [.79,.19,.044],[.83,.35,.016],[.81,.58,.026],[.85,.78,.038]],
  // Skills
  [[.30,.17,.033],[.21,.24,.013],[.085,.35,.021],[.17,.49,.042],
   [.68,.15,.019],[.78,.26,.039],[.86,.46,.014],[.78,.68,.03]],
  // Project frames
  [[.12,.14,.016],[.064,.23,.029],[.11,.38,.014],[.049,.50,.022],
   [.79,.19,.025],[.83,.32,.011],[.84,.61,.018],[.79,.74,.033]],
  // Astronaut
  [[.34,.13,.017],[.17,.22,.039],[.24,.36,.021],[.07,.49,.014],
   [.71,.14,.03],[.85,.33,.016],[.78,.55,.045],[.68,.76,.016]],
  // Contact
  [[.27,.19,.042],[.13,.21,.014],[.38,.26,.026],[.35,.14,.016],
   [.73,.23,.02],[.81,.38,.042],[.81,.59,.015],[.72,.74,.029]],
];

export function mercuryPath(out,i,t,time,angle,orbit,camera) {
  const {right,top,bottom,zoom}=camera;
  const smooth=MathUtils.smoothstep;
  const mix=MathUtils.lerp;
  if(t<=.52){
    const dx=Math.cos(angle), dy=Math.sin(angle);
    const edge=Math.min(right/Math.abs(dx),(dy>=0?top:-bottom)/Math.abs(dy));
    // Each ray clears its own viewport edge, even on ultrawide screens.
    const radius=(orbit+(edge+.2)*smooth(t,0,.52))/zoom;
    return out.set(dx*radius,dy*radius,1);
  }
  const chapter=MathUtils.clamp(Math.floor(t),1,4);
  const blend=smooth(t,chapter,chapter+1);
  const from=poses[chapter-1][i], to=poses[chapter][i];
  const portrait=top-bottom>2*right;
  const side=i<4?-1:1;
  const drift=time*.38+i*2.4+t*3;
  const u=mix(from[0],to[0],blend);
  const v=mix(from[1],to[1],blend);
  // Keep the lower half free for the mobile captions and controls.
  const lane=portrait ? .5+side*(.46-.38*Math.min(u,1-u)) : u;
  const row=portrait ? .14+.105*(i%4)+.14*(v-.15) : v;
  const arrival=smooth(t,.52,.98);
  const x=mix(.5+side*.61,lane,arrival);
  const y=row+.12*(1-arrival)+.015*Math.cos(drift);
  return out.set(((x-.5)*2*right+.011*Math.sin(drift))/zoom,
    (top-y*(top-bottom))/zoom,mix(from[2],to[2],blend)/zoom);
}
