uniform sampler2D frameImage;
uniform float aspect,phase,power,bass,seconds;
uniform int mode;
varying vec2 uv0;

float rand(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),
             mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 sampleAt(vec2 uv){return texture2D(frameImage,clamp(uv,.001,.999)).rgb;}

// Light from behind the horizon is bent into a second arc over the disk.
vec3 horizon(vec2 p,vec2 unit,vec2 center){
  float radius=.137*smoothstep(.015,.48,phase)+.49*pow(smoothstep(.68,1.,phase),3.);
  float r=length(p);
  float g=radius/max(.0008,r);
  vec2 ray=turn(.74*min(2.,g)*phase)*p*(1.-min(1.,g*g));
  vec3 scene=sampleAt(center+ray/unit);
  vec2 q=turn(-.23)*p/max(radius,.0002);
  float d=length(q);
  float a=atan(q.y,q.x);
  float rim=abs(d-1.);
  float bright=exp(-rim*67.)+.34*exp(-rim*10.);
  float arc=abs(q.y)-.96*sqrt(max(0.,1.-q.x*q.x*.61));
  float y=mix(q.y,arc,smoothstep(.0,.6,q.y)*(1.-smoothstep(.9,1.38,abs(q.x))));
  vec2 disk=vec2(q.x,y*5.8);
  float ring=length(disk);
  float spin=atan(disk.y,disk.x)+seconds*1.9+ring*2.6;
  vec2 stream=vec2(cos(spin),sin(spin));
  float plasma=noise2(stream*4.+ring*12.)*.6+noise2(stream*7.+ring*33.)*.4;
  float density=exp(-abs(y)*3.)*exp(-max(0.,ring-1.)*.65);
  density*=.3+1.4*plasma*plasma+.3*sin(36.*ring+plasma*4.);
  vec3 fire=mix(vec3(1.,.27,.065),vec3(1.,.87,.64),plasma);
  vec3 halo=fire*(bright*(1.2+.32*sin(3.*a+seconds))+density*(1.4-.5*cos(a)));
  halo+=vec3(.16,.27,.65)*exp(-rim*2.)*.6;
  float opening=smoothstep(.0,.1,phase);
  vec3 c=scene*(1.-.76*power)+halo*opening;
  c*=smoothstep(.967,1.006,d);
  c+=vec3(.99,.78,.52)*exp(-rim*150.)*opening;
  return c*(1.-smoothstep(.8,.997,phase));
}

void main(){
  vec2 unit=vec2(max(aspect,1.),max(1./aspect,1.));
  vec2 center=vec2(.5,aspect<1.?.64:.55);
  vec2 p=(uv0-center)*unit;
  float r=length(p);
  float a=atan(p.y,p.x);
  vec2 uv=uv0;
  vec3 original=sampleAt(uv0);
  vec3 color=original;
  float impact=max(0.,phase-.32);
  float wave=exp(-abs(r-impact*2.4)*45.)*smoothstep(.0,.025,impact);
  if(mode==1){
    color=horizon(p,unit,center);
  }else if(mode==2 || mode==4 || mode==24){
    uv-=normalize(p+vec2(.0001))*wave*.047/unit;
    float heat=exp(-impact*5.)*smoothstep(.285,.34,phase);
    float smoke=noise2(p*6.+noise2(p*12.-seconds)+seconds*.22);
    color=sampleAt(uv)*(.57+.43*smoke);
    color+=vec3(1.,.34,.065)*(wave+heat*exp(-r*3.)*(1.+smoke*2.));
    if(mode==4){
      vec2 tip=vec2(.84,1.1)*max(0.,.32-phase)*3.6;
      vec2 v=turn(-.919)*(p-tip);
      float streak=exp(-abs(v.y)*28.-max(0.,v.x)*4.)*smoothstep(-.05,.03,v.x);
      color+=vec3(1.,.46,.14)*(streak+1.8*exp(-length(v)*18.))*(1.-smoothstep(.32,.38,phase));
      float crest=.17*sin(6.*p.x+phase*12.)+impact*2.-.65;
      float edge=crest-p.y+.085*smoke;
      color=mix(color,vec3(.015,.17,.21)+vec3(.26,.54,.61)*smoke,smoothstep(-.04,.04,edge)*.79);
      color+=vec3(.7,.88,1.)*exp(-abs(edge)*24.)*smoke;
    }
  }else if(mode==3 || mode==6){
    float sector=floor((a+3.142)*3.5);
    float shard=rand(vec2(sector,floor(r*6.)));
    vec2 offset=vec2(shard-.5,mode==3?phase:-phase)*power*.12;
    color=sampleAt(uv+offset)*(.56+.5*shard);
    color+=vec3(.76,.92,1.)*pow(abs(cos(a*11.)),350.)*.27;
  }else if(mode==5){
    float strike=exp(-abs(phase-.34)*65.)+.65*exp(-abs(phase-.68)*57.);
    float bolt=abs(p.x+.12-.19*p.y+.12*noise2(vec2(p.y*10.,floor(phase*4.)))+.035*noise2(vec2(p.y*56.,0.)));
    vec2 rain=vec2(p.x+.24*p.y,p.y)*vec2(110.,3.7);
    rain.y+=seconds*5.+rand(vec2(floor(rain.x),0.))*43.;
    float drops=pow(max(0.,1.-abs(fract(rain.x)-.5)*2.),6.)*smoothstep(.79,1.,fract(rain.y));
    color=original*vec3(.26,.39,.63)+vec3(.62,.8,1.)*(drops*.35+strike*(.42+exp(-bolt*145.)*2.));
  }
  // EXTRA
  color*=1.-.48*smoothstep(.29,.97,length(uv0-.5));
  gl_FragColor=vec4(mix(original,color,power),1.);
}
