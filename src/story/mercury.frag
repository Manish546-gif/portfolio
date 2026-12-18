uniform vec3 sky,zenith,accent,water;
uniform vec2 sun, pixels;
uniform float fluid, alpha, bass, time, shock, depthMix;
uniform sampler2D backdrop;
varying vec3 surface,outward;

float strip(float distanceToEdge,float size,float blur){
  return 1.-smoothstep(size,size+blur,abs(distanceToEdge));
}
// A virtual studio reflected in the metal. The bright sky, dark horizon,
// narrow edge lights and central filament move independently of the mesh.
vec3 reflection(vec3 d){
  float h=d.y+.095*sin(d.x*5.+d.z*2.5);
  vec3 cool=mix(vec3(.60,.72,.86),sky,.28);
  vec3 col=mix(vec3(.018,.023,.041)+zenith*.12,cool,smoothstep(.025,.53,h));
  col+=mix(zenith,vec3(.56,.59,.63),.65)*exp(-abs(h+.4)*5.);
  col+=vec3(.7,.8,.92)*strip(h-.22,.012,.065);
  col+=vec3(.86,.92,1.)*strip(d.x+.25*d.y+.65,.063,.048)*smoothstep(-.52,.16,d.z);
  col+=vec3(.95,.94,.92)*strip(d.y+.25*d.x-.71,.082,.065)*smoothstep(-.8,.3,-d.z);
  col+=mix(sky,vec3(1.),.62)*strip(d.z+.81,.015,.042);
  vec3 sunRay=normalize(vec3(sun.x*2.,.28+.8*abs(sun.y),-.65));
  col+=mix(sky,vec3(1.),.65)*pow(max(dot(d,sunRay),0.),52.)*2.3;
  vec3 source=normalize(vec3(-surface.xy,.025));
  float proximity=1.-max(0.,dot(d,source));
  col+=accent*(.78+ .42*bass)*exp(-proximity*5.5);
  col+=mix(accent,vec3(1.),.55)*exp(-proximity*74.)*1.75;
  col+=accent*strip(dot(d.xy,vec2(-source.y,source.x)),.012,.036)*smoothstep(.36,.85,dot(d,source));
  return col;
}
void main(){
  vec3 n=normalize(outward);
  vec3 ray=vec3(0.,0.,-1.);
  float rim=pow(1.-clamp(n.z,0.,1.),3.);
  vec3 metal=reflection(reflect(ray,n));
  vec3 col=metal+rim*mix(vec3(.84,.92,1.),accent,.18);
  col=mix(col,col*mix(water,vec3(.76,.96,1.),.64)+water*(.12+.4*rim),depthMix);
  if(fluid>0.){
    vec2 uv=gl_FragCoord.xy/pixels;
    vec2 drift=refract(ray,n,1./1.333).xy*min(pixels.x,pixels.y)/pixels;
    vec3 transmitted=texture2D(backdrop,uv+drift*.148).rgb;
    transmitted.r=texture2D(backdrop,uv+drift*.144).r;
    transmitted.b=texture2D(backdrop,uv+drift*.152).b;
    vec3 glass=mix(transmitted,water,.16)+metal*(.16+.6*rim)+rim*.58;
    col=mix(col,glass,fluid);
  }
  gl_FragColor=vec4(col+shock*.12,alpha);
}
