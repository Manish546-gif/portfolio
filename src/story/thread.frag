uniform float time, travel, depthMix, bass, nova;
uniform vec3 sky, zenith, accent, water, shaft;
uniform vec2 sun;
varying vec2 point;

float hash(vec2 p) {
  vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float fog(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
// Screen coordinates are measured in scene units, so the water keeps its scale on phones.
float waves(vec2 p) {
  return .52*fog(p) + .28*fog(p*2.14+time*.16) + .14*fog(p*4.5-time*.18) + .06*fog(p*9.);
}
// OCEAN

void main(){
  vec2 p=point;
  float t=travel;
  float orbitAngle=nova*.64*exp(-length(p)*1.6);
  p=mat2(cos(orbitAngle),sin(orbitAngle),-sin(orbitAngle),cos(orbitAngle))*p;
  float leave=smoothstep(.08,.64,t);
  // Expand the core and its rays on musical attacks even at travel == 0.
  p /= 1.+.18*bass*(1.-leave);
  float summit=smoothstep(2.1,2.98,t);
  float dark=smoothstep(3.15,4.,t);
  float finale=smoothstep(4.08,4.97,t);
  float wet=0.;
  vec2 bend=vec2(0.);
  float r=length(p);
  float haze=waves(p*4.+vec2(time*.025,t*.4));
  vec3 ember=mix(accent*accent,vec3(.17,.53,1.),nova)* (1.+.24*bass);
  vec3 core=mix(accent,vec3(1.),.64);
  float day=smoothstep(-.12,.28,sun.y);
  vec3 col=zenith*(.13+.28*haze)+sky*.055+ember*.56*exp(-r*3.8)*haze;
  // A faint dust lane gives the orbit a horizon at night.
  if(t<.6 || t>2.7){
    float band=exp(-abs(p.y-.32*p.x-.07*sin(p.x*5.))*5.);
    col+=mix(sky,accent,.33)*.17*band*haze*(1.-smoothstep(.1,.6,t));
  }
  if(t>.08) {
    float horizon=mix(.074,-.103,smoothstep(1.46,1.95,t));
    float altitude=p.y-horizon;
    float glow=exp(-abs(altitude)*4.);
    vec3 atmosphere=mix(zenith,sky,glow)*(.84+.22*haze);
    float sunHeight=.043+.318*abs(sun.y);
    float solar=length(p-vec2(sun.x,horizon+sunHeight));
    vec3 sunlight=mix(vec3(.70,.84,1.),vec3(1.,.87,.57),day);
    // Project wispy cloud layers onto a distant ceiling with a brighter lower rim.
    if(altitude>.0 && t<2.86 && depthMix<.72){
      vec2 cloudUV=vec2(p.x,1.)/(altitude+.12);
      float clouds=waves(cloudUV*vec2(.69,1.32)+vec2(time*.012,0.));
      float coverage=smoothstep(.43,.72,clouds)*smoothstep(0.,.095,altitude);
      vec3 silver=mix(sky,sunlight,.26+.64*exp(-solar*3.));
      atmosphere=mix(atmosphere,silver,coverage*(.24+.31*day));
      sunlight*=1.-.56*coverage;
    }
    atmosphere+=sunlight*(.6*exp(-solar*13.)+1.25*(1.-smoothstep(.022,.024,solar)));
    atmosphere+=sky*.12*exp(-abs(altitude-sunHeight)*31.)*exp(-abs(p.x-sun.x)*3.);
    col=mix(col,atmosphere,smoothstep(.305,.63,t));
    float oceanAmount=smoothstep(.32,.62,t)*(1.-smoothstep(2.17,2.86,t));
    if(oceanAmount>0.){
      vec3 surface=waterScene(col,p,depthMix,day,wet,bend);
      col=mix(col,surface,oceanAmount);
    }
    col=mix(col,zenith*.44+sky*.23*haze+ember*.11*haze,summit);
    col=mix(col,zenith*.47+sky*.08*haze+ember*.33*exp(-r*4.),dark);
    vec2 center=p-vec2(.19,.07);
    float orbit=length(center)-.255;
    vec3 eclipse=ember*(exp(-abs(orbit)*10.)*haze+.8*exp(-abs(orbit)*85.))
      +core*exp(-abs(orbit)*390.);
    eclipse*=.055+.945*smoothstep(-.008,.0,orbit);
    col=mix(col,eclipse+zenith*.22,finale);
  }

  // A single filament changes course with depth. Surface turbulence refracts it.
  p+=bend;
  float sway=sin(8.*p.y+time*.43+t*4.)*sin(4.*p.y);
  float x=p.x-(.018+.09*leave)*sway;
  float y=p.y-.048*sin(p.x*7.);
  float guide=.22*sin(4.8*p.y+t*3.2+time*.2)+.11*sin(9.*p.y-t*3.);
  guide+=wet*.005*(fog(p*12.+time*.4)-.5);
  guide=mix(guide,.19+.085*sin(7.*p.y+time*.3),finale);
  x=mix(x,p.x-guide,leave);
  float d=min(abs(x),length(vec2(max(abs(p.x)-.36,0.),y))+.65*leave);
  // Preserve the filament's apparent width as the camera crosses the lens.
  d=max(0.,d-.32*fwidth(d));
  float pulse=exp(-abs(fract(p.y*.45+time*.17+t)-.5)*38.);
  float crossings=smoothstep(1.37,1.56,t)*(1.-smoothstep(1.72,1.94,t))
    +smoothstep(2.33,2.49,t)*(1.-smoothstep(2.5,2.72,t))
    +smoothstep(3.36,3.61,t)*(1.-smoothstep(3.63,3.86,t));
  float opacity=1.-.99*smoothstep(.71,.93,t)*(1.-smoothstep(4.42,4.92,t))*(1.-crossings);
  float power=(.92+.08*sin(time*2.))*(1.-.52*leave+.64*leave*pulse)*opacity;
  power*=1.+.44*bass+.7*nova;
  col+=power*ember*(.58*exp(-d*36.)+1.5*exp(-d*165.));
  col+=core*exp(-d*465.)*(1.9-1.1*leave)*opacity;
  col+=(1.-leave)*(ember*exp(-r*10.)*1.5+
    core*exp(-r*52.)*2.7+ember*.45*exp(-abs(p.y)*150.-abs(p.x)*3.));
  col+=nova*vec3(.18,.46,1.)*exp(-abs(r-.17-.18*nova)*42.);
  col+=(hash(gl_FragCoord.xy)-.5)*.021;
  gl_FragColor=vec4(col,1.);
}
