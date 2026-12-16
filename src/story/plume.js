import * as T from 'three'

// A single draw call for suspended sediment, buoyant air and hot ejecta.
// Calculate positions from the reversible clock so wakes also rewind.
export function plume(reef,small){
  const geometry=new T.BufferGeometry()
  const seed=new Float32Array((small?620:1550)*3)
  for(let i=0;i<seed.length;i++)seed[i]=Math.abs(Math.sin((i+1)*39.13)*43758.5453)%1
  geometry.setAttribute('position',new T.BufferAttribute(seed,3))
  const uniforms={time:{value:0},kind:{value:0},height:{value:1}}
  const points=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms,
    vertexShader:`
      uniform float time,height;
      uniform int kind;
      varying vec4 tint;
      varying float type;
      void main(){
        vec3 s=position;
        float a=s.x*6.283185;
        bool hole=kind==1;
        bool fall=kind==3;
        float age=max(0.,time-s.z*(fall?1.15:.52));
        type=s.y<.14?0.:s.y<.57?1.:2.;
        float reach=1.-exp(-age*(fall?1.15:2.8));
        float dist=(.35+2.85*s.z)*reach;
        float h=-.78+age*(.15+s.y*.8);
        float size=(.5+s.z)*(.32+age*.45);
        float fade=smoothstep(0.,.13,age)*(1.-smoothstep(1.2,3.6,age));
        tint=vec4(mix(vec3(.07,.115,.10),vec3(.4,.41,.29),s.x),.21*fade);
        if(type==1.){
          h+=age*(.69+s.z*.65)+.08*sin(a+age*8.);
          size=.014+.075*pow(s.z,4.);
          dist*=.68;
          tint=vec4(.69,.93,1.,fade*.85);
        }else if(type==2.){
          size=.009+s.z*.025;
          h+=sin(a*13.)*reach+.2;
          dist*=1.35;
          tint=vec4(.68,.8,.71,fade*.68);
        }
        vec3 pos=vec3(cos(a)*dist,h,.46+sin(a)*dist);
        pos.x+=sin(age*3.+a)*.12;
        if(hole){
          float f=fract(s.z+time*.31);
          float rad=4.6*(1.-f)+.31;
          float spin=a+f*f*8.;
          pos=vec3(cos(spin)*rad,sin(spin)*rad*.45+cos(spin)*rad*.24,sin(spin)*rad*.9);
          size=.012+.028*s.y;
          type=2.;
          tint=vec4(1.,.43+.5*s.y,.21+.55*s.y,sin(f*3.14159)*smoothstep(0.,.9,time));
        }else if(!fall){
          float heat=exp(-age*2.8);
          tint.rgb+=heat*vec3(2.5,.67,.09);
          if(type==2.)pos.y+=reach*1.4-age*age*.47;
        }
        vec4 eye=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(size*height*projectionMatrix[1][1]*.5/max(.1,-eye.z),1.,180.);
        tint.a*=smoothstep(.35,1.2,-eye.z);
      }`,
    fragmentShader:`
      varying vec4 tint;
      varying float type;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float r=length(uv);
        if(r>1.)discard;
        float mask=exp(-r*r*4.)*(1.-smoothstep(.62,1.,r));
        if(type==1.){
          mask=.56*exp(-abs(r-.8)*12.)+exp(-length(uv+vec2(.34,.51))*6.);
        }
        gl_FragColor=vec4(tint.rgb,tint.a*mask);
      }`
  }))
  points.frustumCulled=false
  points.visible=false
  const viewport=new T.Vector4()
  points.onBeforeRender=renderer=>{uniforms.height.value=renderer.getCurrentViewport(viewport).w}
  reef.add(points)
  return (kind,time)=>{
    points.visible=kind>0 && time>0
    uniforms.kind.value=kind
    uniforms.time.value=time
  }
}
