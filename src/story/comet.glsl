// Screen-space ion trail. Use the same projection origin as the hero orbit.
uniform vec2 launchOrigin;
uniform vec3 cometAccent, cometSky, cometWater;
uniform float cometDepth;
vec3 comet(vec2 unit, vec3 scene) {
  vec2 target = vec2(.5, aspect < 1. ? .65 : .5);
  vec2 path = (target-launchOrigin)*unit;
  vec2 axis = normalize(path);
  vec2 p = (uv0-target)*unit;
  float flight = min(1.,phase);
  float age = max(0.,seconds-2.35);
  float fade = exp(-age*4.);
  vec2 v = p + path*(1.-flight);
  float along = -dot(v,axis);
  float side = dot(v,vec2(axis.y,-axis.x));
  float r = length(p);
  float d = length(v);
  float shock = exp(-abs(r-age*1.43)*58.)*smoothstep(0.,.045,age)*fade;
  float kick = sin(age*47.)*fade*.008;
  vec2 uv = uv0 + (vec2(kick,-kick*.55) - p*(shock*.14+age*fade*.28))/unit;
  // Different scales of turbulence carry the vapor away from the path.
  float tail = max(0.,along);
  float drift = tail + age*.18;
  float scale = (.54+.64*flight)*(aspect<1. ? 1.27 : 1.);
  float pulse = .78+.33*noise2(vec2(seconds*10.,1.))+.49*exp(-abs(flight-.74)*21.);
  vec2 field = vec2(dot(p,axis)*15.+seconds*.37,side*41.-seconds*.56);
  float roll = noise2(field);
  float eddy = .55*roll+.26*noise2(field*2.7+roll*3.)+.13*noise2(field*7.1)+.06*noise2(field*17.);
  float plume = side + drift*(eddy-.52)*.27;
  float width = .009*scale+drift*(.045+.13*eddy);
  float wake = smoothstep(-.012,.021,along)*exp(-tail*2.5);
  float vapor = exp(-pow(abs(plume)/width,2.))*wake;
  float soot = smoothstep(.24,.77,eddy)*vapor;
  float fire = exp(-abs(plume)/(.006*scale+tail*.037))*wake;
  float bow = length(vec2(min(0.,along)*1.26,side));
  float nose = exp(-bow*92./scale-tail*21.);
  float light = pulse*fade;
  // Match the thread above water and pick up the reef tint during the dive.
  vec3 tint = mix(cometAccent,cometWater,.52*cometDepth);
  vec3 ion = pow(tint/max(.001,max(tint.r,max(tint.g,tint.b))),vec3(1.45));
  vec3 ice = mix(ion,vec3(1.),.53);
  vec3 core = mix(ice,vec3(1.),.65);
  vec3 smoke = mix(cometSky,cometWater,cometDepth)*.32 + ion*.14;
  float scatter = exp(-d*5.7)*light;
  vec3 base = sampleAt(uv);
  vec3 col = base*(.34+.66*smoothstep(.0,.65,age)) + base*ion*scatter*1.55;
  col += ion*scatter*(.32+eddy*.36) + ice*light*.49*exp(-d*17.);
  col = mix(col,smoke+ion*.21*light,soot*exp(-age*1.8)*.68);
  col += light*(ion*(vapor*(.28+eddy)+nose)+ice*fire*(.36+eddy)*exp(-tail*5.));
  // Detached streaks have individual release times, drag and cooling rates.
  if(along>0. && abs(side)<.21 && along<.74){
    for(int i=0;i<13;i++){
      if(aspect<1. && i>=8)break;
      float id = float(i);
      float seed = rand(vec2(id,7.));
      float life = fract(seconds*(.62+.48*seed)+id*.618);
      float lag = life*life*(.21+seed*.36);
      float spread = (rand(vec2(id,2.))-.5)*.19*life;
      vec2 delta = vec2((along-lag)*.21,side-spread+.032*life*life);
      float spark = exp(-length(delta)*(430.+seed*390.));
      col += mix(core,ion,life)*spark*light*(1.-life)*3.;
    }
  }
  float hot = exp(-length(vec2(along*.53,side))*116./scale);
  col += light*(core*3.4*hot+ice*1.75*nose);
  float flash = smoothstep(0.,.05,age)*exp(-age*6.);
  col += ice*shock*2.+mix(ion,vec3(1.),.56)*flash*(.7+2.*exp(-r*4.));
  float lane = rand(vec2(floor(atan(p.y,p.x)*122.),1.));
  float ejecta = exp(-abs(r-age*(.42+lane))*88.)*step(.68,lane);
  col += mix(ion,ice,.32)*ejecta*fade*3.*smoothstep(.0,.06,age);
  return mix(scene,col,power);
}
