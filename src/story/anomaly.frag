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
  float spin=atan(disk.y,disk.x)+seconds*3.9/pow(max(1.,ring),1.5)+ring*1.3;
  vec2 stream=vec2(cos(spin),sin(spin));
  float curl=noise2(stream*2.4+ring*3.);
  float plasma=noise2(stream*4.+ring*12.+curl*2.)*.52+noise2(stream*7.+ring*33.+curl*4.)*.31+noise2(stream*13.+ring*62.)*.17;
  float density=exp(-abs(y)*3.)*exp(-max(0.,ring-1.)*.65);
  density*=.3+1.4*plasma*plasma+.18*sin(36.*ring+plasma*4.+curl*6.);
  vec3 fire=mix(vec3(1.,.27,.065),vec3(1.,.87,.64),plasma);
  vec3 halo=fire*(bright*(1.2+.32*sin(3.*a+seconds))+density*(1.4-.5*cos(a)));
  halo+=vec3(.16,.27,.65)*exp(-rim*2.)*.6;
  float opening=smoothstep(.0,.1,phase);
  vec3 c=scene*(1.-.48*power)+(1.-exp(-halo*1.43))*opening;
  c*=smoothstep(.967,1.006,d);
  c+=vec3(.99,.78,.52)*exp(-rim*150.)*opening;
  return c*(1.-smoothstep(.8,.997,phase));
}

// COMET
void main(){
  vec2 unit=vec2(max(aspect,1.),max(1./aspect,1.));
  vec2 center=vec2(.5,aspect<1.?.64:.55);
  vec2 p=(uv0-center)*unit;
  float r=length(p);
  float a=atan(p.y,p.x);
  vec2 uv=uv0;
  vec3 original=sampleAt(uv0);
  if(mode==26){
    gl_FragColor=vec4(comet(unit,original),1.);
    return;
  }
  vec3 color=original;
  float impact=max(0.,phase-.32);
  float wave=exp(-abs(r-impact*2.4)*65.)*smoothstep(.0,.025,impact);
  if(mode==1){
    color=horizon(p,unit,center);
  }else if(mode==2 || mode==4 || mode==24){
    uv-=normalize(p+vec2(.0001))*wave*.047/unit;
    float heat=exp(-impact*5.)*smoothstep(.285,.34,phase);
    // Turbulent expanding gas cavity, with a cold pressure wave ahead of it.
    vec2 flow=p*7.-vec2(0.,impact*4.);
    float smoke=noise2(flow+noise2(flow*2.2+seconds)*1.4)*.63+noise2(flow*4.-seconds)*.25+noise2(flow*11.)*.12;
    float cavity=abs(length(p-vec2(0.,impact*.53))-.33*(1.-exp(-impact*13.))*(.48+smoke));
    float mist=exp(-cavity*18.)*smoothstep(.0,.03,impact)*exp(-impact*5.);
    vec2 shift=(uv-center)*(.06*heat+.014*mist)*smoke;
    color=sampleAt(uv+shift)*.54+sampleAt(uv+shift*.5)*.27+sampleAt(uv)*.19;
    color+=vec3(.52,.88,1.)*(mist*.76+wave*.4);
    float plume=heat*exp(-r*5.)*(.5+smoke*2.7);
    color+=1.-exp(-vec3(3.4,1.04,.21)*plume*plume);
    if(mode==4){
      vec2 tip=vec2(.84,1.1)*max(0.,.32-phase)*3.6;
      vec2 v=turn(-.919)*(p-tip);
      float streak=exp(-abs(v.y)*28.-max(0.,v.x)*4.)*smoothstep(-.05,.03,v.x);
      color+=vec3(1.,.46,.14)*(streak+1.8*exp(-length(v)*18.))*(1.-smoothstep(.32,.38,phase));
      float shell=length(v)+noise2(v*120.)*.007;
      float rock=1.-smoothstep(.029,.033,shell);
      color=mix(color,vec3(.14,.043,.016)+vec3(1.,.42,.08)*pow(noise2(v*94.+seconds),4.),rock*(1.-smoothstep(.31,.33,phase)));
    }
  }else if(mode==3){
    float dust=noise2(p*8.+noise2(p*16.-seconds*.43));
    float kick=smoothstep(.24,.52,phase);
    float depth=smoothstep(.01,.43,-p.y+kick*.22+dust*.13);
    color=mix(original,vec3(.18,.23,.19),depth*dust*kick*.57);
  }else if(mode==6){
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
  if(mode==7){
    float pull=smoothstep(.03,.95,phase);
    vec2 v=turn(phase*3.)*p/max(.015,1.-pull);
    color=sampleAt(center+v/unit)*(1.-smoothstep(.32,.71,length(v)))+vec3(.42,.82,1.)*exp(-r*66.)*pull;
  }else if(mode==8){
    float vein=abs(noise2(p*18.+noise2(p*31.))-.53);
    float frost=smoothstep(.34,.61,phase*.76+r*.55+.2*noise2(p*9.));
    color=mix(original,vec3(.46,.8,1.)*(.58+original)+.45*exp(-vein*55.),frost);
  }else if(mode==9){
    float gas=noise2(p*6.+vec2(0.,-seconds*.94));
    vec3 c=sampleAt(uv+.024*vec2(gas-.5,noise2(p*12.-seconds)-.5));
    color=c.rbg*vec3(1.4,.37,.06)+vec3(1.,.24,.02)*pow(max(0.,gas-p.y-.19),2.);
  }else if(mode==10){
    color=original*vec3(.09,.27,.43)*exp(-r*1.9);
    vec2 mote=p*39.+vec2(0.,-seconds*.85);
    color+=vec3(.11,1.,.87)*exp(-length(fract(mote)-.5)*16.)*step(.9,rand(floor(mote)));
  }else if(mode==11){
    float disk=length(p-vec2(.41*(1.-phase),0.));
    color=original*.2+vec3(1.,.62,.26)*exp(-abs(r-.18)*24.);
    color*=smoothstep(.173,.18,disk);
    color+=vec3(1.,.84,.6)*exp(-abs(r-.18)*160.)*smoothstep(.165,.18,disk);
  }else if(mode==13){
    color=original*vec3(.71,.92,1.)+.13*sampleAt(uv-p*.06);
  }else if(mode==14){
    float slip=rand(vec2(floor(uv.y*40.),floor(seconds*10.)));
    uv.x+=step(.83,slip)*.16*(slip-.92)*7.;
    color=vec3(sampleAt(uv+.009).r,sampleAt(uv).g,sampleAt(uv-.009).b);
  }else if(mode==16){
    uv.x=.5+abs(uv.x-.5);
    color=sampleAt(uv+.009*sin(uv.yx*30.+seconds))*vec3(.8,1.04,1.15);
  }else if(mode==17 || mode==18){
    float ring=exp(-abs(r-fract(seconds*.72)*.78)*45.);
    color=original*(.87+.31*bass)+(.5+.5*cos(vec3(0.,2.,4.)+seconds*1.5))*(ring+.4*bass);
  }else if(mode==19){
    float disk=length(p);
    vec3 grooves=vec3(.095)+vec3(.14)*pow(abs(sin(a+.2)),10.)+.022*cos(disk*720.);
    grooves+=vec3(.05,.74,.53)*(1.-smoothstep(.088,.09,disk))*(.73+.27*sin(a*4.-seconds*6.));
    color=mix(original,grooves,1.-smoothstep(.248,.25,disk));
    color+=vec3(.31,1.,.8)*exp(-abs(disk-.252-bass*.018)*240.);
  }else if(mode==20){
    vec2 grid=fract(p*19.+seconds*.24);
    color=original*vec3(.31,.7,.94)+vec3(.02,.75,1.)*pow(max(grid.x,grid.y),30.)*.68;
  }else if(mode==21){
    color=original*.29+vec3(.2,1.,.84)*exp(-abs(p.y)*47.);
  }else if(mode==22){
    float mono=dot(original,vec3(.28,.6,.12));
    color=vec3(.15,1.,.48)*mono*(.83+.17*cos(uv.y*1170.));
  }else if(mode==25){
    float stars=rand(vec2(floor(a*200.),0.));
    float trail=pow(fract(6.*r-seconds*1.3+stars),7.);
    color=sampleAt(center+p*(1.-phase*.8)/unit)*.49+vec3(.38,.68,1.)*trail*step(.8,stars)*smoothstep(.0,.3,r);
  }
  color*=1.-.48*smoothstep(.29,.97,length(uv0-.5));
  gl_FragColor=vec4(mix(original,color,power),1.);
}
