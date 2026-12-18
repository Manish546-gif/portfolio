uniform float time, bass, fluid, seed, shock;
varying vec3 surface, outward;

// Radial surface harmonics with their exact spatial gradients. The normal
// stays continuous across triangle boundaries as the surface flexes.
void ripple(vec3 n, vec3 wave, float phase, float amount, inout float r, inout vec3 grad){
  float a=dot(n,wave)+phase;
  r+=amount*sin(a);
  grad+=wave*(amount*cos(a));
}
void main(){
  vec3 n=normalize(position);
  #ifdef USE_INSTANCING
    vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
    outward=mat3(modelMatrix)*mat3(instanceMatrix)*n;
  #else
    float f=seed*2.39996;
    float t=time*.62;
    float r=1.;
    vec3 g=vec3(0.);
    float softness=1.-fluid*.78;
    ripple(n,vec3(2.6,.6,-1.4),t+f,.155*softness,r,g);
    ripple(n,vec3(-1.4,3.45,1.3),-t*.8+f*2.3,.113*softness,r,g);
    ripple(n,vec3(.4,-2.7,3.5),t*1.33+f,.089*softness,r,g);
    ripple(n,vec3(4.6,2.1,-.9),t*.76-f,.046*softness,r,g);
    ripple(n,vec3(-1.3,5.4,2.),-t*1.6+f,.023*softness,r,g);
    ripple(n,vec3(2.,-2.,7.),time*2.+f,.028*bass+.048*shock,r,g);
    vec3 stretch=mix(vec3(1.15+.1*sin(f),.88,.98),vec3(1.),fluid);
    vec4 p=modelMatrix*vec4(n*r*stretch,1.);
    outward=mat3(modelMatrix)*((n*(r+dot(g,n))-g)/stretch);
  #endif
  surface=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}
