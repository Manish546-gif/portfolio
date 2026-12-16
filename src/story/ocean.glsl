// Perspective ray / sea plane intersection. Texture coordinates follow the wave field,
// not the screen, so approaching the water increases the scale of nearby ripples.
uniform sampler2D swell;
vec2 wavesAt(vec2 world, float seconds) {
  vec2 flow = vec2(.013,-.009)*seconds;
  vec2 a = texture2D(swell, world*.072 + flow).xy;
  vec2 b = texture2D(swell, world.yx*.138 - flow*.84).yx;
  vec2 c = texture2D(swell, world*.37 + flow.yx*1.33).xy;
  return (a-.5)*.84 + (b-.5)*.46 + (c-.5)*.16;
}

vec3 waterScene(vec3 air, vec2 p, float depth, float dawn, out float immersion, out vec2 bend) {
  float t=travel;
  float horizon=mix(.074,-.103,smoothstep(1.46,1.95,t));
  float altitude=1.-2.*depth;
  float proximity=1.-smoothstep(.0,.46,abs(altitude));
  float distanceAbove=abs(altitude);
  vec2 drift=vec2(.17*sin(.3*time),-t*2.7);
  // The meniscus only spans the lens for a short part of each crossing.
  vec2 roll=wavesAt(vec2(p.x*.94,.18)+drift*.12,time);
  // A curved contact line follows the wave crest across the near plane.
  float heave=.035*sin(4.7*p.x+time*.78+t*2.)+.012*sin(12.*p.x-time*.94);
  float boundary=-altitude*(2.05+.34*p.x*p.x)+heave+.078*roll.x+.035*roll.y;
  float seam=boundary-p.y;
  float lip=.005+fwidth(seam);
  immersion=smoothstep(-lip,lip,seam);
  float rayY=p.y-horizon;
  float distanceToPlane=(.19+distanceAbove*.89)/sqrt(.00018+rayY*rayY);
  vec2 position=vec2(p.x,1.)*distanceToPlane+drift;
  vec2 slope=wavesAt(position,time);
  float farFade=smoothstep(.0,.085,abs(rayY));
  // Long directional swells sit beneath the short normal-map ripples.
  vec2 longWave=vec2(.045,.079)*cos(dot(position,vec2(.82,1.43))+time*.86)
               +vec2(-.041,.024)*cos(dot(position,vec2(-1.8,.95))-time*1.08);
  slope=(slope*.84+longWave)*farFade;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 ray=normalize(vec3(p.x,rayY,-1.));
  vec3 reflected=reflect(ray,n);
  float fresnel=.025+.975*pow(1.-clamp(dot(-ray,n),0.,1.),5.);
  float edge=exp(-abs(seam)*70.);
  bend=.009*roll*immersion+(.18*roll+vec2(0.,.032))*edge;
  bend+=vec2(slope.x,-slope.y)*.034*proximity;
  // On ascent, residual beads refract the filament until the lens clears.
  float drain=smoothstep(1.55,1.67,t)*(1.-smoothstep(1.67,1.94,t));
  vec2 cell=p*vec2(19.,15.)+vec2(0.,(t-1.55)*6.);
  float seed=hash(floor(cell));
  vec2 local=fract(cell)-.5;
  float bead=length(local*vec2(1.25,.89))-.045-.12*seed;
  float drops=drain*smoothstep(.68,.94,seed);
  bend-=drops*local*.093*(1.-smoothstep(-.04,.0,bead));
  // Distant haze blends out subpixel wavelets, with the same light source on each side.
  float lightX=sun.x;
  vec3 tint=sky;
  float lightPath=exp(-abs(p.x-lightX)*6.);
  vec3 mist=tint*(.83+.32*lightPath);
  vec3 above=mix(air,mist,exp(-max(rayY,0.)*10.));
  if(rayY<.0) {
    vec3 light=normalize(vec3(lightX,(.043+.318*abs(sun.y)),-1.));
    float alignment=max(0.,dot(reflected,light));
    float spec=pow(alignment,390.)+.21*pow(alignment,32.);
    vec3 deep=zenith*.26+water*.13;
    vec3 reflectedSky=tint*exp(-abs(reflected.y)*2.65);
    float streak=exp(-abs(reflected.x-.08*sin(3.*t))*22.);
    vec3 sea=mix(deep,reflectedSky,.12+.8*fresnel);
    sea+=accent*accent*streak*(.18+.7*fresnel);
    sea+=mix(vec3(.58,.81,.9),vec3(1.,.71,.34),dawn)*spec;
    above=mix(mist,sea,smoothstep(0.,.048,-rayY));
  }
  // View from below. Grazing rays darken at the edge of the transmission window.
  float up=clamp(rayY*1.64+.13+proximity*.3,0.,1.);
  float elevation=max(0.,sun.y);
  float flux=.21+.38*dawn+.41*elevation;
  float angle=(p.x-sun.x*.79)/max(.35,1.1+.38*elevation-p.y);
  float beam=exp(-abs(angle)*3.);
  float shafts=waves(vec2(15.*angle+time*.105,time*.13));
  float extinction=exp(min(0.,(p.y-.52)*2.25));
  vec3 underwater=vec3(.003,.029,.042)+water*.64*extinction*(.44+.79*beam);
  underwater+=(1.+.19*bass)*shaft*flux*shafts*shafts*beam*extinction;
  underwater+=water*.45*proximity*beam*exp(-abs(seam)*6.);
  float transmission=smoothstep(.12,.94,up+.94*slope.y);
  float sparkle=pow(max(0.,dot(n,normalize(vec3(-.18,.93,.26)))),54.);
  vec3 ceiling=water*.69*transmission+shaft*flux*sparkle;
  underwater+=ceiling*(.15+.85*beam)*smoothstep(-.07,.27,rayY)*(.62+proximity);
  // Integrate attenuated light through the moving surface at several depths.
  if(immersion>.0){
    float rays=0.;
    float driftField=fog(vec2(angle*9.+time*.035,time*.068));
    float rayDensity=smoothstep(.15,.85,driftField+.18*shafts);
    for(int i=0;i<5;i++){
      float z=float(i)*.22;
      vec2 cap=vec2(angle*(2.7+z)+.11*z+.027*time,z*.4-time*.012);
      vec2 perturb=texture2D(swell,cap).xy-.5;
      float narrow=abs(sin(39.*angle+4.3*driftField+2.1*perturb.x+z*.95+time*.12));
      rays+=exp(-mix(3.,8.,rayDensity)*narrow-z*1.65)*(.28+.84*rayDensity);
    }
    underwater+=shaft*rays*beam*extinction*(.05+.42*flux);
    underwater*=mix(vec3(.54,.81,.94),vec3(1.),extinction)*(.61+.39*flux);
    underwater+=shaft*beam*beam*extinction*flux*.17;
  }
  vec3 result=mix(above,underwater,immersion);
  // A narrow dark lip and a reflected highlight replace the bright moving wipe.
  float foam=waves(vec2(p.x*34.+time*.46,seam*68.-time*.82));
  float spray=exp(-abs(seam)*34.)*smoothstep(.53,.76,foam);
  result=mix(result,mix(water,vec3(1.),.83),spray*.54);
  result*=1.-.47*edge;
  result+=mix(vec3(.39,.7,.72),vec3(.9,.55,.31),dawn)*exp(-abs(seam+.009)*360.)*(.55+roll.y);
  float lens=1.-smoothstep(-.04,.01,bead);
  result*=1.-.21*lens*drops;
  result+=drops*vec3(.68,.9,1.)*exp(-length(local-vec2(-.05,.07))*44.)*lens;
  result+=drops*exp(-abs(bead)*59.)*(.18+local.y)*mix(water,vec3(1.),.57);
  return result;
}
